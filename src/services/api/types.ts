import type { Proposal } from "@/lib/scoring/icpAssistant"
import type { IcpConfig } from "@/lib/scoring/icpEngine"
import type {
  CompanyList,
  IcpConfigState,
  IcpConfigVersion,
  IcpDraft,
  RescoreAllSummary,
  ScoreHistoryEntry,
  RescoreResponse,
  ResearchJob,
  ResearchJobList,
  ResearchRequest,
  StartResearchResponse,
} from "@/types/research"

/**
 * The contract every backend implementation must satisfy.
 * Pages and hooks depend on this interface — never on a concrete client —
 * so swapping mock data for n8n is a one-line change in `index.ts`.
 */
export interface ResearchApi {
  /** Start the n8n research workflow for a company name or domain. */
  startResearch(request: ResearchRequest): Promise<StartResearchResponse>

  /** Current state of a research job, including the result once finished. */
  getResearchJob(jobId: string): Promise<ResearchJob>

  /** Researched companies (validated and unreachable), newest first. */
  listCompanies(): Promise<CompanyList>

  /** Recent research requests and their outcomes, newest first. */
  listResearchJobs(): Promise<ResearchJobList>

  /**
   * Re-score saved research with the current ICP configuration.
   * Uses the stored evidence only: no new research, no LLM calls.
   */
  recalculateScore(domain: string): Promise<RescoreResponse>

  /** Published ICP versions (newest first) and which one is active. */
  getIcpConfig(): Promise<IcpConfigState>

  /**
   * Publishes a new immutable ICP version and makes it active.
   * 409 when `baseVersionId` is no longer the active version.
   * `publishedBy` is optional attribution, not authentication.
   */
  publishIcpConfig(input: { config: IcpConfig; baseVersionId: number; note: string; publishedBy: string; draftId?: number | null }): Promise<IcpConfigVersion>

  /** Makes an existing published version active. Creates nothing. 409 when `baseActiveId` is stale. */
  activateIcpVersion(versionId: number, baseActiveId: number): Promise<void>

  /**
   * Saves work in progress: creates a draft, updates `draftId` in place, or
   * returns an existing draft with identical settings (never a duplicate).
   * 409 + existingVersionId when the settings equal a published version.
   */
  saveIcpDraft(input: { draftId: number | null; name: string; config: IcpConfig; basedOnVersionId: number | null }): Promise<{ draft: IcpDraft; action: "create" | "update" | "reuse"; errors: string[] }>

  deleteIcpDraft(draftId: number): Promise<void>

  /** Deletes an unused custom version. 409 when scores use it (archive instead); 400 for version 1 or the active version. */
  deleteIcpVersion(versionId: number): Promise<void>

  /** Rescores every saved company with the active version, from saved evidence. */
  rescoreAll(): Promise<RescoreAllSummary>

  /**
   * Asks the ICP assistant to read a natural-language instruction against
   * the current draft. Returns a proposal only; nothing is saved or published.
   * 400 bad instruction, 429 rate limited, 502 model failed or returned garbage.
   */
  interpretIcp(instruction: string, draft: IcpConfig): Promise<Proposal>

  /** Archives (hides) or restores a version. Never deletes. Version 1 and the active version can't be archived. */
  archiveIcpVersion(versionId: number, archived: boolean): Promise<void>

  /** A company's score history, newest first. */
  getScoreHistory(domain: string): Promise<ScoreHistoryEntry[]>
}

/** A failed API call, with a message that is safe to show to users. */
export class ApiError extends Error {
  readonly status: number
  /** Extra reasons from the server, e.g. every validation error. */
  readonly details: string[]
  /** An existing version the request duplicates (activate it instead). */
  readonly existingVersionId: number | null

  constructor(message: string, status: number, details: string[] = [], existingVersionId: number | null = null) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.details = details
    this.existingVersionId = existingVersionId
  }
}
