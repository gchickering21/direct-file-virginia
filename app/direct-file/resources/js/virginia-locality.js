// The locality Virginia has for the filer, so the locality screen confirms instead of asking.
//
// Form 760 asks for the city or county the filer lived in on January 1. A state knows where its
// residents' addresses are, so the screen shows the locality and asks "is this right?"; the list
// of 133 is only for a filer who answers No. This script is the stand-in for the state's lookup.
// The federal return already holds the address (/address, exported to MeF). On any Virginia screen
// this looks its ZIP code up in resources/data/virginia-zip-localities.json
// (scripts/build-virginia-zip-localities.py) and writes what it found:
//
//   /vaLocalityIsKnown           whether the ZIP is a Virginia one at all
//   /vaLocalityFromAddress, …Name  the locality the address is placed in
//   /vaAddressZipIsSplit, /vaAddressZipLocalityNames  that the ZIP crosses a line, and what it crosses
//
// A ZIP in one locality gives that locality. A ZIP that crosses a line gives the independent city
// the address names when that city is one of them ("Williamsburg" in 23185 is Williamsburg City),
// and otherwise the locality holding most of the ZIP's land. A state would geocode the street
// address; the filer confirms either way.
//
// Then it keeps the answer on the return, /vaLocality, in step with the confirmation,
// /vaLocalityIsRight:
//
//   not answered yet        /vaLocality is filled in from the address, as long as it is empty
//   the filer answers Yes   /vaLocality becomes the address's locality
//   the filer answers No    /vaLocality is emptied if it was the address's locality, so the list
//                           on the next screen starts blank and has to be answered
//   a Yes found on load that no longer matches (the address has since changed)
//                           the confirmation is withdrawn, so the screen asks again
//
// A locality the filer chose from the list is never overwritten. No user-facing words are written
// here; they are in the flow. The combo box's visible text follows the fact through
// virginia-combo-box.js, so no reload is needed.

import { factGraph, read, update } from './virginia-graph.js'
const write = (path, value) => {
  if (read(path) === (value === null ? null : String(value))) return false
  if (value === null) factGraph.delete(path)
  else factGraph.set(path, value)
  return true
}

// The address's locality among the ZIP's: the only one, the city the address names, or the largest.
function place (found, city) {
  if (found.length < 2) return found[0] ?? null
  const named = `${(city || '').trim().toLowerCase()} city`
  return found.find(([, name]) => name.toLowerCase() === named) ?? found[0]
}

let known = null // the address's locality as an option value, once looked up
let wasRight = null // /vaLocalityIsRight as last seen, to tell the filer's answer from a reload

// The filer just answered the confirmation: make the return's locality agree with it.
function follow () {
  const isRight = read('/vaLocalityIsRight')
  if (isRight === wasRight) return
  wasRight = isRight
  if (known === null) return
  const changed = isRight === 'true'
    ? write('/vaLocality', known)
    : isRight === 'false' && read('/vaLocality') === known && write('/vaLocality', null)
  if (changed) update()
}

async function apply () {
  if (!/\/your-taxes\/virginia\//.test(location.pathname)) return
  const zip = (read('/address/postalCode') || '').slice(0, 5)
  let zips = {}
  if (zip) {
    try { zips = await (await fetch(new URL('../data/virginia-zip-localities.json', import.meta.url))).json() } catch {
      // The table did not load. Leave what an earlier screen found alone; if nothing was ever
      // found, say so, so the list is offered and the filer is not left without a question.
      if (read('/vaLocalityIsKnown') === null && write('/vaLocalityIsKnown', false)) update()
      return
    }
  }
  // eslint-disable-next-line security/detect-object-injection -- a five-digit ZIP from the return
  const found = Object.hasOwn(zips, zip) && Array.isArray(zips[zip]) ? zips[zip] : []
  const placed = place(found, read('/address/city'))
  known = placed ? placed[0] : null
  let changed = false
  changed = write('/vaLocalityIsKnown', placed !== null) || changed
  changed = write('/vaLocalityFromAddress', known) || changed
  changed = write('/vaLocalityFromAddressName', placed ? placed[1] : null) || changed
  changed = write('/vaAddressZipIsSplit', found.length ? found.length > 1 : null) || changed
  changed = write('/vaAddressZipLocalityNames', found.length > 1 ? found.map(([, name]) => name).join(', ') : null) || changed
  const isRight = read('/vaLocalityIsRight')
  if (known !== null && isRight === 'true' && read('/vaLocality') !== known) {
    changed = write('/vaLocalityIsRight', null) || changed
  } else if (known !== null && isRight === null && read('/vaLocality') === null) {
    changed = write('/vaLocality', known) || changed
  }
  wasRight = read('/vaLocalityIsRight')
  document.addEventListener('fg-update', follow)
  if (changed) update()
}
apply()
