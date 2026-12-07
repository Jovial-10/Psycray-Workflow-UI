/**
 * Engine v4: growth signals and Digital Opportunity, from the cases the
 * 2026-12-07 audit found in live research (quoted text is from those runs).
 */
import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  DEFAULT_ICP_CONFIG,
  fingerprint,
  normalizeConfig,
  normalizeEvidence,
  scoreCompany,
  type IcpEvidence,
} from "./engine.ts"

const ctx = (domain: string, urls: string[] = [], researched_at = "2026-12-07T06:30:00.000Z") => ({
  domain,
  researched_at,
  external_urls: urls,
})
const criterion = (ev: IcpEvidence, key: string) => scoreCompany(ev).criteria.find((c) => c.key === key)!

describe("Digital Opportunity measures where Psycray could help", () => {
  it("what a company sells never counts (SquareStack, Zapier)", () => {
    const squarestack = normalizeEvidence(
      {
        digital_opportunities: [
          { service: "system_integration", level: "confirmed", about: "own_offering", evidence: "SquareStack integrates all your business apps into one dashboard.", source: "https://squarestack.com" },
          { service: "data_reporting", level: "confirmed", about: "own_offering", evidence: "Access enhanced analytics for many apps when you need a closer look.", source: "https://squarestack.com" },
        ],
      },
      ctx("squarestack.com"),
    )
    const d = criterion(squarestack, "digital_opportunity")
    assert.equal(d.score, 0)
    assert.equal(d.status, "unknown")
    assert.match(d.reason, /2 items describe what the company sells, not counted/)
  })

  it("levels: confirmed 100%, supported 80%, exploratory 40% of the weight", () => {
    const at = (level: string) =>
      criterion(
        normalizeEvidence(
          { digital_opportunities: [{ service: "customer_portal", level, about: "own_operations", evidence_is: "customer_experience", rationale: "Parts ordering runs through phone and email", evidence: "Call your dealer to order parts", source: "https://morganolson.com" }] },
          ctx("morganolson.com"),
        ),
        "digital_opportunity",
      )
    assert.equal(at("confirmed").score, 30)
    assert.equal(at("supported").score, 24)
    assert.equal(at("exploratory").score, 12)
    assert.equal(at("supported").classification, "Supported opportunity, not a confirmed project")
    assert.match(at("supported").reason, /^Supported opportunity: customer or partner portal\. Parts ordering runs through phone and email/)
  })

  it("a 'confirmed' need without a retrieved source counts only as supported", () => {
    const d = criterion(
      normalizeEvidence(
        { digital_opportunities: [{ service: "workflow_automation", level: "confirmed", about: "own_operations", evidence_is: "how_they_operate", evidence: "Manual intake", source: "https://made-up.example/post" }] },
        ctx("acme.example"),
      ),
      "digital_opportunity",
    )
    assert.equal(d.score, 24)
  })

  it("evidence describing what they sell is never a need, whatever the classifier said (Zapier, 2026-12-07 run)", () => {
    const d = criterion(
      normalizeEvidence(
        { digital_opportunities: [{ service: "workflow_automation", level: "exploratory", about: "own_operations", evidence_is: "what_they_sell", evidence: "Zapier enables users to automate workflows across over 10,000 apps", source: "https://zapier.com" }] },
        ctx("zapier.com"),
      ),
      "digital_opportunity",
    )
    assert.equal(d.score, 0)
    assert.match(d.reason, /1 item describe what the company sells, not counted/)
  })

  it("a general company profile supports at most an exploratory idea (NVIDIA, 2026-12-07 run)", () => {
    const d = criterion(
      normalizeEvidence(
        { digital_opportunities: [{ service: "internal_dashboards", level: "supported", about: "own_operations", evidence_is: "general_profile", evidence: "NVIDIA provides solutions for AI, HPC, and modern workloads.", source: "https://nvidia.com" }] },
        ctx("nvidia.com"),
      ),
      "digital_opportunity",
    )
    assert.equal(d.score, 12)
  })

  it("website opportunities from page text stay exploratory; a source can confirm them (Elly's Tacos, 2026-12-07 run)", () => {
    const at = (level: string, evidence: string) =>
      criterion(
        normalizeEvidence(
          { digital_opportunities: [{ service: "website_modernization", level, about: "own_operations", evidence_is: "customer_experience", evidence, source: "https://ellystacosbartlett.com" }] },
          ctx("ellystacosbartlett.com"),
        ),
        "digital_opportunity",
      )
    const fromText = at("supported", "The site highlights basic business information")
    assert.equal(fromText.score, 12)
    assert.match(fromText.reason, /website modernisation kept exploratory: page text can't show whether a site is dated/)
    assert.equal(at("confirmed", "Our new website is under construction").score, 30)
  })

  it("technology a company already uses is context, never score", () => {
    const ev = normalizeEvidence(
      { technology_context: [{ evidence: "Uses Bridgit for workforce planning", source: "https://gobridgit.com/case" }] },
      ctx("powerconstruction.net", ["https://gobridgit.com/case"]),
    )
    const d = criterion(ev, "digital_opportunity")
    assert.equal(d.score, 0)
    assert.match(d.attributes["technology in use"], /Bridgit/)
  })

  it("older (v3) evidence is read conservatively and labelled", () => {
    // Stored SquareStack evidence from engine v3: product features recorded as "stated" needs
    const v3 = normalizeEvidence(
      { digital_needs: [{ type: "system_integration", basis: "stated", evidence: "SquareStack integrates all your business apps into one dashboard.", source: "https://squarestack.com" }] },
      ctx("squarestack.com"),
    )
    const d = criterion(v3, "digital_opportunity")
    assert.equal(d.score, 24) // stated → supported (was 30/30 under v3)
    assert.match(d.reason, /from pre-v4 evidence; refresh to re-assess/)
  })

  it("an unknown opportunity is unknown, not failed, and says what is missing", () => {
    const d = criterion(normalizeEvidence({}, ctx("timhendersonlaw.com")), "digital_opportunity")
    assert.equal(d.status, "unknown")
    assert.ok(d.missing)
  })
})

describe("Growth signals recognise real business developments", () => {
  const sources = [
    "https://www.jbpoindexter.com/facility",
    "https://news.example/leader",
    "https://www.bloomberg.com/stripe-openrouter",
    "https://news.example/investment",
  ]
  const ev = (signals: unknown[], domain = "morganolson.com") => normalizeEvidence({ growth_signals: signals }, ctx(domain, sources))

  it("new facilities, investments and modernisation are counted", () => {
    const g = criterion(
      ev([
        { type: "new_facility", date: "2026-03-05", about_target: true, evidence: "Morgan Olson facility purchase", source_url: sources[0] },
        { type: "modernization", date: "2026-10-06", about_target: true, evidence: "Hiring a Data Center Modernization Project Manager", source_url: "https://www.morganolson.com/careers/1" },
      ]),
      "growth_signals",
    )
    assert.equal(g.score, 25) // 0.6 + 0.6, capped at 100%
    assert.equal(g.classification, "Verified growth signals")
  })

  it("leadership changes count by significance, as organisational change", () => {
    const minor = criterion(ev([{ type: "leadership_change", date: "2026-08-01", about_target: true, significance: "minor", evidence: "New regional sales director", source_url: sources[1] }]), "growth_signals")
    const major = criterion(ev([{ type: "leadership_change", date: "2026-08-01", about_target: true, significance: "major", evidence: "New CEO appointed", source_url: sources[1] }]), "growth_signals")
    assert.equal(minor.score, 3.1) // 25 × 0.25 × 0.5
    assert.equal(major.score, 6.3) // 25 × 0.25
    assert.equal(major.classification, "Organisational changes only")
    assert.match(major.reason, /^Organisational change: leadership change \(2026-08-01\)/)
  })

  it("being acquired is an ownership change, not growth (OpenRouter)", () => {
    const g = criterion(
      ev([{ type: "ownership_change", date: "2026-08-19", about_target: true, evidence: "Stripe to acquire OpenRouter", source_url: sources[2] }], "openrouter.ai"),
      "growth_signals",
    )
    assert.equal(g.score, 5) // 25 × 0.2 (was 12.5 as "acquisition" growth under v3)
  })

  it("inferred developments count at the inferred share", () => {
    const g = criterion(ev([{ type: "expansion", date: null, about_target: true, basis: "inferred", evidence: "Recruiting field staff across Chicago", source_url: "https://morganolson.com/" }]), "growth_signals")
    assert.equal(g.score, 3.8) // 25 × 0.6 × 0.5 (undated) × 0.5 (inferred)
    assert.equal(g.classification, "Inferred growth signals")
  })

  it("old news is 'no recent signals', with the latest date shown (SquareStack 2022–23)", () => {
    const g = criterion(
      ev([
        { type: "funding", date: "2023-03-23", about_target: true, evidence: "Charleston Angel Partners invested in SquareStack.", source_url: sources[3] },
        { type: "leadership_change", date: "2022-08-20", about_target: true, evidence: "Bill Drohan joined SquareStack's executive team.", source_url: sources[1] },
      ]),
      "growth_signals",
    )
    assert.equal(g.status, "not_met")
    assert.match(g.reason, /No relevant development in the last 18 months \(2 older: latest 2023-03-23\)/)
  })

  it("signals about other companies are still excluded (Machines Italia's magazine)", () => {
    const g = criterion(ev([{ type: "new_facility", date: "2026-11-30", about_target: false, evidence: "ADR expands U.S. footprint with a new facility in Iowa.", source_url: sources[0] }], "machinesitalia.org"), "growth_signals")
    assert.equal(g.score, 0)
    assert.equal(g.status, "unknown")
  })
})

describe("explainability and determinism", () => {
  const full = normalizeEvidence(
    {
      industry: { category: "industrial_supplier", label: "Industrial distribution", evidence: "Distributor of valves", source: "https://acme.example" },
      employee_count_evidence: [{ value: 40, evidence: "40 employees", source: "https://acme.example/about" }],
      digital_opportunities: [{ service: "customer_portal", level: "supported", about: "own_operations", evidence_is: "customer_experience", rationale: "Orders by phone and fax", evidence: "Call or fax your order", source: "https://acme.example/order" }],
      growth_signals: [{ type: "new_facility", date: "2026-09-01", about_target: true, evidence: "Opens second warehouse", source_url: "https://acme.example/news" }],
      project_owners: [{ type: "operations_leader", basis: "stated", evidence: "Jane Doe, COO", source: "https://acme.example/team" }],
    },
    ctx("acme.example"),
  )

  it("every criterion carries its rule, classification, attributes and missing information", () => {
    for (const c of scoreCompany(full).criteria) {
      assert.ok(c.rule.length > 20, c.key)
      assert.ok(c.classification, c.key)
      assert.ok(Object.keys(c.attributes).length > 0, c.key)
    }
    const d = scoreCompany(full).criteria.find((c) => c.key === "digital_opportunity")!
    assert.match(d.rule, /confirmed need 100%, supported 80%, exploratory 40%/)
    assert.equal(d.missing, "Direct confirmation of the need (discovery call, job post, stated problem)")
  })

  it("same evidence, same config, same engine → identical result; list order doesn't matter", () => {
    const again = normalizeEvidence(
      {
        digital_opportunities: [
          { service: "workflow_automation", level: "exploratory", about: "own_operations", evidence: "b", source: "https://x.example" },
          { service: "customer_portal", level: "supported", about: "own_operations", evidence: "a", source: "https://x.example" },
        ],
      },
      ctx("x.example"),
    )
    const reversed = normalizeEvidence(
      {
        digital_opportunities: [
          { service: "customer_portal", level: "supported", about: "own_operations", evidence: "a", source: "https://x.example" },
          { service: "workflow_automation", level: "exploratory", about: "own_operations", evidence: "b", source: "https://x.example" },
        ],
      },
      ctx("x.example"),
    )
    assert.equal(fingerprint(again), fingerprint(reversed))
    assert.deepEqual(scoreCompany(again), scoreCompany(reversed))
    assert.deepEqual(scoreCompany(full), scoreCompany(JSON.parse(JSON.stringify(full))))
  })

  it("published v3-era configs load with every v4 service and level", () => {
    const v3 = normalizeConfig({
      ...DEFAULT_ICP_CONFIG,
      digitalOpportunity: { types: ["workflow_automation", "system_integration", "customer_portal", "custom_software", "legacy_modernization", "data_reporting"], stated: 1, inferred: 0.5 },
      growthSignalStrength: { hiring: 0.6, funding: 0.6, expansion: 0.6, acquisition: 0.5, partnership: 0.3, product_launch: 0.3 },
    })
    assert.equal(v3.digitalOpportunity.types.length, 10)
    assert.equal(v3.digitalOpportunity.confirmed, 1)
    assert.equal(v3.growthSignalStrength.new_facility, 0.6)
    // A deliberately narrowed v3 list stays narrowed
    assert.deepEqual(normalizeConfig({ digitalOpportunity: { types: ["customer_portal"] } }).digitalOpportunity.types, ["customer_portal"])
  })
})

describe("stays discriminative", () => {
  it("a supported opportunity at a small distributor outscores a consumer retailer with nothing to offer", () => {
    const distributor = normalizeEvidence(
      {
        industry: { category: "industrial_supplier", evidence: "Industrial distributor", source: "https://d.example" },
        employee_count_evidence: [{ value: 45, evidence: "45 staff", source: "https://d.example/about" }],
        digital_opportunities: [{ service: "customer_portal", level: "supported", about: "own_operations", evidence_is: "customer_experience", evidence: "Order by fax", source: "https://d.example/order" }],
      },
      ctx("d.example"),
    )
    const retailer = normalizeEvidence(
      {
        industry: { category: "retail_consumer", evidence: "Online store", source: "https://r.example" },
        employee_count_evidence: [{ value: 5000, evidence: "5,000 employees", source: "https://r.example/about" }],
      },
      ctx("r.example"),
    )
    assert.equal(scoreCompany(distributor).score, 59) // 20 + 15 + 24
    assert.equal(scoreCompany(retailer).score, 0)
  })
})
