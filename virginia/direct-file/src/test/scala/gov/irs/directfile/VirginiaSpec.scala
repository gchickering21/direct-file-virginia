package gov.irs.directfile

import gov.irs.factgraph.persisters.InMemoryPersister
import gov.irs.factgraph.types.*
import gov.irs.factgraph.Graph
import gov.irs.formbuilder.loadFactDictionary
import io.circe.parser.parse
import io.circe.Json
import org.scalatest.flatspec.AnyFlatSpec
import org.scalatest.matchers.should.Matchers

/** The Virginia return's arithmetic (the facts/virginia*.xml modules), run through this port's full dictionary.
  *
  * Two corpora: the demo households in `scenarios/virginia_demo_*.json`, whose Form 760 lines are pinned in
  * `website-static/data/virginia-demos.json` (`expect`: the figures `docs/virginia/README.md` hand-checks and the Node
  * sandbox computed; the one manifest the demo links, the generator and the checks read too), and the households
  * `scripts/virginia-cases.py` generates into `src/test/resources/virginia-cases/` (the same files the browser run,
  * `make virginia-cases`, compares with the independent model in `scripts/lib/virginia-model.cjs`). Over both, the
  * invariants that hold of any Form 760 this module can produce.
  *
  * Lines 20 to 22 (estimated payments, last year's overpayment, extension payments) come from the records stand-in on
  * the page, not from the scenario file, so here they are their $0 placeholders and the pinned amounts owed are stated
  * before those payments. A placeholder result carries a value, as it does on the page.
  */
class VirginiaSpec extends AnyFlatSpec with Matchers {

  private lazy val dictionary = loadFactDictionary(app).factDictionary

  private lazy val demos: Seq[os.Path] =
    os.list(app.scenariosDir).filter(p => p.ext == "json" && p.last.startsWith("virginia_demo_")).sorted

  private lazy val casesDir: os.Path = os.pwd / "src" / "test" / "resources" / "virginia-cases"

  private lazy val cases: Seq[os.Path] =
    if (os.exists(casesDir)) os.list(casesDir).filter(p => p.ext == "json" && p.last != "meta.json").sorted
    else Seq.empty

  /** A scenario file, loaded through this application's dictionary. */
  private def graphOf(scenario: os.Path): Graph =
    Graph(dictionary, InMemoryPersister(os.read(scenario)))

  private def dollar(graph: Graph, path: String): Option[Dollar] =
    graph.get(path).value.map(_.asInstanceOf[Dollar])

  private def boolean(graph: Graph, path: String): Option[Boolean] =
    graph.get(path).value.map(_.asInstanceOf[Boolean])

  private def string(graph: Graph, path: String): Option[String] =
    graph.get(path).value.map(_.toString)

  private def demo(n: Int): Graph = graphOf(demos.find(_.last.startsWith(s"virginia_demo_${n}_")).get)

  /** The Virginia resident returns of a corpus: the rest never reach a Virginia screen. */
  private def residents(corpus: Seq[os.Path]): Seq[(os.Path, Graph)] =
    corpus.map(p => (p, graphOf(p))).filter { case (_, g) => boolean(g, "/vaIsResident").contains(true) }

  "the Virginia corpora" should "not be empty" in {
    demos should have size manifest.size
    cases should not be empty
  }

  it should "load every household against this dictionary" in {
    val unloadable = (demos ++ cases).flatMap { scenario =>
      scala.util.Try(graphOf(scenario)).failed.toOption.map(error => s"${scenario.last}: ${error.getMessage}")
    }
    unloadable shouldBe empty
  }

  /** The demo manifest: one entry per household, with `expect`, the lines the engine alone computes for it. */
  private lazy val manifest: List[Json] = {
    val file = os.pwd / "src" / "main" / "resources" / "direct-file" / "website-static" / "data" / "virginia-demos.json"
    parse(os.read(file)).toOption.get.hcursor.downField("demos").as[List[Json]].toOption.get
  }

  for (d <- manifest) {
    val c = d.hcursor
    val n = c.get[Int]("n").toOption.get
    val name = c.get[String]("name").toOption.get
    val expect = c.downField("expect").as[Map[String, Json]].toOption.get
    s"Virginia Demo $n ($name)" should "compute the lines the manifest expects" in {
      val g = demo(n)
      val wrong = expect.toSeq.sortBy(_._1).flatMap { case (path, v) =>
        val got: Option[Any] = v.asBoolean match {
          case Some(_) => boolean(g, path)
          case None    => dollar(g, path)
        }
        val want: Any = v.asBoolean.getOrElse(Dollar(v.asNumber.flatMap(_.toBigDecimal).get))
        if (got.contains(want)) None else Some(s"$path: expected $want, got ${got.getOrElse("nothing")}")
      }
      wrong shouldBe empty
    }
  }

  "every Virginia resident household" should "owe or be refunded, never both" in {
    val violations = residents(demos ++ cases).flatMap { case (scenario, g) =>
      for {
        owed <- dollar(g, "/vaAmountYouOwe")
        refund <- dollar(g, "/vaRefund")
        if owed > Dollar(0) && refund > Dollar(0)
      } yield s"${scenario.last}: owes $owed and is refunded $refund"
    }
    violations shouldBe empty
  }

  it should "have a tax that is never negative" in {
    val violations = residents(demos ++ cases).flatMap { case (scenario, g) =>
      dollar(g, "/vaTax").filter(_ < Dollar(0)).map(tax => s"${scenario.last}: tax $tax")
    }
    violations shouldBe empty
  }

  it should "have taxable income no greater than Virginia adjusted gross income" in {
    val violations = residents(demos ++ cases).flatMap { case (scenario, g) =>
      for {
        taxable <- dollar(g, "/vaTaxableIncome")
        vagi <- dollar(g, "/vaAdjustedGrossIncome")
        if taxable > vagi && taxable > Dollar(0)
      } yield s"${scenario.last}: taxable $taxable over VAGI $vagi"
    }
    violations shouldBe empty
  }

  it should "compute Line 9 as Line 1 minus Line 8" in {
    // Line 2 (additions) is out of scope and $0, so Line 3 is Line 1. Line 8 is the with- or without-credit total,
    // whichever way the return files, and this is the identity the selector Switches exist to keep.
    val violations = residents(demos ++ cases).flatMap { case (scenario, g) =>
      for {
        fagi <- dollar(g, "/vaFederalAdjustedGrossIncome")
        subtractions <- dollar(g, "/vaTotalSubtractions")
        vagi <- dollar(g, "/vaAdjustedGrossIncome")
        if vagi != fagi - subtractions
      } yield s"${scenario.last}: $vagi != $fagi - $subtractions"
    }
    violations shouldBe empty
  }

  it should "add Line 14 up from Lines 11 to 13 and take Line 15 from Lines 9 and 14" in {
    val violations = residents(demos ++ cases).flatMap { case (scenario, g) =>
      for {
        std <- dollar(g, "/vaStandardDeduction")
        exemptions <- dollar(g, "/vaExemptions")
        savers <- dollar(g, "/vaCommonwealthSaversDeduction")
        deductions <- dollar(g, "/vaTotalDeductions")
        vagi <- dollar(g, "/vaAdjustedGrossIncome")
        taxable <- dollar(g, "/vaTaxableIncome")
        expected = if (vagi - deductions > Dollar(0)) vagi - deductions else Dollar(0)
        if deductions != std + exemptions + savers || taxable != expected
      } yield s"${scenario.last}: Line 14 $deductions (11 $std, 12 $exemptions, 13 $savers), Line 15 $taxable of VAGI $vagi"
    }
    violations shouldBe empty
  }

  it should "claim a low-income credit only when it beats keeping the deductions" in {
    // Va. Code § 58.1-339.8(D): the tax less the credit against the tax keeping the age deduction, the Section B
    // exemptions and the basic pay subtraction, for the filer and the spouse alike.
    val violations = residents(demos ++ cases).flatMap { case (scenario, g) =>
      for {
        claims <- boolean(g, "/vaClaimsLowIncomeCredit")
        afterCredit <- dollar(g, "/vaWithCreditTaxAfterCredit")
        keeping <- dollar(g, "/vaWithoutCreditTax")
        if claims && afterCredit > keeping
      } yield s"${scenario.last}: claims a credit leaving $afterCredit against $keeping without it"
    }
    violations shouldBe empty
  }

  it should "withhold exactly box 17 of the W-2s whose MeF state code is VA, plus the state tax withheld on the 1099s" in {
    // The stricter form of /formW2s/*/vaStateIsVirginia, which tests for a state code being present: on a Virginia
    // resident return Direct File writes VA whenever box 15 is filled in, so the two agree.
    val violations = residents(demos ++ cases).flatMap { case (scenario, g) =>
      val w2s = g.get("/formW2s").value.map(_.asInstanceOf[Collection].items).getOrElse(Vector.empty)
      val expected = w2s.foldLeft(Dollar(0)) { (sum, id) =>
        val code = string(g, s"/formW2s/#$id/xmlStateCd")
        val box17 = dollar(g, s"/formW2s/#$id/stateWithholding").getOrElse(Dollar(0))
        if (code.contains("VA")) sum + box17 else sum
      }
      // Line 19a also takes the 1099s: box 14 of each 1099-R and box 11 of each 1099-G, whole dollars.
      val on1099s = Seq("/form1099Rs", "/form1099Gs").foldLeft(Dollar(0)) { (sum, coll) =>
        val ids = g.get(coll).value.map(_.asInstanceOf[Collection].items).getOrElse(Vector.empty)
        ids.foldLeft(sum)((s, id) => s + dollar(g, s"$coll/#$id/stateTaxWithheld").map(_.round).getOrElse(Dollar(0)))
      }
      dollar(g, "/vaWithholding")
        .filter(_ != expected + on1099s)
        .map(got => s"${scenario.last}: Line 19a $got, box 17 of the VA W-2s $expected plus $on1099s on the 1099s")
    }
    violations shouldBe empty
  }

  it should "give the spouse's items only on a joint return" in {
    val violations = residents(demos ++ cases).flatMap { case (scenario, g) =>
      for {
        joint <- boolean(g, "/vaIsFilingStatus2")
        spouse65 <- boolean(g, "/vaSpouseAge65OrOlder")
        spouseBlind <- boolean(g, "/vaSpouseIsBlind")
        spouseAge <- dollar(g, "/vaSpouseAgeDeductionAllowed")
        if !joint && (spouse65 || spouseBlind || spouseAge > Dollar(0))
      } yield s"${scenario.last}: spouse items on a non-joint return"
    }
    violations shouldBe empty
  }

  /** The two locality screens: the confirmation when Virginia could place the address, the list otherwise or on No. A
    * condition shows a screen only when its fact is true, so "not shown" below is anything but Some(true).
    */
  "the locality screens" should "show the confirmation alone until the filer answers No" in {
    def gates(known: Option[Boolean], right: Option[Boolean]): (Boolean, Boolean) = {
      val g = demo(3)
      known.foreach(g.set("/vaLocalityIsKnown", _))
      right.foreach(g.set("/vaLocalityIsRight", _))
      g.save()
      (boolean(g, "/vaLocalityCanBeConfirmed").contains(true), boolean(g, "/vaLocalityNeedsChoosing").contains(true))
    }
    gates(known = None, right = None) shouldBe (false, false) // before the script has looked: neither
    gates(known = Some(true), right = None) shouldBe (true, false) // placed, not yet answered: confirm
    gates(known = Some(true), right = Some(true)) shouldBe (true, false) // confirmed: the list is skipped
    gates(known = Some(true), right = Some(false)) shouldBe (true, true) // No: the list follows
    gates(known = Some(false), right = None) shouldBe (false, true) // not placed: the list alone
  }

  "a generated case" should "reach a Virginia screen or be a non-resident" in {
    val stuck = cases.flatMap { scenario =>
      val g = graphOf(scenario)
      if (boolean(g, "/vaIsResident").isEmpty) Some(s"${scenario.last}: /vaIsResident is incomplete") else None
    }
    stuck shouldBe empty
  }
}
