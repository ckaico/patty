import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { start } from "../src/start.ts";
import { parseSvg, renderFigure, writeFigures, numeralsOf } from "../src/figures.ts";
import { check } from "../src/check.ts";
import { build, cautiousDisclosure, plusOneYear } from "../src/build.ts";
import { specBlocks } from "../src/pdf.ts";
import { isHtml } from "../src/references.ts";
import { searchCoverage } from "../src/priorart.ts";
import { VERSION } from "../src/packet.ts";
import { cleanRemote } from "../src/repomap.ts";

// A made-up repository: a small cache with expiry. Nothing here describes a real invention.
const CACHE_TS = `// Tiny cache with expiry.
export type Entry = { value: string; expires: number; hits: number };
const MAX = 500;
const store = new Map<string, Entry>();

export function get(key: string, now: number): string | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (entry.expires < now) {
    store.delete(key);
    return null;
  }
  entry.hits++;
  return entry.value;
}

export function put(key: string, value: string, now: number, ttl: number) {
  if (store.size >= MAX) evict(now);
  store.set(key, { value, expires: now + ttl, hits: 0 });
}

// Expired entries go first; only then the least used one.
function evict(now: number) {
  for (const [k, e] of store) if (e.expires < now) store.delete(k);
  if (store.size < MAX) return;
  let worst: string | null = null, least = Infinity;
  for (const [k, e] of store) if (e.hits < least) { least = e.hits; worst = k; }
  if (worst) store.delete(worst);
}
`;

const EVIDENCE = `# Evidence

## E1. Two-stage eviction
Spec: 2
Expired entries are removed first, and a live entry is removed only if the store is still full.
- src/cache.ts:22 | Expired entries go first; only then the least used one.
- src/cache.ts:23-29 | if (store.size < MAX) return;

## E2. Store and lookup
Spec: 1
Entries carry an expiry time and a hit count. A lookup of an expired entry deletes it.
- src/cache.ts:2 | export type Entry = { value: string; expires: number; hits: number };
- src/cache.ts:9 | if (entry.expires < now) {
`;

const SPEC = `# PROVISIONAL APPLICATION FOR PATENT

## Title
Cache Eviction in Two Stages

## Field
This disclosure relates to in-memory caches.

## Background
Caches that evict only by recency can discard live entries while expired entries remain.

## Summary
In some embodiments, a store removes expired entries first and removes a live entry only when the store remains full.

## Brief Description of the Drawings
- FIG. 1 is a block diagram of a cache according to some embodiments.
- FIG. 2 is a flowchart of two-stage eviction.

## Detailed Description

### 1. System overview (FIG. 1)
A client 100 calls a cache 102 that holds an entry record 104 for each key. Each entry record 104 has an expiry time 106 and a hit count 108.

### 2. Two-stage eviction (FIG. 2)
When the store is full, for example at 500 entries, step 200 removes expired entries. Step 202 tests whether the store is still full; if not, step 203 ends the eviction. Otherwise steps 204 to 206 find and remove the entry with the lowest hit count.

### 3. Variations
The capacity may differ. The second stage may use recency in place of the hit count.

## Example Claims
1. A method comprising removing expired entries from a store and, only if the store remains full, removing a live entry.

## Abstract
A cache removes expired entries first and removes a live entry only when the store remains full.
`;

const FIGS = [
  {
    number: 1, name: "system", type: "block",
    nodes: [
      { id: "client", text: "Client", num: "100", col: 0, row: 0 },
      { id: "cache", text: "Cache", num: "102", col: 1, row: 0 },
      { id: "entry", title: "Entry record", num: "104", col: 1, row: 1, rows: [["value", ""], ["expiry time", "106"], ["hit count", "108"]] },
    ],
    edges: [{ from: "client", to: "cache", label: "get / put" }, { from: "cache", to: "entry", label: "holds" }],
  },
  {
    number: 2, name: "eviction", type: "flow",
    steps: [
      { n: "200", text: "Remove expired entries" },
      { n: "202", decision: true, text: "Store still full?", side: { n: "203", text: "Done" }, side_label: "no", down_label: "yes" },
      { n: "204", text: "Find the entry with the lowest hit count" },
      { n: "206", text: "Remove it" },
    ],
  },
];

let repo: string, packet: string;
const write = (name: string, text: string) => writeFileSync(join(packet, name), text);

beforeAll(async () => {
  process.env.PATTY_OFFLINE = "1";
  repo = mkdtempSync(join(tmpdir(), "patty-test-"));
  mkdirSync(join(repo, "src"));
  writeFileSync(join(repo, "src", "cache.ts"), CACHE_TS);
  const out = await start(repo, "provisional", false);
  packet = join(repo, "patty-packet");
  expect(out).toContain("src/cache.ts");
  write("EVIDENCE.md", EVIDENCE);
  write("SPECIFICATION.md", SPEC);
  writeFigures(packet, FIGS);
});
afterAll(() => rmSync(repo, { recursive: true, force: true }));

describe("patty_start", () => {
  test("creates the packet and a repo map", async () => {
    expect(existsSync(join(packet, "STATUS.json"))).toBe(true);
    const out = await start(repo, "provisional", false);
    expect(out).toContain("already existed");
    expect(out).toContain("Not a git repository");
    expect(out).toContain("Patty prepares documents for you to file yourself");
  });
  test("remote URLs lose their credentials", () => {
    expect(cleanRemote("https://user:secret@github.com/acme/widget.git").shown).toBe("https://github.com/acme/widget");
    expect(cleanRemote("git@github.com:acme/widget.git").https).toBe("https://github.com/acme/widget");
  });
});

describe("patty_figures", () => {
  test("numerals are read back from the SVG", () => {
    const flow = renderFigure(FIGS[1]);
    expect(flow.numerals).toEqual(["200", "202", "203", "204", "206"]);
    expect(numeralsOf(parseSvg(flow.svg))).toEqual(flow.numerals);
    expect(flow.svg).toContain("FIG. 2");
    expect(renderFigure(FIGS[0]).numerals).toEqual(["100", "102", "104", "106", "108"]);
  });
  test("a side box can rejoin and a step can loop back", () => {
    const r = renderFigure({ number: 3, type: "flow", steps: [
      { n: "300", text: "Start" },
      { n: "302", decision: true, text: "Ready?", side: { n: "303", text: "Wait" }, rejoin: "306" },
      { n: "304", text: "Work" },
      { n: "306", text: "Finish", back_to: "300" },
    ] });
    expect(r.warnings).toEqual([]);
    expect(parseSvg(r.svg).prims.filter((p) => p.k === "arrow").length).toBe(6);
  });
  test("a return line goes round a side box that is in its way", () => {
    const r = renderFigure({ number: 5, type: "flow", steps: [
      { n: "500", decision: true, text: "Same?", side: { n: "501", text: "Restore" }, rejoin: "506" },
      { n: "502", decision: true, text: "Found?", side: { n: "503", text: "Leave alone" }, rejoin: "508" },
      { n: "504", text: "Replace" },
      { n: "506", text: "Record" },
      { n: "508", text: "Report" },
    ] });
    const arrows = parseSvg(r.svg).prims.filter((p) => p.k === "arrow") as { pts: [number, number][] }[];
    const boxes = parseSvg(r.svg).prims.filter((p) => p.k === "rect") as { x: number; y: number; w: number; h: number }[];
    for (const a of arrows) for (let i = 0; i < a.pts.length - 1; i++) {
      const [x1, y1] = a.pts[i], [x2, y2] = a.pts[i + 1];
      for (const b of boxes) {
        const inside = Math.max(x1, x2) > b.x + 1 && Math.min(x1, x2) < b.x + b.w - 1 && Math.max(y1, y2) > b.y + 1 && Math.min(y1, y2) < b.y + b.h - 1;
        expect(inside).toBe(false);
      }
    }
  });
  test("canvas figures take exact coordinates and warn about overflow", () => {
    const r = renderFigure({ number: 4, type: "canvas", width: 400, height: 300, items: [
      { box: [20, 20, 60, 40], text: "A label far too long for the box", num: "400" },
      { arrow: [[80, 40], [200, 40]], label: "x", label_at: [140, 34] },
    ] });
    expect(r.numerals).toEqual(["400"]);
    expect(r.warnings.length).toBe(1);
  });
  test("bad input is refused with a reason", () => {
    expect(() => renderFigure({ number: 1, type: "pie" })).toThrow(/flow, block, canvas/);
    expect(() => renderFigure({ number: 1, type: "block", nodes: [{ id: "a", col: 0, row: 0 }], edges: [{ from: "a", to: "b" }] })).toThrow(/does not exist/);
  });
});

describe("patty_check", () => {
  const failsWith = (file: string, original: string, changed: string, pattern: RegExp) => {
    write(file, changed);
    const r = check(packet, false);
    write(file, original);
    expect(r.passed).toBe(false);
    expect(r.errors.join("\n")).toMatch(pattern);
  };
  test("the fixture passes", () => {
    const r = check(packet, false);
    expect(r.errors).toEqual([]);
    expect(r.passed).toBe(true);
  });
  test("a changed line number fails", () => failsWith("EVIDENCE.md", EVIDENCE, EVIDENCE.replace("src/cache.ts:9 |", "src/cache.ts:10 |"), /not on that line\. The text is on line 9/));
  test("a line past the end of the file fails", () => failsWith("EVIDENCE.md", EVIDENCE, EVIDENCE.replace("src/cache.ts:9 |", "src/cache.ts:900 |"), /does not exist/));
  test("a missing file fails", () => failsWith("EVIDENCE.md", EVIDENCE, EVIDENCE.replace("src/cache.ts:2 |", "src/nope.ts:2 |"), /no such file/));
  test("a path outside the repo fails", () => failsWith("EVIDENCE.md", EVIDENCE, EVIDENCE.replace("src/cache.ts:2 |", "../../etc/hosts:2 |"), /leaves the repo/));
  test("a section with no evidence fails", () => failsWith("EVIDENCE.md", EVIDENCE, EVIDENCE.replace("Spec: 2", "Spec: 1"), /section 2 .* has no verified evidence/));
  test("a placeholder fails", () => failsWith("SPECIFICATION.md", SPEC, SPEC.replace("in-memory caches", "caches in [CITY]"), /placeholder remains/));
  test("limiting language fails", () => {
    for (const phrase of ["The invention is a cache.", "The store must be full.", "This step is essential.", "Expiry is critical.", "The first stage always runs."]) {
      failsWith("SPECIFICATION.md", SPEC, SPEC.replace("The capacity may differ.", phrase), /limiting language/);
    }
  });
  test("a numeral in the text and not in a figure fails", () => failsWith("SPECIFICATION.md", SPEC, SPEC.replace("a cache 102", "a cache 102 with an index 110"), /110 reads as a reference numeral/));
  test("a numeral in a figure and not in the text fails", () => failsWith("SPECIFICATION.md", SPEC, SPEC.replace(" and a hit count 108", ""), /FIG\. 1 has reference numeral 108/));
  test("a quantity is not taken for a numeral", () => {
    write("SPECIFICATION.md", SPEC.replace("The capacity may differ.", "The capacity may be about 900 entries, or a threshold of 250, or 4,096 bytes."));
    const r = check(packet, false);
    write("SPECIFICATION.md", SPEC);
    expect(r.errors).toEqual([]);
  });
  test("a figure the text never introduces fails", () => failsWith("SPECIFICATION.md", SPEC, SPEC.replace("- FIG. 2 is a flowchart of two-stage eviction.\n", ""), /FIG\. 2 is in figures\/ but the Brief Description/));
});

describe("prior art chart", () => {
  const REF = `Reference: US0000001A
Title: Cache with expiry
Kind: patent
Source: https://example.invalid/US0000001A
Date: 2001-01-01 (priority date, as the source lists it)
Fetched: 2026-01-01

## Abstract
A cache in which entries whose time to live has elapsed are deleted before any other entry.

## Claims
1. A method comprising deleting the least recently used entry when the cache is full.

## Related documents

### Similar documents (as the source lists them)
- US0000002A lowest hit count eviction
`;
  const CHART = `# Prior art chart

## M1. Two-stage eviction
Evidence: E1
- A. Expired entries are removed before any live entry.
- B. A live entry is removed only if the store is still full.
- C. The live entry removed is the one with the lowest hit count.

### US0000001A
- A: yes | entries whose time to live has elapsed are deleted before any other entry
- B: no
- C: partly | deleting the least recently used entry when the cache is full

Result: closest US0000001A; differs in B, C
Protect: yes | a competitor matching the eviction behaviour would need B, and B shows in what gets evicted

## M2. Store and lookup
Evidence: E2
- A. Entries carry an expiry time.
- B. A lookup of an expired entry deletes it.

Result: nothing close found
Protect: maybe | common practice in caches; hard to tell from outside whether a product does it
`;
  const withChart = (chart: string | null, fn: (r: ReturnType<typeof check>) => void, log?: unknown) => {
    mkdirSync(join(packet, "references"), { recursive: true });
    writeFileSync(join(packet, "references", "US0000001A.txt"), REF);
    if (log) writeFileSync(join(packet, "references", "search.json"), JSON.stringify(log));
    if (chart !== null) write("PRIOR_ART_CHART.md", chart);
    try {
      fn(check(packet, false));
    } finally {
      rmSync(join(packet, "references"), { recursive: true, force: true });
      rmSync(join(packet, "PRIOR_ART_CHART.md"), { force: true });
    }
  };
  test("a chart whose quotes are in the reference passes and reports each result", () =>
    withChart(CHART, (r) => {
      expect(r.errors).toEqual([]);
      expect(r.outcomes.map((o) => o.verdict)).toEqual([
        "closest reference lacks: B (A live entry is removed only if the store is still full.); C (The live entry removed is the one with the lowest hit count.)",
        "nothing close found among 0 references read; not a clearance",
      ]);
      expect(r.report).toContain("2 quotes found in the stored reference text");
    }));
  test("a quote that is not in the reference fails", () =>
    withChart(CHART.replace("deleted before any other entry", "deleted before live entries, in two stages"), (r) => expect(r.errors.join("\n")).toMatch(/is not in references\/US0000001A\.txt/)));
  test("a quote from the related-documents list does not count", () =>
    withChart(CHART.replace("- C: partly | deleting the least recently used entry when the cache is full", "- C: yes | lowest hit count eviction"), (r) => expect(r.errors.join("\n")).toMatch(/is not in references/)));
  test("a reference that was never fetched cannot be charted", () =>
    withChart(CHART.replace("### US0000001A", "### US9999999B2"), (r) => expect(r.errors.join("\n")).toMatch(/references\/US9999999B2\.txt does not exist/)));
  test("every element yes means knocked out, whatever the result line says", () =>
    withChart(CHART.replace("- B: no", "- B: yes | deleting the least recently used entry when the cache is full").replace("- C: partly", "- C: yes"), (r) => expect(r.errors.join("\n")).toMatch(/has to be "knocked out by US0000001A"/)));
  test("a knockout is reported loudly but is the human's call", () =>
    withChart(CHART.replace("- B: no", "- B: yes | deleting the least recently used entry when the cache is full").replace("- C: partly", "- C: yes").replace("Result: closest US0000001A; differs in B, C", "Result: knocked out by US0000001A").replace("Protect: yes |", "Protect: no |"), (r) => {
      expect(r.errors).toEqual([]);
      expect(r.warnings.join("\n")).toMatch(/knocked out by US0000001A/);
    }));
  test("a missing row and a made-up result form fail", () => {
    withChart(CHART.replace("- B: no\n", ""), (r) => expect(r.errors.join("\n")).toMatch(/no row for element B/));
    withChart(CHART.replace("Result: nothing close found", "Result: novel"), (r) => expect(r.errors.join("\n")).toMatch(/not one of the three forms/));
  });
  test("a knocked-out mechanism cannot be marked worth protecting, and the call is required", () => {
    withChart(CHART.replace("- B: no", "- B: yes | deleting the least recently used entry when the cache is full").replace("- C: partly", "- C: yes").replace("Result: closest US0000001A; differs in B, C", "Result: knocked out by US0000001A"), (r) => expect(r.errors.join("\n")).toMatch(/Protect has to be "no"/));
    withChart(CHART.replace(/Protect: maybe.*\n/, ""), (r) => expect(r.errors.join("\n")).toMatch(/no "Protect:" line/));
  });
  test("search results with no chart block the build; no search only warns", () => {
    const hit = [{ query: "q", at: "2026-01-01", hits: [{ title: "t", number: "US0000001A", link: "x" }], papers: [], code: [] }];
    withChart(null, (r) => expect(r.errors.join("\n")).toMatch(/PRIOR_ART_CHART\.md is missing/), hit);
    withChart(null, (r) => {
      expect(r.errors).toEqual([]);
      expect(r.warnings.join("\n")).toMatch(/No prior art search was run/);
    });
  });
});

describe("building around a patent", () => {
  const PATENT = `Reference: US0000009B2
Title: Tenant cache
Kind: patent
Source: https://example.invalid/US0000009B2
Date: 2015-01-01 (priority date, as the source lists it)
Fetched: 2026-01-01
Status: Active (as Google Patents lists it; confirm in USPTO Patent Center before relying on it)
Expiration: 2036-05-01
Owner: Example Corp
Independent claims: 1, 3

## Abstract
A cache for several tenants.

## Claims
### Claim 1 (independent)
1. A method, comprising: maintaining a data store that stores data for a plurality of tenants; storing an entry in an in-memory cache with an expiry time; and deleting the entry on a read after the expiry time.

### Claim 2 (dependent)
2. The method of claim 1, wherein the cache is a map.

### Claim 3 (independent)
3. A system comprising a processor configured to count hits for each entry in an in-memory cache and delete the entry having the fewest hits when the cache is full.

## Description
Text.

## Related documents
`;
  const CLAIMS = `# Claim chart

## US0000009B2 claim 1
- A. maintaining a data store that stores data for a plurality of tenants
- B. storing an entry in an in-memory cache with an expiry time
- C. deleting the entry on a read after the expiry time

- A: no | one store for one user; nothing in src/ carries a tenant identifier
- B: yes | src/cache.ts:19 | store.set(key, { value, expires: now + ttl, hits: 0 });
- C: yes | src/cache.ts:9-10 | store.delete(key);

Result: not found in the code: A

## US0000009B2 claim 3
- A. a processor configured to count hits for each entry in an in-memory cache
- B. delete the entry having the fewest hits when the cache is full

- A: yes | src/cache.ts:13 | entry.hits++;
- B: yes | src/cache.ts:27 | if (e.hits < least) { least = e.hits; worst = k; }

Result: every element found in the code

## Options
Drop the hit counter and evict the oldest entry instead; that removes claim 3 element A.
`;
  let crepo: string, cpacket: string;
  const run = async (chart: string, fn: (r: ReturnType<typeof check>) => void) => {
    writeFileSync(join(cpacket, "CLAIM_CHART.md"), chart);
    fn(check(cpacket, false));
  };
  beforeAll(async () => {
    crepo = mkdtempSync(join(tmpdir(), "patty-around-"));
    mkdirSync(join(crepo, "src"));
    writeFileSync(join(crepo, "src", "cache.ts"), CACHE_TS);
    const out = await start(crepo, "clearance", false);
    expect(out).toContain("building around someone else's patent");
    cpacket = join(crepo, "patty-packet");
    mkdirSync(join(cpacket, "references"), { recursive: true });
    writeFileSync(join(cpacket, "references", "US0000009B2.txt"), PATENT);
  });
  afterAll(() => rmSync(crepo, { recursive: true, force: true }));

  test("a chart in the claim's words with real citations passes, and says which claim reads on the code", () =>
    run(CLAIMS, (r) => {
      expect(r.errors).toEqual([]);
      expect(r.claimOutcomes.map((o) => [o.claim, o.allFound])).toEqual([[1, false], [3, true]]);
      expect(r.warnings.join("\n")).toMatch(/claim 3: every element of the claim was found/);
      expect(r.report).toContain("status Active");
      expect(r.report).toContain("What it is not: a freedom-to-operate opinion");
      expect(r.report).not.toMatch(/\bis clear\b|does not infringe|non-infringing|safe to/i);
    }));
  test("a paraphrased claim element fails", () => run(CLAIMS.replace("- A. maintaining a data store that stores data for a plurality of tenants", "- A. keeping a multi-user database"), (r) => expect(r.errors.join("\n")).toMatch(/not the claim's own words/)));
  test("an uncharted independent claim fails", () => run(CLAIMS.slice(0, CLAIMS.indexOf("## US0000009B2 claim 3")), (r) => expect(r.errors.join("\n")).toMatch(/claim 3 is independent and is not charted/)));
  test("a code citation that is not on the line fails", () => run(CLAIMS.replace("src/cache.ts:13 |", "src/cache.ts:14 |"), (r) => expect(r.errors.join("\n")).toMatch(/not on that line/)));
  test("the result has to match the rows", () => {
    run(CLAIMS.replace("Result: not found in the code: A", "Result: every element found in the code"), (r) => expect(r.errors.join("\n")).toMatch(/has to be "not found in the code: A"/));
    run(CLAIMS.replace("Result: every element found in the code", "Result: not found in the code: B"), (r) => expect(r.errors.join("\n")).toMatch(/has to be "every element found in the code"/));
    run(CLAIMS.replace("Result: every element found in the code", "Result: clear"), (r) => expect(r.errors.join("\n")).toMatch(/not one of the two forms/));
  });
  test("a no needs a reason, and a patent that was never fetched cannot be charted", () => {
    run(CLAIMS.replace("- A: no | one store for one user; nothing in src/ carries a tenant identifier", "- A: no"), (r) => expect(r.errors.join("\n")).toMatch(/a "no" needs the reason/));
    run(CLAIMS.replace(/US0000009B2/g, "US0000010B2"), (r) => expect(r.errors.join("\n")).toMatch(/is not a stored patent/));
  });
  test("the build writes a report that never says clear", async () => {
    writeFileSync(join(cpacket, "CLAIM_CHART.md"), CLAIMS);
    const out = await build(cpacket, {});
    expect(out).toStartWith("patty_build: CLEARANCE_REPORT.md written.");
    const rep = readFileSync(join(cpacket, "CLEARANCE_REPORT.md"), "utf8");
    expect(rep).toContain("Claim 3: EVERY ELEMENT FOUND in the code");
    expect(rep).toContain("Claim 1: not found in the code: A");
    expect(rep).toContain("This is not a freedom-to-operate opinion");
    expect(rep).toContain("It is not a law firm and this is not legal advice.");
    expect(existsSync(join(cpacket, "specification.pdf"))).toBe(false);
  });
});

describe("keyed patent source", () => {
  // Shaped like the responses SerpApi documents for its Google Patents engines.
  const DETAILS = {
    title: "Tenant cache", publication_number: "US0000009B2", priority_date: "2015-01-01", filing_date: "2016-02-02",
    assignees: ["Example Corp"],
    worldwide_applications: { "2016": [{ filing_date: "2016-02-02", country_code: "US", document_id: "patent/US0000009B2/en", legal_status: "Active", this_app: true }], "2019": [{ filing_date: "2019-03-03", country_code: "US", document_id: "patent/US20190000001A1/en", legal_status: "Pending" }] },
    events: [{ date: "2016-02-02", title: "Application filed by Example Corp", type: "filed" }, { date: "2036-05-01", title: "Adjusted expiration", type: "legal-status" }],
    abstract: "A cache for several tenants.",
    claims: ["1. A method, comprising:\nstoring an entry with an expiry time; and\ndeleting the entry on a read after the expiry time.", "2. The method of claim 1, wherein the cache is a map.", "3. A system comprising a processor configured to count hits for each entry."],
    child_applications: [{ application_number: "US16/000,001", relation_type: "Continuation", representative_publication: "US20190000001A1", filing_date: "2019-03-03", title: "Tenant cache" }],
    patent_citations: { original: [{ publication_number: "US5000000A", title: "Old cache", priority_date: "1990-01-01" }] },
    cited_by: { original: [{ publication_number: "US9999999B2", title: "Newer cache", priority_date: "2020-01-01" }] },
    similar_documents: [{ is_patent: true, publication_number: "US8888888B2", title: "Another cache", publication_date: "2014-01-01" }, { is_patent: false, title: "A paper" }],
    description_link: "https://serpapi.com/searches/x/google_patents_details/description.html",
  };
  test("a details response becomes a reference with status, expiry, owner, claims and family", async () => {
    const { referenceFromSerp, saveReference, readReference } = await import("../src/references.ts");
    const ref = referenceFromSerp("US0000009B2", DETAILS, "<p>Each tenant has its own cache.</p>");
    expect([ref.status, ref.expiration, ref.owner, ref.independent]).toEqual(["Active", "2036-05-01", "Example Corp", [1, 3]]);
    expect(ref.family?.join(" ")).toContain("Continuation of this one: US20190000001A1");
    expect(ref.similar?.map((r) => r.id)).toEqual(["US8888888B2"]);
    saveReference(packet, ref);
    const stored = readReference(packet, "US0000009B2")!;
    expect(stored.independent).toEqual([1, 3]);
    expect(stored.claims.get(1)).toContain("deleting the entry on a read after the expiry time");
    expect(stored.body).toContain("Each tenant has its own cache.");
    expect(readFileSync(join(packet, "references", "US0000009B2.txt"), "utf8")).toContain("Related applications: Continuation of this one");
    rmSync(join(packet, "references"), { recursive: true, force: true });
  });
  test("a search response becomes hits", async () => {
    const { hitsFromSerp } = await import("../src/priorart.ts");
    const r = hitsFromSerp({ search_information: { total_results: 1234 }, organic_results: [{ patent_id: "patent/US8110241B2/en", title: "Foaming powder", snippet: "A powder.", priority_date: "2004-08-17", assignee: "Kraft", publication_number: "US8110241B2" }] }, "q");
    expect(r.total).toBe(1234);
    expect(r.hits[0]).toMatchObject({ number: "US8110241B2", link: "https://patents.google.com/patent/US8110241B2/en", priority: "2004-08-17" });
  });
  test("the key is read from a file, never used offline, and never stored", async () => {
    const { serpKey, patentSource } = await import("../src/references.ts");
    const home = mkdtempSync(join(tmpdir(), "patty-home-"));
    writeFileSync(join(home, "serpapi_key"), "test-key-not-real\n");
    const saved = { off: process.env.PATTY_OFFLINE, home: process.env.PATTY_HOME };
    process.env.PATTY_HOME = home;
    expect(serpKey()).toBeNull();
    delete process.env.PATTY_OFFLINE;
    expect(serpKey()).toBe("test-key-not-real");
    expect(patentSource()).toContain("SerpApi");
    expect(patentSource()).not.toContain("test-key-not-real");
    process.env.PATTY_OFFLINE = saved.off;
    if (saved.home === undefined) delete process.env.PATTY_HOME;
    else process.env.PATTY_HOME = saved.home;
    rmSync(home, { recursive: true, force: true });
  });
});

describe("USPTO Open Data Portal", () => {
  // Shaped like PatentDataResponse in the portal's OpenAPI file (data.uspto.gov/swagger/swagger.yaml),
  // using its own example values.
  const META = {
    count: 1,
    patentFileWrapperDataBag: [{
      applicationNumberText: "14104993",
      applicationMetaData: {
        applicationStatusCode: 150, applicationStatusDescriptionText: "Patented Case", applicationStatusDate: "2016-05-18",
        filingDate: "2012-12-19", grantDate: "2016-06-07", patentNumber: "9362380", inventionTitle: "HETEROJUNCTION BIPOLAR TRANSISTOR",
        firstApplicantName: "STMicroelectronics S.A.", firstInventorName: "Pascal Chevalier", earliestPublicationNumber: "US 2014-0167116 A1",
      },
    }, {
      applicationNumberText: "16330077",
      applicationMetaData: { applicationStatusDescriptionText: "Docketed New Case - Ready for Examination", filingDate: "2019-03-01", inventionTitle: "Cache for tenants", earliestPublicationNumber: "US 2019-0000001 A1" },
    }],
    requestIdentifier: "0ff4c603-a290-4659-8092-f68b408150c4",
  };
  test("an application record becomes an official status line, kept in the stored reference", async () => {
    const { usptoStatusFromOdp, usptoApplicationNumber, saveReference, readReference } = await import("../src/references.ts");
    expect(usptoApplicationNumber("US14/104,993")).toBe("14104993");
    expect(usptoApplicationNumber("US:14/104,993")).toBe("14104993");
    expect(usptoApplicationNumber("PCT/US2007/019317")).toBeNull();
    const status = usptoStatusFromOdp(META)!;
    expect(status).toBe("Patented Case (status date 2016-05-18; application 14104993; patent 9362380 granted 2016-06-07)");
    expect(usptoStatusFromOdp({ count: 0, patentFileWrapperDataBag: [] })).toBeNull();
    saveReference(packet, { slug: "US9362380B2", kind: "patent", title: "Transistor", source: "x", body: "## Abstract\nA.\n\n## Claims\n### Claim 1 (independent)\n1. A transistor.", status: "Active", applicationNumber: "US14/104,993", usptoStatus: status });
    const text = readFileSync(join(packet, "references", "US9362380B2.txt"), "utf8");
    expect(text).toMatch(/^Application number: US14\/104,993$/m);
    expect(text).toMatch(/^USPTO status \(official, checked \d{4}-\d{2}-\d{2}\): Patented Case/m);
    const stored = readReference(packet, "US9362380B2")!;
    expect(stored.usptoStatus).toStartWith("Patented Case");
    expect(stored.status).toStartWith("Active");
    rmSync(join(packet, "references"), { recursive: true, force: true });
  });
  test("a search response becomes hits: grants by patent number, applications by publication number", async () => {
    const { hitsFromOdp } = await import("../src/priorart.ts");
    const r = hitsFromOdp(META, "q");
    expect(r.total).toBe(1);
    expect(r.hits.map((h) => h.number)).toEqual(["US9362380", "US20190000001A1"]);
    expect(r.hits[0]).toMatchObject({ title: "HETEROJUNCTION BIPOLAR TRANSISTOR", granted: "2016-06-07", assignee: "STMicroelectronics S.A." });
    expect(r.hits[0].snippet).toContain("USPTO status: Patented Case");
  });
  test("the SerpApi details response carries the application number through", async () => {
    const { referenceFromSerp } = await import("../src/references.ts");
    expect(referenceFromSerp("US11734097B1", { title: "t", application_number: "US17/160,053", claims: ["1. A thing."] }, "").applicationNumber).toBe("US17/160,053");
  });
});

describe("EPO Open Patent Services", () => {
  // Shaped like the responses in the OPS v3.2 reference guide (version 1.3.20) and its XML schemas.
  const SEARCH = `<?xml version="1.0" encoding="UTF-8"?>
<ops:world-patent-data xmlns:ops="http://ops.epo.org" xmlns="http://www.epo.org/exchange">
<ops:biblio-search total-result-count="57">
<ops:query syntax="CQL">ta all "cache eviction expired"</ops:query>
<ops:range begin="1" end="2"/>
<ops:search-result>
<exchange-documents>
<exchange-document system="ops.epo.org" family-id="37717388" country="EP" doc-number="1000000" kind="A1">
<bibliographic-data>
<publication-reference>
<document-id document-id-type="docdb"><country>EP</country><doc-number>1000000</doc-number><kind>A1</kind><date>20000517</date></document-id>
<document-id document-id-type="epodoc"><doc-number>EP1000000</doc-number><date>20000517</date></document-id>
</publication-reference>
<application-reference doc-id="1"><document-id document-id-type="epodoc"><doc-number>EP19990203729</doc-number><date>19991108</date></document-id></application-reference>
<priority-claims><priority-claim sequence="1" kind="national"><document-id document-id-type="epodoc"><doc-number>NL19981010536</doc-number><date>19981112</date></document-id></priority-claim></priority-claims>
<parties><applicants>
<applicant sequence="1" data-format="epodoc"><applicant-name><name>EXAMPLE CORP [US]</name></applicant-name></applicant>
<applicant sequence="1" data-format="original"><applicant-name><name>Example Corp.</name></applicant-name></applicant>
</applicants></parties>
<invention-title lang="de">Zwischenspeicher</invention-title>
<invention-title lang="en">Cache with expiry</invention-title>
</bibliographic-data>
<abstract lang="en"><p>Expired entries are removed before live ones.</p></abstract>
</exchange-document>
<exchange-document system="ops.epo.org" family-id="1" country="WO" doc-number="2019123456" kind="A1">
<bibliographic-data>
<publication-reference><document-id document-id-type="docdb"><country>WO</country><doc-number>2019123456</doc-number><kind>A1</kind><date>20190627</date></document-id></publication-reference>
<invention-title lang="en">Eviction of cache entries</invention-title>
</bibliographic-data>
</exchange-document>
</exchange-documents>
</ops:search-result>
</ops:biblio-search>
</ops:world-patent-data>`;
  const CLAIMS_BLOCK = `<?xml version="1.0" encoding="UTF-8"?>
<ops:world-patent-data xmlns:ops="http://ops.epo.org" xmlns:ftxt="http://www.epo.org/fulltext">
<ftxt:fulltext-documents><ftxt:fulltext-document system="ops.epo.org" fulltext-format="text-only">
<ftxt:bibliographic-data><ftxt:publication-reference data-format="docdb"><ftxt:document-id><ftxt:country>EP</ftxt:country><ftxt:doc-number>1000000</ftxt:doc-number><ftxt:kind>A1</ftxt:kind></ftxt:document-id></ftxt:publication-reference></ftxt:bibliographic-data>
<ftxt:claims lang="DE"><ftxt:claim><ftxt:claim-text>1. Ein Verfahren.</ftxt:claim-text></ftxt:claim></ftxt:claims>
<ftxt:claims lang="EN"><ftxt:claim><ftxt:claim-text>1. A method comprising storing an entry with an expiry time; and deleting the entry on a read after the expiry time.</ftxt:claim-text><ftxt:claim-text>2. The method according to claim 1, wherein the cache is a map.</ftxt:claim-text><ftxt:claim-text>3. A system comprising a processor configured to count hits for each entry.</ftxt:claim-text></ftxt:claim></ftxt:claims>
</ftxt:fulltext-document></ftxt:fulltext-documents>
</ops:world-patent-data>`;
  const CLAIMS_NUMBERED = `<fulltext-documents xmlns="http://www.epo.org/fulltext"><fulltext-document><claims id="claims01" lang="en">
<claim id="c-en-0001" num="0001"><claim-text>A method comprising storing an entry.</claim-text></claim>
<claim id="c-en-0002" num="0002"><claim-text>The method as claimed in claim 1, wherein the entry expires.</claim-text></claim>
</claims></fulltext-document></fulltext-documents>`;
  const DESCRIPTION = `<ops:world-patent-data xmlns:ops="http://ops.epo.org"><ftxt:fulltext-documents xmlns:ftxt="http://www.epo.org/fulltext"><ftxt:fulltext-document>
<ftxt:description lang="EN"><ftxt:p>Each tenant has its own cache.</ftxt:p><ftxt:p>Expired entries go first.</ftxt:p></ftxt:description>
</ftxt:fulltext-document></ftxt:fulltext-documents></ops:world-patent-data>`;

  test("a bibliographic search response becomes hits, English title preferred", async () => {
    const { hitsFromOps } = await import("../src/priorart.ts");
    const r = hitsFromOps(SEARCH);
    expect(r.total).toBe(57);
    expect(r.hits.map((h) => h.number)).toEqual(["EP1000000A1", "WO2019123456A1"]);
    expect(r.hits[0]).toMatchObject({ title: "Cache with expiry", priority: "1998-11-12", filed: "1999-11-08", assignee: "Example Corp.", snippet: "Expired entries are removed before live ones." });
    expect(r.hits[0].link).toBe("https://worldwide.espacenet.com/patent/search?q=pn%3DEP1000000A1");
  });
  test("claims in one text block or one element per claim both come out numbered, English first", async () => {
    const { claimsFromOps } = await import("../src/references.ts");
    const a = claimsFromOps(CLAIMS_BLOCK);
    expect(a.map((c) => c.n)).toEqual([1, 2, 3]);
    expect(a[1].text).toBe("The method according to claim 1, wherein the cache is a map.");
    const b = claimsFromOps(CLAIMS_NUMBERED);
    expect(b).toEqual([{ n: 1, text: "A method comprising storing an entry." }, { n: 2, text: "The method as claimed in claim 1, wherein the entry expires." }]);
  });
  test("biblio, claims and description become a stored reference that can be charted", async () => {
    const { referenceFromOps, saveReference, readReference, opsNumber } = await import("../src/references.ts");
    expect(opsNumber("EP1000000A1")).toBe("EP1000000.A1");
    expect(opsNumber("WO2019123456A1")).toBe("WO2019123456.A1");
    expect(opsNumber("US9362380B2")).toBeNull();
    const ref = referenceFromOps("EP1000000A1", SEARCH, CLAIMS_BLOCK, DESCRIPTION);
    expect([ref.title, ref.owner, ref.date, ref.dateLabel, ref.independent]).toEqual(["Cache with expiry", "Example Corp.", "1998-11-12", "priority date", [1, 3]]);
    saveReference(packet, ref);
    const stored = readReference(packet, "EP1000000A1")!;
    expect(stored.claims.get(2)).toBe("2. The method according to claim 1, wherein the cache is a map.");
    expect(stored.body).toContain("Each tenant has its own cache.\nExpired entries go first.");
    expect(stored.status).toContain("EPO OPS bibliographic data carries no legal status");
    rmSync(join(packet, "references"), { recursive: true, force: true });
  });
});

describe("PQAI", () => {
  // Shaped like the /search/102 response: the API guide's "results" list, with the fields
  // PQAI's open-source server writes for each document.
  const RESULTS = {
    results: [
      { id: "US7654321B2", type: "patent", publication_id: "US7654321B2", title: "Cache eviction by expiry", abstract: "Entries whose time has passed are removed first.", publication_date: "2010-02-02", www_link: "https://patents.google.com/patent/US7654321B2/en", owner: "Example Corp", image: null, alias: null, inventors: ["A. Person"], filing_date: "2007-01-01", priority_date: "2006-06-06", score: 0.91, snippet: null, mapping: null, index: "G06F" },
      { id: "10.1145/123", type: "npl", title: "A paper", abstract: "x", publication_date: "2001-01-01", www_link: "https://example.org/paper", score: 0.5 },
    ],
    query: "cache that evicts expired entries first", latent_query: null,
  };
  test("a search response becomes hits, papers left out", async () => {
    const { hitsFromPqai } = await import("../src/priorart.ts");
    const r = hitsFromPqai(RESULTS, "q");
    expect(r.hits).toHaveLength(1);
    expect(r.hits[0]).toMatchObject({ number: "US7654321B2", priority: "2006-06-06", filed: "2007-01-01", assignee: "Example Corp", inventor: "A. Person", snippet: "Entries whose time has passed are removed first." });
  });
});

describe("patent sources merged", () => {
  test("one publication found by several sources is listed once, with every source and the fullest number", async () => {
    const { mergeHits, publicationKey } = await import("../src/priorart.ts");
    expect(publicationKey("US 9,362,380 B2")).toBe("US9362380");
    expect(publicationKey("US20140167116A1")).toBe("US20140167116");
    const hit = (number: string, title = number) => ({ title, number, link: `https://patents.google.com/patent/${number}/en` });
    const merged = mergeHits([
      { source: "Google Patents (SerpApi)", hits: [hit("US9362380B2"), hit("US1111111B1")] },
      { source: "USPTO ODP", hits: [hit("US2222222"), { ...hit("US9362380"), granted: "2016-06-07" }] },
      { source: "PQAI", hits: [hit("US2222222B2")] },
    ]);
    // First hits of every source, then second hits.
    expect(merged.map((h) => h.number)).toEqual(["US9362380B2", "US2222222B2", "US1111111B1"]);
    expect(merged[0].sources).toEqual(["Google Patents (SerpApi)", "USPTO ODP"]);
    expect(merged[0].granted).toBe("2016-06-07");
    expect(merged[1].sources).toEqual(["USPTO ODP", "PQAI"]);
    expect(merged[1].link).toBe("https://patents.google.com/patent/US2222222B2/en");
  });
  test("a source that failed is reported on its own, and an old search log still loads", async () => {
    const { priorArt, readSearchLog } = await import("../src/priorart.ts");
    mkdirSync(join(packet, "references"), { recursive: true });
    const OLD = { query: "old query from 0.5.0", at: "2026-11-10T00:00:00.000Z", total: 3, hits: [{ title: "Old hit", number: "US1234567B2", link: "https://patents.google.com/patent/US1234567B2/en" }], papers: [], code: [] };
    const NEW = {
      query: "new query", at: "2026-11-11T00:00:00.000Z", total: 10, papers: [], code: [],
      hits: [{ title: "Found twice", number: "US7654321B2", link: "https://patents.google.com/patent/US7654321B2/en", sources: ["Google Patents (SerpApi)", "PQAI"] }],
      patentSources: [{ name: "Google Patents (SerpApi)", total: 10, count: 1 }, { name: "EPO OPS", count: 0, error: "EPO OPS: HTTP 403 (This request has been rejected due to the violation of Fair Use policy)" }, { name: "PQAI", count: 1 }],
    };
    writeFileSync(join(packet, "references", "search.json"), JSON.stringify([OLD, NEW]));
    expect(readSearchLog(packet)).toHaveLength(2);
    await priorArt(packet, [], ["US0000001A"]);
    const md = readFileSync(join(packet, "PRIOR_ART.md"), "utf8");
    expect(md).toContain("3 results reported; the first 1:");
    expect(md).toContain("US1234567B2");
    expect(md).toContain("Search unavailable from EPO OPS: EPO OPS: HTTP 403");
    expect(md).toContain("Per source: Google Patents (SerpApi) 10 reported, 1 listed; EPO OPS unavailable");
    expect(md).toContain("US7654321B2 · from Google Patents (SerpApi), PQAI");
    rmSync(join(packet, "references"), { recursive: true, force: true });
    rmSync(join(packet, "PRIOR_ART.md"), { force: true });
  });
  test("keys are read from files, listed as connected sources, never printed, and scrubbed from errors", async () => {
    const { patentSource, scrub } = await import("../src/references.ts");
    const { sources, sourcesLine } = await import("../src/sources.ts");
    const home = mkdtempSync(join(tmpdir(), "patty-home-"));
    const secrets = { uspto_key: "uspto-test-not-real", epo_key: "epo-key-test-not-real", epo_secret: "epo-secret-test-not-real", pqai_key: "pqai-test-not-real" };
    for (const [f, v] of Object.entries(secrets)) writeFileSync(join(home, f), `${v}\n`);
    const saved = { off: process.env.PATTY_OFFLINE, home: process.env.PATTY_HOME };
    process.env.PATTY_HOME = home;
    expect(patentSource()).not.toContain("USPTO");
    delete process.env.PATTY_OFFLINE;
    const listed = patentSource();
    const line = sourcesLine();
    const out = await sources(false);
    process.env.PATTY_OFFLINE = saved.off;
    if (saved.home === undefined) delete process.env.PATTY_HOME;
    else process.env.PATTY_HOME = saved.home;
    rmSync(home, { recursive: true, force: true });
    expect(listed).toContain("USPTO Open Data Portal (your key); EPO Open Patent Services (your key); PQAI (your key)");
    expect(line).toContain("EPO OPS (connected)");
    for (const name of ["USPTO Open Data Portal", "EPO Open Patent Services", "PQAI"]) expect(out).toContain(`## ${name}: CONNECTED (your account)`);
    for (const v of Object.values(secrets)) {
      expect(out + listed + line).not.toContain(v);
      expect(scrub(`HTTP 401: bad token ${v}`, v)).toBe("HTTP 401: bad token [key]");
    }
  });
});

describe("patty_sources", () => {
  test("lists every connection, says whose accounts they are, and never prints a key", async () => {
    const { sources, sourcesLine } = await import("../src/sources.ts");
    const home = mkdtempSync(join(tmpdir(), "patty-home-"));
    writeFileSync(join(home, "serpapi_key"), "test-key-not-real\n");
    const saved = { off: process.env.PATTY_OFFLINE, home: process.env.PATTY_HOME };
    process.env.PATTY_HOME = home;
    const offline = await sources(true);
    expect(offline).toContain("SerpApi (Google Patents data): NOT CONNECTED");
    expect(offline).toContain("Live test: not tested (PATTY_OFFLINE=1)");
    delete process.env.PATTY_OFFLINE;
    const out = await sources(false);
    process.env.PATTY_OFFLINE = saved.off;
    if (saved.home === undefined) delete process.env.PATTY_HOME;
    else process.env.PATTY_HOME = saved.home;
    rmSync(home, { recursive: true, force: true });
    expect(out).toContain("SerpApi (Google Patents data): CONNECTED (your account)");
    expect(out).toContain("Patty has no accounts of its own");
    expect(out).toContain("USPTO Open Data Portal: NOT CONNECTED");
    expect(out).toContain("EPO Open Patent Services: NOT CONNECTED");
    expect(out).toContain("PQAI: NOT CONNECTED");
    expect(out).toContain("https://projectpq.ai/api-pricing/");
    expect(out).not.toContain("NOT BUILT IN");
    expect(out).toContain("Clerq");
    expect(out).not.toContain("test-key-not-real");
    expect(sourcesLine()).toContain("patty_sources");
  });
});

describe("patty_build", () => {
  test("refuses while the check fails", async () => {
    write("SPECIFICATION.md", SPEC.replace("in-memory caches", "caches in [CITY]"));
    const out = await build(packet, {});
    write("SPECIFICATION.md", SPEC);
    expect(out).toStartWith("patty_build refused");
    expect(existsSync(join(packet, "specification.pdf"))).toBe(false);
  });
  test("writes the filing copies and leaves the filing to the human", async () => {
    const out = await build(packet, { first_public_disclosure: { date: "2024-02-29", what: "test value" } });
    expect(out).toStartWith("patty_build: done. Nothing has been filed.");
    for (const f of ["specification.pdf", "drawings.pdf"]) {
      const bytes = readFileSync(join(packet, f));
      expect(bytes.subarray(0, 8).toString()).toBe("%PDF-1.6");
      expect(bytes.includes("/FontFile2")).toBe(true);
      expect(bytes.includes("/Encrypt")).toBe(false);
    }
    const steps = readFileSync(join(packet, "FILING_STEPS.md"), "utf8");
    const numbered = steps.split("\n").filter((l) => /^\d+\. /.test(l));
    expect(numbered.slice(-3).map((l) => l.match(/\*\*(\w+)\.\*\*/)?.[1])).toEqual(["Sign", "Submit", "Pay"]);
    expect(steps).toContain("confirm on the current USPTO fee schedule");
    expect(steps).not.toMatch(/\$\s?\d/);
    const docket = readFileSync(join(packet, "DOCKET.md"), "utf8");
    expect(docket).toContain("2025-02-28");
    expect(docket).toContain("unverified");
    const cover = readFileSync(join(packet, "COVER_SHEET.md"), "utf8");
    expect(cover).toContain("Cache Eviction in Two Stages");
    expect(cover).toContain("you enter this");
    for (const f of ["FILING_STEPS.md", "DOCKET.md", "COVER_SHEET.md"]) expect(readFileSync(join(packet, f), "utf8")).toContain("It is not a law firm and this is not legal advice.");
    const status = JSON.parse(readFileSync(join(packet, "STATUS.json"), "utf8"));
    expect(status.done.build).toBeString();
    expect(status.waiting_on_human.join(" ")).toContain("sign, submit and pay");
  });
  test("dates", () => {
    expect(plusOneYear("2026-10-25")).toBe("2027-10-25");
    expect(plusOneYear("2024-02-29")).toBe("2025-02-28");
  });
});

describe("patty_prior_art and patty_tm_check without a network", () => {
  test("a failed search is written down and does not throw", async () => {
    const { priorArt } = await import("../src/priorart.ts");
    const out = await priorArt(packet, ["cache eviction of expired entries before live entries"]);
    expect(out).toContain("search unavailable");
    expect(readFileSync(join(packet, "PRIOR_ART.md"), "utf8")).toContain("Search unavailable");
    expect(check(packet, false).passed).toBe(true);
  });
  test("the knockout says it could not check, and never says clear", async () => {
    const { tmCheck } = await import("../src/tm.ts");
    const out = await tmCheck(packet, "Examplemark", "online software for testing");
    expect(out).toContain("Search unavailable");
    const k = readFileSync(join(packet, "TM_KNOCKOUT.md"), "utf8");
    expect(k).toContain("The USPTO register was not searched");
    expect(readFileSync(join(packet, "TM_FIELDS.md"), "utf8")).toContain("Class 42");
  });
});

describe("what a full run on a real repo got wrong (0.7.0)", () => {
  test("claims on consecutive lines stay separate paragraphs; wrapped prose does not split", () => {
    const b = specBlocks("# T\n## Example Claims\n1. A method comprising\n   storing a record.\n2. The method of claim 1.\n3. The method of claim 2.\n## Field\nIt takes about\n7. seconds.");
    const p = b.filter((x) => x.kind === "p").map((x) => x.runs.map((r) => r.text).join(""));
    expect(p).toEqual(["1. A method comprising storing a record.", "2. The method of claim 1.", "3. The method of claim 2.", "It takes about 7. seconds."]);
  });
  test("source code served as text is not run through the HTML stripper", () => {
    expect(isHtml("text/plain; charset=utf-8", "if a < b:\n  x\nif c > d:")).toBe(false);
    expect(isHtml("text/html", "x")).toBe(true);
    expect(isHtml("", "<!doctype html><p>")).toBe(true);
    expect(isHtml("application/octet-stream", "a < b")).toBe(false);
  });
  test("a packet with no patent search says so first", () => {
    const q = { query: "q", at: "", hits: [], papers: [], code: [] };
    const none = searchCoverage([{ ...q, error: "HTTP 503" }, { ...q, error: "HTTP 503" }]);
    expect(none.patentsSearched).toBe(false);
    expect(none.lines[0]).toContain("No patents were searched");
    expect(searchCoverage([q, { ...q, error: "x" }]).lines[0]).toContain("1 of 2");
    expect(searchCoverage([]).lines[0]).toContain("No prior art search was run");
  });
  test("the cautious grace date needs a public remote", () => {
    const first = "- Commits: 6. First commit: 2026-11-12T00:22:17-06:00. Last commit: 2026-12-25T13:42:21-06:00.";
    expect(cautiousDisclosure([first, "- Remote origin: https://github.com/a/b · PUBLIC: an anonymous request can read it"])).toBe("2026-11-12");
    expect(cautiousDisclosure([first, "- Remote origin: https://github.com/a/b · private"])).toBeNull();
  });
  test("the versions agree", () => {
    const at = (p: string) => JSON.parse(readFileSync(join(import.meta.dir, "..", p), "utf8")).version;
    expect(at("package.json")).toBe(VERSION);
    expect(at("plugin/.claude-plugin/plugin.json")).toBe(VERSION);
  });
});
