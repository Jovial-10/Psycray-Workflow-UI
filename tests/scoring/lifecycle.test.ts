/** ICP configuration lifecycle: activate, drafts, no duplicates, safe deletion (n8n nodes, stubbed). */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, it } from "node:test"
import { ICP_WORKFLOW, nodeCode } from "../../scripts/n8n-scoring.ts"
import { DEFAULT_ICP_CONFIG, type IcpConfig } from "./engine.ts"
import { runCodeNode } from "./n8nHarness.ts"

type Json = Record<string, any>
const run = (node: string, ctx: Parameters<typeof runCodeNode>[1]) => runCodeNode(nodeCode(ICP_WORKFLOW, node)!, ctx)[0].json as Json
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const cfg = (patch: (c: IcpConfig) => void, version = "x"): IcpConfig => {
  const c = clone(DEFAULT_ICP_CONFIG)
  c.version = version
  patch(c)
  return c
}

// Live state on 2026-12-07: v5 has v1's settings (the duplicate this work prevents)
const v1 = cfg(() => {}, "psycray-default-2026-11-21")
const v2 = cfg((c) => (c.baseline = 10), "psycray-default-v2")
const versions = [
  { id: 1, version: 1, label: v1.version, config: v1 },
  { id: 2, version: 2, label: v2.version, config: v2 },
]

describe("publishing never creates a duplicate version", () => {
  const publish = (body: Json, active = 2) =>
    run("Validate ICP Config", {
      nodes: { "Publish ICP Request": [{ json: { body } }] },
      input: [{ json: { profile_id: 1, slug: "psycray-default", active_version_id: active, active_config: versions.find((v) => v.id === active)!.config, max_version: 2, versions } }],
    })

  it("settings identical to an older version → 409 pointing at it, so it can be activated instead", () => {
    const out = publish({ base_version_id: 2, config: { ...v1, version: "anything" } })
    assert.equal(out.http_status, 409)
    assert.equal(out.existing_version_id, 1)
    assert.match(out.error, /identical to psycray-default-2026-11-21 \(version 1\)\. Activate that version/)
  })

  it("settings identical to the active version → nothing changed", () => {
    assert.match(publish({ base_version_id: 2, config: v2 }).error, /Nothing changed/)
  })

  it("modified settings → a valid new version, and the published draft id is passed on", () => {
    const out = publish({ base_version_id: 2, config: cfg((c) => (c.baseline = 15)), draft_id: 7 })
    assert.equal(out.http_status, 201)
    assert.equal(out.label, "psycray-default-v3")
    assert.equal(out.draft_id, 7)
    assert.deepEqual(out.change_summary, [{ kind: "baseline", text: "Baseline 10 → 15" }])
  })
})

describe("drafts are saved, updated in place and never duplicated", () => {
  const save = (body: Json, drafts: Json[] = []) =>
    run("Prepare Draft", {
      nodes: { "Save Draft Request": [{ json: { body } }] },
      input: [{ json: { profile_id: 1, versions, drafts } }],
    })

  it("a new draft is created with a settings key", () => {
    const out = save({ name: "Try baseline 15", config: cfg((c) => (c.baseline = 15)), based_on_version_id: 2 })
    assert.equal(out.action, "create")
    assert.equal(out.based_on_version_id, 2)
    assert.match(out.config_key, /^[0-9a-f]{16}$/)
  })

  it("editing a draft updates it in place", () => {
    const first = save({ name: "A", config: cfg((c) => (c.baseline = 15)) })
    const out = save({ draft_id: 3, name: "A", config: cfg((c) => (c.baseline = 20)) }, [{ id: 3, config_key: first.config_key }])
    assert.equal(out.action, "update")
    assert.equal(out.draft_id, 3)
  })

  it("saving settings another draft already has reuses it (repeated clicks, reopening)", () => {
    const first = save({ name: "A", config: cfg((c) => (c.baseline = 15)) })
    const out = save({ name: "A again", config: cfg((c) => (c.baseline = 15)) }, [{ id: 3, config_key: first.config_key }])
    assert.deepEqual(out, { http_status: 200, reuse_draft_id: 3, action: "reuse" })
  })

  it("an unchanged published version is not saved as a draft", () => {
    const out = save({ name: "copy", config: v1 })
    assert.equal(out.http_status, 409)
    assert.equal(out.existing_version_id, 1)
  })

  it("a deleted draft can't be updated", () => {
    assert.equal(save({ draft_id: 99, config: cfg((c) => (c.baseline = 5)) }).http_status, 404)
  })

  it("work in progress may be invalid; the errors are reported, not blocking", () => {
    const out = save({ name: "WIP", config: cfg((c) => (c.weights.industry_fit = 50)) })
    assert.equal(out.action, "create")
    assert.ok(out.errors.some((e: string) => /total exactly 100%/.test(e)))
  })

  it("the database also refuses duplicate drafts", () => {
    assert.match(readFileSync(new URL("../../n8n/sql/006_icp_drafts_and_activation.sql", import.meta.url), "utf8"), /UNIQUE \(profile_id, config_key\)/)
  })
})

describe("activating an existing version (no new record)", () => {
  const activate = (r: Json) => run("Check Activation", { nodes: {}, input: [{ json: r }] })

  it("activates", () => {
    assert.deepEqual(activate({ found: 1, archived: false, label: "v1", activated: 1, active_before: 5, version_id: 1 }), {
      http_status: 200,
      body: { active_version_id: 1, label: "v1" },
    })
  })
  it("already active is a no-op, not an error", () => {
    assert.equal(activate({ found: 1, archived: false, label: "v5", activated: 0, active_before: 5, version_id: 5 }).body.unchanged, true)
  })
  it("refuses archived versions, stale requests and unknown versions", () => {
    assert.equal(activate({ found: 1, archived: true, activated: 0, active_before: 5, version_id: 2 }).http_status, 400)
    assert.equal(activate({ found: 1, archived: false, activated: 0, active_before: 4, version_id: 2 }).http_status, 409)
    assert.equal(activate({ found: 0 }).http_status, 404)
  })
  it("the SQL only changes the profile's pointer", () => {
    const wf = JSON.parse(readFileSync(ICP_WORKFLOW, "utf8")) as { nodes: Json[] }
    const q = wf.nodes.find((n) => n.name === "Activate Version")!.parameters.query as string
    assert.match(q, /UPDATE icp_profiles p\s+SET active_version_id = \$1/)
    assert.doesNotMatch(q, /INSERT INTO icp_config_versions/)
  })
})

describe("deleting versions is safe", () => {
  const del = (r: Json) => run("Check Version Deletion", { nodes: {}, input: [{ json: r }] })

  it("the original default version can never be deleted", () => {
    assert.match(del({ found: 1, version: 1, label: "v1", is_active: false, refs: 0, deleted: 0 }).error, /version 1\) cannot be deleted/)
  })
  it("the active version can't be deleted", () => {
    assert.equal(del({ found: 1, version: 5, is_active: true, refs: 0, deleted: 0 }).http_status, 400)
  })
  it("a version used by scores can only be archived (historical scores stay reproducible)", () => {
    const out = del({ found: 1, version: 3, label: "psycray-default-v3", is_active: false, refs: 5, deleted: 0 })
    assert.equal(out.http_status, 409)
    assert.match(out.error, /used by 5 saved or historical scores, so it can only be archived/)
  })
  it("an unused custom version is deleted", () => {
    assert.equal(del({ found: 1, version: 4, label: "v4", is_active: false, refs: 0, deleted: 1 }).http_status, 200)
  })
  it("drafts delete freely", () => {
    assert.equal(run("Check Draft Deletion", { nodes: {}, input: [{ json: { deleted: 1 } }] }).http_status, 200)
    assert.equal(run("Check Draft Deletion", { nodes: {}, input: [{ json: { deleted: 0 } }] }).http_status, 404)
  })
})
