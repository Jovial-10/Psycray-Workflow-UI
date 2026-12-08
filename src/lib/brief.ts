/**
 * Splits a model-written Account Brief (loose markdown) into the eight
 * standard sections, so it can be read and navigated like a report. Headings
 * are matched by meaning ("Relevant Recent Signals" → Recent Signals);
 * anything unrecognised is kept as its own section, never dropped.
 */
export type BriefSectionKey =
  | "summary"
  | "findings"
  | "signals"
  | "verdict"
  | "opportunities"
  | "contacts"
  | "talking_points"
  | "sources"
  | "other"

export const BRIEF_SECTIONS: { key: Exclude<BriefSectionKey, "other">; title: string; match: RegExp }[] = [
  { key: "summary", title: "Company Summary", match: /summary|overview/i },
  { key: "findings", title: "Key Findings & Digital Maturity", match: /finding|maturity/i },
  { key: "signals", title: "Recent Signals", match: /signal|news|recent/i },
  { key: "verdict", title: "ICP Fit & Pursuit Verdict", match: /verdict|icp|fit|pursu/i },
  { key: "opportunities", title: "Potential Psycray Service Opportunities", match: /opportunit|service/i },
  { key: "contacts", title: "Likely Roles or Departments to Contact", match: /role|contact|department|decision/i },
  { key: "talking_points", title: "Suggested Outreach Talking Points", match: /talking|outreach|pitch/i },
  { key: "sources", title: "Sources & Evidence", match: /source|evidence|reference/i },
]

export interface BriefSection {
  key: BriefSectionKey
  title: string
  /** Content lines (trimmed, non-empty), in order; blank lines become "" separators. */
  lines: string[]
}

const LEAD_IN = /^(sure|certainly|of course|here(?:'|’)?s|here is)\b.*:$/i
const TITLE_LINE = /^#*\s*\**account brief\b/i

/** A heading line's text, or null when the line is content. */
function headingOf(line: string): string | null {
  const strip = (t: string) => t.replace(/\*\*/g, "").replace(/:\s*$/, "").replace(/^\d+\.\s*/, "").trim()
  const md = line.match(/^#{1,6}\s+(.+)$/)?.[1]
  if (md) return strip(md)
  const bold = line.match(/^\*\*([^*]+)\*\*:?$/)?.[1]
  if (bold) return strip(bold)
  const numbered = line.match(/^\d+\.\s+\**([A-Z][^.]{2,60}?)\**:?$/)?.[1]
  if (numbered && BRIEF_SECTIONS.some((s) => s.match.test(numbered))) return strip(numbered)
  const bare = line.replace(/[:*]/g, "").trim()
  if (bare.length < 60 && BRIEF_SECTIONS.some((s) => s.title.toLowerCase() === bare.toLowerCase())) return bare
  return null
}

export function parseBrief(text: string): BriefSection[] {
  const sections: BriefSection[] = []
  let current: BriefSection | null = null
  for (const [i, raw] of text.split("\n").entries()) {
    const line = raw.trim()
    if (i === 0 && LEAD_IN.test(line)) continue
    if (TITLE_LINE.test(line)) continue
    const heading = line ? headingOf(line) : null
    if (heading) {
      const known = BRIEF_SECTIONS.find((s) => s.match.test(heading) && !sections.some((x) => x.key === s.key))
      current = { key: known?.key ?? "other", title: known?.title ?? heading, lines: [] }
      sections.push(current)
      continue
    }
    if (!current) {
      if (!line) continue
      current = { key: "other", title: "Overview", lines: [] }
      sections.push(current)
    }
    current.lines.push(line)
  }
  // Trim blank edges
  for (const s of sections) {
    while (s.lines[0] === "") s.lines.shift()
    while (s.lines.at(-1) === "") s.lines.pop()
  }
  return sections.filter((s) => s.lines.length > 0)
}

/** One section's lines, e.g. the contacts list for the Overview. */
export function briefSection(text: string | null | undefined, key: BriefSectionKey): BriefSection | null {
  return text ? (parseBrief(text).find((s) => s.key === key) ?? null) : null
}

/** "- item" / "* item" / "• item" / "1. item" → "item"; null for non-list lines. */
export function listItem(line: string): string | null {
  return line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/)?.[1] ?? null
}
