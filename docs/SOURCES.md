# What Patty was checked against

Read on 2026-11-08. Each row says what was read and what it showed. The generated documents state no fee amounts; the amounts here are a dated observation, not something the code uses.

| Topic | Source | What it showed |
|---|---|---|
| Provisional filing fee | USPTO fee schedule, "Effective January 19, 2025 (Last revised November 1, 2026)" | Fee codes 1005/2005/3005, 37 CFR 1.16(d): $325 undiscounted, $130 small entity, $65 micro entity. |
| Trademark application fee | USPTO trademark fee information page | Base application $350 per class; surcharges for insufficient information and for free-form identification text. |
| Form numbers | USPTO patent forms page | PTO/SB/16 is the Provisional Application for Patent Cover Sheet, with a Patent Center version marked recommended. PTO/SB/15A is the Certification of Micro Entity Status, gross income basis. |
| Cover sheet contents | 37 CFR 1.51(c)(1) (eCFR, title 37 current to 2026-11-05); USPTO provisional application page | Application type, inventor names and residences, title, attorney or agent and docket number if any, correspondence address, any US Government interest. All inventors are named. |
| Specification format | 37 CFR 1.52, 1.72 (eCFR) | Margins of at least 2.0 cm top, right and bottom and 2.5 cm left; 1.5 or double line spacing; nonscript font; pages numbered consecutively; claims and abstract each start on a separate sheet; abstract preferably 150 words or fewer; title at most 500 characters. |
| Drawing format | 37 CFR 1.84(g), (i), (t) (eCFR) | Margins of at least 2.5 cm top and left, 1.5 cm right, 1.0 cm bottom; a wide view may be turned so the top of the sheet is on the right-hand side; sheets numbered as sheet/total at the top of the sight. |
| Signatures | 37 CFR 1.4(d)(2)(i), 2.193, 11.18 (eCFR) | The person signing inserts their own S-signature between forward slashes. A trademark electronic signature is personally entered by the person named as signatory. |
| AI tools and filing | USPTO, "Guidance on Use of Artificial Intelligence-Based Tools in Practice Before the USPTO", 89 FR 25609, 11 April 2024 | A signature has to be personally entered by a natural person and cannot be applied by a tool. A USPTO.gov account belongs to one individual and may not be shared. |
| Patent Center | Patent Center User Guide, September 2025 edition; USPTO Patent Center page | Registered users only, with identity verification (required for all users since 11 September 2025) and two-step sign-in. New submission, Utility Provisional. Application data, upload documents, calculate fees, confirm and submit, submission receipt, pay fees. PDF limit 25 MB. Files named Specification or Drawing get that document description. |
| PDF requirements | Patent Center PDF Guidelines (page last updated 2 October 2024) | Letter or A4; PDF version 1.1 to 1.6; all fonts embedded and licensed for embedding; no encryption, no layers. |
| Twelve-month period | 35 U.S.C. 119(e) (govinfo, 2024 edition); USPTO provisional application page | Twelve months from the provisional filing date, moved to the next business day when it falls on a Saturday, Sunday or federal holiday; not extendable. A petition can restore the benefit for a further two months if the delay was unintentional (37 CFR 1.78(b); USPTO page on restoration of benefit, seen 2026-12-26). |
| Grace period | 35 U.S.C. 102(b)(1) (govinfo, 2024 edition); USPTO provisional application page | Disclosures by the inventor one year or less before the effective filing date are excepted. The USPTO page adds that such a disclosure may preclude patenting in foreign countries. |
| Patent search | Live requests | `https://patents.google.com/xhr/query?url=<encoded query>&exp=` returned JSON without a key. It is undocumented and can change. `search.patentsview.org` no longer resolves and `patentsview.org/apis` redirects to the USPTO Open Data Portal. `api.uspto.gov/api/v1/patent/applications/search` answered 401 without a key. |
| Trademark search | `tmsearch.uspto.gov`; USPTO "Trademark search system updates" page (updated 5 October 2026) | A web application. No public search API is documented on it. Signed in, it has a beta image search: upload artwork, get similar marks. |
| Trademark register lookup | Live requests to `gleanmark.com/mcp`, 2026-11-10 | Answers `search_trademarks` without a sign-in (its own page states 10 requests a minute). Returned 27 records for "Argyle", including two registered marks in classes 9 and 42, with data through 2026-11-09. Its similar-marks tool needs a sign-in and was not tested. |
| USPTO Open Data Portal | `data.uspto.gov/swagger/swagger.yaml` and `odp-common-base.yaml` (the portal's OpenAPI files), read 2026-11-11 in a browser; the portal's front page | Search is `GET /api/v1/patent/applications/search` with `q` (boolean AND, OR, NOT, phrases, `field:value`), `limit`, `fields`; one record is `GET /api/v1/patent/applications/{number}/meta-data`; both answer `PatentDataResponse` (`count`, `patentFileWrapperDataBag[].applicationMetaData` with `applicationStatusDescriptionText`, `applicationStatusDate`, `patentNumber`, `inventionTitle`, `earliestPublicationNumber`). The key goes in `X-API-KEY`. 404 means no matching records. Since 18 June 2026 the portal itself needs a signed-in USPTO.gov account with multi-factor authentication, and keys of accounts with an incomplete profile were deactivated on 8 October 2026. The "ODP API Query Spec" PDF was fetched but its text could not be extracted, so it was not used. Without a key the API answers 401. |
| EPO Open Patent Services | OPS v3.2 reference guide, version 1.3.20 (June 2024); OPS OpenAPI file `ops.epo.org/wsdl/ops.yaml`; the OPS page on epo.org; `fulltext-documents.xsd` and `exchange-documents.xsd`, all read 2026-11-11 | OAuth client credentials: `POST /3.2/auth/accesstoken` with the key and secret as Basic authentication, a token good for about 20 minutes. Bibliographic search is `GET /published-data/search/biblio?q=<CQL>`, `ta` being title or abstract in English, range in `X-OPS-Range`. Claims and description are `/published-data/publication/epodoc/<number>/claims` and `/description`. Full text covers EP, WO and a list of European national offices, not the US. Free up to a weekly data allowance; about 20 searches a minute when the service is not busy. Without credentials the sign-in answers 401 and a search 403. |
| PQAI | API usage guide at `api.projectpq.ai/docs`; the API and API pricing pages on projectpq.ai; PQAI's open-source server (`github.com/pqaidevteam/pqai`, `core/api.py`, `core/documents.py`, `core/results.py`), read 2026-11-11 | Search is `GET /search/102/` with `q`, `n`, `type=patent` and `token`; the answer is `results`, each with `id`, `type`, `title`, `abstract`, `publication_date`, `filing_date`, `priority_date`, `owner`, `inventors`, `www_link`, `score`. The guide says the data is US patents only for now. API access comes with a paid plan; the pricing page lists commercial use on its highest plan only. Without a token, search and patent data answer 401. The fields of each result come from the open-source server, not from the guide. |
| Paper and code search | Live requests, 2026-11-10 | The arXiv API and GitHub repository search answer without a key. OpenAlex refused anonymous search as rate-limited. |
| Patent full text | Live requests, 2026-11-10 | A Google Patents page carries abstract, claims, description, citations in both directions and a "similar documents" list. Undocumented, like the search endpoint. |
| Trademark basis and specimens | USPTO filing basis page; USPTO specimens page | Use in commerce needs dates of first use and a specimen per class; an intent-to-use application registers only after an allegation of use. A specimen is a real example of use; mock-ups and draft pages are refused; a webpage specimen carries its URL and access date. |

### Other patent and trademark MCP servers, surveyed 2026-11-10

None was run with an account. What is said here comes from their own listings, plus one unauthenticated request to each endpoint.

| Server | What it offers | Access |
|---|---|---|
| GleanMark | USPTO trademark register search, similar-mark and clearance tools | Name search open without sign-in; the rest needs an account. Patty uses the open search. |
| Clarivate CompuMark, Haloo | Trademark knockout and clearance | Sign-in required. Not tested. |
| Clerq, Patlytics, Solve Intelligence, IP Author | Similar-patent search, non-patent literature, patentability triage, claim charts | Sign-in required. Built for law firms and in-house teams; no published individual price found. Not tested. |
| PQAI (projectpq.ai) | Semantic patent search API | Paid plan required for API access. Patty can now use it with your own token. Not tested with one. |
| `patents-mcp-server` (open source, MIT) | USPTO data portal, EPO, and full-text search through Google BigQuery | Needs your own USPTO key, EPO key and Google Cloud project. Its README puts one broad full-text query at 200 to 300 GB against a 1 TB monthly free tier. Not tested. |

None of these reads a codebase, and none ties its conclusions to quotes that are checked.

### Not checked

- Patent Center and Trademark Center themselves. Both need a signed-in, identity-verified account. The steps follow the published guide, not the live screens.
- Whether Patent Center accepts these PDFs. They have embedded fonts and a 1.6 header and were rendered and read back locally, but none was uploaded, and no PDF/A validator was run.
- The USPTO Open Data Portal, EPO OPS and PQAI with a real key. Each was built from its published documentation and tested against responses shaped like it; see Limits.
- The USPTO TSDR API. From USPTO pages it looks up a mark's status by serial number with a key; it is not a name search. Not tested.
- Micro and small entity rules. The documents link to them and leave the certification to the filer.
- The class numbers and identification wording suggested in `TM_FIELDS.md`. They are starting points to look up in the Trademark ID Manual.
- "Revised Inventorship Guidance for AI-Assisted Inventions", 90 FR 54636, 28 November 2025. It exists and replaces the February 2024 guidance; only its abstract was read. It bears on who is named as an inventor, which this tool leaves to the human.
- Anything outside the United States.

