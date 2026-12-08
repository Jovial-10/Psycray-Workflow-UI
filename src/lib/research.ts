import type { CompanyFacts, CompanyResearchRecord } from "@/types/research"

export function isParsedFacts(facts: CompanyResearchRecord["company_facts"]): facts is CompanyFacts {
  return !!facts && !("raw" in facts)
}

export function formatDate(iso: string) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
}

export function formatDay(iso: string) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(undefined, { dateStyle: "medium" })
}

/** The company's display name from its research. */
export function companyName(record: CompanyResearchRecord): string {
  const facts = isParsedFacts(record.company_facts) ? record.company_facts : null
  return record.synthesized_research?.company_name || facts?.company_name || record.domain
}
