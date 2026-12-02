# 6. From prototype to service

The prototype is a folder of files. Every rule runs in the filer's browser, nothing is stored
on a server, and nothing is sent anywhere. That is what makes it free to host and easy to
inspect, and it is also everything a real filing service is not.

This page lists the pieces a state would have to stand up around the rules to make a service.
For each one it says what the prototype does today, what the IRS's Direct File used, and what
Virginia would have to provide.

How to read the Direct File column: it comes from the IRS's published 2025 code
(IRS-Public/direct-file at commit `e365f9f`) and names the file each claim was read from. That
repository is archived, and the IRS removed sensitive parts before publishing it, so it shows
the shape of the service, not all of it. The Virginia column is our reading, not Virginia
Tax's.

## The pieces at a glance

```mermaid
flowchart LR
  subgraph HAVE["In the prototype"]
    RULES["The Virginia rules and screens"]
    ENGINE["The IRS's engine and site generator"]
  end
  subgraph STANDIN["A stand-in today"]
    FED["The federal return's data"]
    REC["Virginia Tax's own records"]
    SIGN["Signing and sending"]
    DOC["The return as a document"]
  end
  subgraph ABSENT["Absent"]
    ID["Identity and sign-in"]
    STORE["Saving a return on a server"]
    ENC["Encryption of taxpayer data"]
    SUBMIT["Filing into the revenue system"]
    STATUS["Accepted or rejected, and trying again"]
    MAIL["Notices to the filer"]
    OPS["Hosting, monitoring, support"]
  end
  ID --> STORE
  FED --> RULES
  REC --> RULES
  RULES --> SIGN --> SUBMIT --> STATUS --> MAIL
  STORE --> ENC
  ENGINE --- RULES
```

## The pieces, one by one

| Piece | What it is for | In the prototype today | What Direct File used | What Virginia would provide |
|---|---|---|---|---|
| **The rules and screens** | Computing the return and asking the questions | Built: ten rule modules and fourteen screens, for part of Form 760 ([page 1](1-what-you-are-taking.md)) | The same design: a fact dictionary and a flow (`direct-file/backend/src/main/resources/tax`) | The rest of Form 760, and its own review of every rule ([page 5](5-what-is-left.md)) |
| **The engine and the generator** | Running the rules; turning the flow into pages | The IRS's Fact Graph and Form Builder, as published, at pinned commits | Fact Graph, on the server and in the browser (root `README.md`) | A decision on the IRS's label: these libraries are marked draft and still change |
| **Identity and sign-in** | Knowing who is filing before showing or storing anything | None. There is no login | The client and the API sat behind an authentication service; the published code carries only a simulator of it, used at identity assurance level 2 (`direct-file/README.md`, `ONBOARDING.md`). Decision records name the IRS's own identity service, SADI (`docs/adr/adr-email-allow-list.md`). The federal screens tell the filer they signed in with an ID.me account (`locales/flow_en.yaml` in the port) | Its own taxpayer account or state sign-in, with identity proofing strong enough for tax data |
| **Saving a return on a server** | Letting a filer stop and come back, on any device | None. Answers sit in the browser's session storage; a filer can download them as a file and load it again (`virginia-save.js`) | A backend API with a database, one stored fact graph per return, and versioned schema changes (`direct-file/backend/`, `docs/adr/adr_database-migrations.md`) | An API and a database, inside its own security boundary |
| **Encryption of taxpayer data** | Limiting the damage of a leak | Not needed yet, because nothing is stored | Each stored return encrypted with its own key, that key encrypted by a root key in a managed key service; documents encrypted again before storage (`docs/adr/adr_encrypting-taxpayer-data.md`, `docs/adr/2023-08-21_encrypting-taxpayer-artifacts.md`) | The same pattern on its own platform, and a decision on who can decrypt |
| **The federal return's data** | Starting the state return already filled in | The federal return is in the same browser, so the Virginia rules read it directly, and only the facts the IRS marks as exported to states ([page 3](3-the-design-rules.md)) | A State API. The filer authorised the transfer; the state's tool exchanged a short-lived code for the return, signed with a certificate the state had registered; it received the federal return as XML plus extra data as JSON (`direct-file/state-api/README.md`) | The hardest open question, because Direct File is suspended. See "Where the federal data comes from" below |
| **Virginia Tax's own records** | Filling in what the state already holds: estimated payments, last year's overpayment, extension payments | A JSON file standing in for the records, matched by last name and date of birth (`virginia-records.js`) | A "data import" service, designed to look up what the IRS already held about a filer when they started a return (`docs/adr/data-import-system.md`) | A live lookup against its revenue system, after sign-in. Matching each W-2 to Virginia's copy would also allow the spouse's share of withholding, Line 19b |
| **Signing and sending** | The filer's declaration, and the act of filing | A checkbox and a Send button that set one fact and say that nothing was sent (`virginia-sign.js`) | A submit service that built the return as XML and transmitted it to the IRS's e-file system, using the credentials of an authorised e-file provider (`direct-file/submit/README.md`) | Intake into its own revenue system. Virginia Tax is the receiver here, so the path is its own to design |
| **Accepted or rejected, and trying again** | Telling the filer what happened, and letting them fix a rejected return | None | A status service that polled the e-file system until each return was accepted or rejected, and a data model that tracked every resubmission (`direct-file/status/README.md`, `docs/adr/adr_resubmission.md`) | The same loop against its own system, with rejection messages a filer can act on |
| **The return as a document** | A copy the filer keeps, and the record that was filed | The summary screen prints, and the answers download as a file | A PDF of the completed return generated on the server, stored encrypted (`direct-file/backend/.../api/pdf/README.md`) | A Form 760 PDF in Virginia Tax's own layout, and a retention rule |
| **Notices to the filer** | "We received your return", "it was accepted", "it was rejected" | None | An email service that read messages from a queue and sent them through a mail relay (`direct-file/email-service/README.md`) | Email or text through the channels Virginia Tax already uses |
| **Checking eligibility first** | Turning away, early and kindly, someone the tool cannot serve | The first Virginia screen turns away a married-filing-separately return, and a non-resident never sees the Virginia screens | A separate set of public pages, outside the sign-in, that screened filers before they started (`docs/adr/adr-screener-config.md`) | The same, kept up to date as the covered part of Form 760 grows |
| **Hosting and monitoring** | Running it, and knowing when it breaks | A free static host. Nothing to monitor, because nothing runs | Cloud storage, message queues and a key service, with metrics and dashboards (`direct-file/docker-compose.yaml`, `direct-file/backend/README.md`) | Hosting inside the state's environment, with its security authorisation, logging and on-call |
| **Support for filers** | Helping someone who is stuck or was rejected | None | Its own support staff and materials (`docs/product/`) | Staff, hours, and a way to look up a filer's return safely |

Still owed, and not infrastructure: a translator's review of the Spanish, and a screen-reader
and keyboard review of every screen. Both are on [page 5](5-what-is-left.md).

## Where the federal data comes from

The Virginia rules need a finished federal return to read. While Direct File ran, that return
came through the State API. With Direct File suspended, a Virginia service has three ways to
get one. These are our options, not anyone's decision.

1. **Direct File returns.** The Virginia rules read only what the State API exported, so they
   would be fed by it unchanged. This depends on a federal decision Virginia does not control.
2. **Virginia runs the federal part too.** The IRS's port of Direct File, which the prototype
   sits on, computes the federal return in the browser. But a federal return can only be
   transmitted to the IRS by the IRS or an authorised e-file provider, so Virginia would have
   to become one or work with one.
3. **The filer brings a finished federal return.** A filer who has already filed federally, by
   any route, passes that return to the state tool, which starts filled in. No such transfer
   exists today outside the State API, so this needs a federal or industry agreement.

## What does not change

The rules and the screens carry over to any of these designs. A fact still computes the same
line whether it runs in a browser or on a server, and the Fact Graph runs in both. The rule
that Virginia reads only what the federal return exports is what keeps the rules independent
of how the federal data arrives.

Back to [the handoff's front page](../README.md).
