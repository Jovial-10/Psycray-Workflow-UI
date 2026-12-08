import {
  canonicalJson,
  evaluate,
  supplementEvidence,
  toSummary,
  validateConfig,
  type IcpConfig,
  type IcpScoreResult,
} from "@/lib/scoring/icpEngine"
import type { CompanyResearchRecord } from "@/types/research"
import type { MappingIssue } from "@/lib/scoring/icpAssistant"

/** Same settings, ignoring the version label. */
export function sameConfig(a: IcpConfig, b: IcpConfig): boolean {
  return canonicalJson({ ...a, version: "" }) === canonicalJson({ ...b, version: "" })
}

export function hasEvidence(record: CompanyResearchRecord): boolean {
  return record.status === "validated" && !!record.synthesized_research?.icp_evidence
}

export interface Preview {
  /** The company scored with the published version (same engine as the server). */
  published: IcpScoreResult
  /** The company scored with the draft; null while the draft is invalid. */
  draft: IcpScoreResult | null
}

/**
 * Scores a saved company's evidence with the published version and with the
 * draft. Same evidence on both sides, so every difference is configuration.
 * Runs in the browser with the shared engine; nothing is saved.
 */
export function previewCompany(
  record: CompanyResearchRecord,
  published: IcpConfig,
  publishedId: number,
  draft: IcpConfig,
): Preview | null {
  const saved = record.synthesized_research?.icp_evidence
  if (!saved) return null
  const evidence = supplementEvidence(saved, record.company_facts)
  const base = evaluate(evidence, { config: published, config_version_id: publishedId, snapshot_id: null, calculated_at: null })
  const draftResult =
    validateConfig(draft).length === 0
      ? evaluate(evidence, {
          config: { ...draft, version: "draft" },
          snapshot_id: null,
          calculated_at: null,
          previous: toSummary(base),
        })
      : null
  return { published: base, draft: draftResult }
}

export const pct = (fraction: number) => `${Math.round(fraction * 100)}%`

/** What the ICP Studio editor has open: a published version or a saved draft. */
export type EditorSource = { kind: "version"; id: number } | { kind: "draft"; id: number }

/** URL form: "v5" or "d2". */
export const sourceParam = (s: EditorSource) => `${s.kind === "version" ? "v" : "d"}${s.id}`

export function parseSourceParam(value: string | null): EditorSource | null {
  const m = value?.match(/^([vd])(\d+)$/)
  return m ? { kind: m[1] === "v" ? "version" : "draft", id: Number(m[2]) } : null
}

const SETTING_BY_OP: Record<string, string> = {
  set_weight: "Criterion weight",
  set_baseline: "Baseline",
  set_industry: "Industry",
  set_size_band: "Employee range",
  set_digital_need: "Digital opportunity",
  set_growth_signal: "Growth signal",
  set_growth_window: "Growth signal window",
  set_owner_type: "Project owner",
  set_countries: "Preferred countries",
  set_requirement: "Requirement",
}

/**
 * Mapping issues from a server that only sends the technical `rejected` list
 * (before the ICP API was redeployed with `mapping_issues`). They can be left
 * out, not re-mapped, because the original change isn't available.
 */
export function issuesFromRejected(rejected: string[]): MappingIssue[] {
  return rejected.map((text) => {
    const unknown = text.match(/^(set_\w+): unknown \w+ (".*")$/)
    if (unknown) {
      let value = unknown[2]
      try {
        value = String(JSON.parse(unknown[2]))
      } catch {
        // keep the quoted text
      }
      const shown = value.replace(/_/g, " ")
      const setting = SETTING_BY_OP[unknown[1]] ?? "Setting"
      return { setting, subject: shown, problem: `“${shown}” isn't a supported ${setting.toLowerCase()}.`, field: null, change: null }
    }
    const op = text.match(/^(set_\w+)/)?.[1]
    return {
      setting: (op && SETTING_BY_OP[op]) || "Unsupported change",
      subject: (op && SETTING_BY_OP[op]) || "Assistant suggestion",
      problem: "The assistant suggested a value the ICP can't use.",
      field: null,
      change: null,
    }
  })
}
