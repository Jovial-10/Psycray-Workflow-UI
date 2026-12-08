import type { MappingIssue } from "@/lib/scoring/icpAssistant"

export type Resolution = { kind: "mapped"; key: string; label: string } | { kind: "omitted" }

export const mappingSelectId = (i: number) => `mapping-${i}`

/** Moves focus to the first item that still needs a decision. */
export function focusFirstUnresolved(issues: MappingIssue[], resolutions: Record<number, Resolution>) {
  const i = issues.findIndex((_, n) => !resolutions[n])
  if (i === -1) return
  const el = document.getElementById(mappingSelectId(i)) ?? document.getElementById(`${mappingSelectId(i)}-omit`)
  el?.scrollIntoView({ block: "center", behavior: "smooth" })
  el?.focus({ preventScroll: true })
}

