/** Account Brief parsing: real brief shapes from the n8n workflow. */
import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { briefSection, listItem, parseBrief } from "../../src/lib/brief.ts"

// Shape of a live brief (morganolson.com, 2026-12-07), shortened
const live = `**Company Summary:**  
Morgan Olson is a leader in the walk-in van industry.

**Key Findings & Digital Maturity:**  
Moderate digital maturity.

**Relevant Recent Signals:**  
- Expansion into Class 2 market with the Kestrel platform.
- Sale of manufacturing facility in Pittsylvania County.

**ICP Fit & Pursuit Verdict:**  
Score: 57/100, Moderate Fit.

**Potential Psycray Service Opportunities:**  
- System integration

**Likely Roles or Departments to Contact:**  
- Director of Operations
- IT Manager

**Suggested Outreach Talking Points:**  
- Their Kestrel launch

**Sources & Evidence:**  
- https://morganolson.com`

describe("Account Brief parsing", () => {
  it("maps every live heading onto the eight standard sections, in order", () => {
    assert.deepEqual(parseBrief(live).map((s) => s.key), ["summary", "findings", "signals", "verdict", "opportunities", "contacts", "talking_points", "sources"])
    assert.equal(parseBrief(live)[2].title, "Recent Signals")
  })

  it("handles numbered and markdown headings, and drops AI lead-ins and title lines", () => {
    const text = "Sure, here's the Account Brief for Acme:\n# Account Brief: Acme\n1. Company Summary\nAcme makes valves.\n### Likely Roles or Departments to Contact\n- COO"
    const s = parseBrief(text)
    assert.deepEqual(s.map((x) => x.key), ["summary", "contacts"])
    assert.deepEqual(s[0].lines, ["Acme makes valves."])
  })

  it("keeps unrecognised content instead of dropping it", () => {
    const s = parseBrief("Intro line before any heading.\n**Budget Notes:**\nUnknown budget.")
    assert.deepEqual(s.map((x) => [x.key, x.title]), [["other", "Overview"], ["other", "Budget Notes"]])
  })

  it("extracts one section and its list items (contacts for the Overview)", () => {
    const contacts = briefSection(live, "contacts")!
    assert.deepEqual(contacts.lines.map(listItem), ["Director of Operations", "IT Manager"])
    assert.equal(briefSection(null, "contacts"), null)
  })
})
