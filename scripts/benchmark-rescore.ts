/**
 * Re-checks the real-company benchmark without paid research: re-scores each
 * benchmark company's STORED evidence with the current engine and the default
 * ICP, and compares with the scores recorded in the benchmark file.
 *
 *   node scripts/benchmark-rescore.ts [base-url] [benchmark.json]
 *   base-url defaults to http://localhost:5173 (any app origin that proxies /api)
 *
 * Read-only: one GET /api/companies. A difference means either the engine
 * changed or the company's research was refreshed after the benchmark.
 */
import { readFileSync } from "node:fs"
import { DEFAULT_ICP_CONFIG, ICP_ALGORITHM_VERSION, evaluate, supplementEvidence, type IcpEvidence } from "../src/lib/scoring/icpEngine.ts"

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "")
const file = process.argv[3] ?? "docs/benchmarks/2026-12-07.json"

interface Expected {
  domain: string
  company: string
  C_v4_new?: { score: number; tier: string; criteria: Record<string, { score: number; status: string }> }
}
const bench = JSON.parse(readFileSync(file, "utf8")) as { results: Expected[] }

const res = await fetch(`${base}/api/companies`, { headers: { Accept: "application/json" } })
if (!res.ok) throw new Error(`GET /api/companies → HTTP ${res.status}`)
const { records } = (await res.json()) as {
  records: { domain: string; updated_at: string; company_facts: unknown; synthesized_research: { icp_evidence?: IcpEvidence } | null }[]
}

let same = 0
let compared = 0
const rows: string[] = []
for (const b of bench.results) {
  const expected = b.C_v4_new
  const record = records.find((r) => r.domain === b.domain)
  const evidence = record?.synthesized_research?.icp_evidence
  if (!expected || !record || !evidence) {
    rows.push(`?  ${b.domain.padEnd(28)} ${!record ? "not in saved companies" : !evidence ? "no stored evidence" : "no benchmark result"}`)
    continue
  }
  const now = evaluate(supplementEvidence(evidence, record.company_facts), { config: DEFAULT_ICP_CONFIG, snapshot_id: null, calculated_at: null })
  compared++
  const ok = now.score === expected.score && now.tier === expected.tier
  if (ok) same++
  rows.push(
    `${ok ? "✓" : "≠"}  ${b.domain.padEnd(28)} benchmark ${String(expected.score).padStart(3)} ${expected.tier.padEnd(13)} now ${String(now.score).padStart(3)} ${now.tier}` +
      (ok ? "" : `   (research saved ${record.updated_at.slice(0, 10)})`),
  )
}
console.log(`Engine ${ICP_ALGORITHM_VERSION}, default ICP, stored evidence from ${base}\n`)
console.log(rows.join("\n"))
console.log(`\n${same} of ${compared} comparable companies match the benchmark exactly (${bench.results.length - compared} without a benchmark result or stored evidence).`)
