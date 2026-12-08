import type { z } from "zod"
import {
  companyListSchema,
  archiveSchema,
  draftSavedSchema,
  okSchema,
  icpConfigStateSchema,
  proposalSchema,
  publishResponseSchema,
  rescoreAllSchema,
  scoreHistorySchema,
  researchJobListSchema,
  rescoreResponseSchema,
  researchJobSchema,
  startResearchResponseSchema,
} from "./schemas"
import { ApiError, type ResearchApi } from "./types"

/**
 * Talks to `/api/*` on the same origin. A reverse proxy (Vite in development,
 * nginx in production) forwards these calls to the n8n webhooks and adds the
 * secret header, so no credentials ever reach the browser.
 */
const API_BASE = "/api"

async function request<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { Accept: "application/json", ...init?.headers },
    })
  } catch {
    throw new ApiError("Could not reach the research service. Check your connection.", 0)
  }

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      body && typeof body === "object" && "error" in body && typeof body.error === "string"
        ? body.error
        : `The research service returned an error (HTTP ${response.status}).`
    const details =
      body && typeof body === "object" && "details" in body && Array.isArray(body.details)
        ? body.details.filter((d): d is string => typeof d === "string")
        : []
    const existing =
      body && typeof body === "object" && "existing_version_id" in body && typeof body.existing_version_id === "number"
        ? body.existing_version_id
        : null
    throw new ApiError(message, response.status, details, existing)
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    console.error("Unexpected API response", path, parsed.error.issues, body)
    throw new ApiError("The research service returned an unexpected response.", response.status)
  }
  return parsed.data
}

export const httpResearchApi: ResearchApi = {
  startResearch({ input, refresh = false }) {
    return request("/research", startResearchResponseSchema, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input, refresh }),
    })
  },

  getResearchJob(jobId) {
    return request(`/research/status?id=${encodeURIComponent(jobId)}`, researchJobSchema)
  },

  async listCompanies() {
    const { records } = await request("/companies", companyListSchema)
    return { records, source: "live" as const }
  },

  async listResearchJobs() {
    const { jobs } = await request("/research/jobs", researchJobListSchema)
    return { jobs, source: "live" as const }
  },

  getIcpConfig() {
    return request("/icp/config", icpConfigStateSchema)
  },

  async publishIcpConfig({ config, baseVersionId, note, publishedBy, draftId }) {
    const { version } = await request("/icp/config", publishResponseSchema, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config, base_version_id: baseVersionId, note, published_by: publishedBy, draft_id: draftId ?? null }),
    })
    return version
  },

  async activateIcpVersion(versionId, baseActiveId) {
    await request("/icp/activate", okSchema, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version_id: versionId, base_active_version_id: baseActiveId }),
    })
  },

  saveIcpDraft({ draftId, name, config, basedOnVersionId }) {
    return request("/icp/draft", draftSavedSchema, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft_id: draftId, name, config, based_on_version_id: basedOnVersionId }),
    })
  },

  async deleteIcpDraft(draftId) {
    await request("/icp/draft/delete", okSchema, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft_id: draftId }),
    })
  },

  async deleteIcpVersion(versionId) {
    await request("/icp/version/delete", okSchema, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version_id: versionId }),
    })
  },

  rescoreAll() {
    return request("/icp/rescore", rescoreAllSchema, { method: "POST" })
  },

  interpretIcp(instruction, draft) {
    return request("/icp/interpret", proposalSchema, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instruction, config: draft }),
    })
  },

  async archiveIcpVersion(versionId, archived) {
    await request("/icp/archive", archiveSchema, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version_id: versionId, archived }),
    })
  },

  async getScoreHistory(domain) {
    const { entries } = await request(`/icp/history?domain=${encodeURIComponent(domain)}`, scoreHistorySchema)
    return entries
  },

  recalculateScore(domain) {
    return request("/research/rescore", rescoreResponseSchema, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain }),
    })
  },
}
