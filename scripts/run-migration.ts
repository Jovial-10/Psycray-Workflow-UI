/**
 * Runs one SQL migration against Neon through n8n's existing Postgres
 * credential (there are no database credentials outside n8n).
 *
 *   node scripts/run-migration.ts n8n/sql/006_icp_drafts_and_activation.sql "SELECT … AS check"
 *
 * Creates a temporary webhook workflow, calls it once, then deactivates and
 * deletes it. The optional second argument is a read-only verification query
 * whose result is printed. Live database: run only with the owner's go-ahead.
 */
import { randomUUID } from "node:crypto"
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
function env(name: string): string {
  const line = readFileSync(join(root, ".env.local"), "utf8").split("\n").find((l) => l.startsWith(`${name}=`))
  const value = line?.slice(name.length + 1).trim().replace(/^["']|["']$/g, "")
  if (!value) throw new Error(`${name} is missing from .env.local`)
  return value
}

const [file, verify = "SELECT 1 AS ok;"] = process.argv.slice(2)
if (!file) throw new Error("Usage: node scripts/run-migration.ts <file.sql> [verification query]")
const host = env("N8N_WEBHOOK_BASE").replace(/\/webhook\/.*$/, "")
const api = async (method: string, path: string, body?: unknown) => {
  const r = await fetch(`${host}/api/v1${path}`, {
    method,
    headers: { "X-N8N-API-KEY": env("N8N_API_KEY"), "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!r.ok) throw new Error(`${method} ${path} → HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`)
  return r.json() as Promise<Record<string, any>>
}

const path = `psycray/tmp-migrate-${randomUUID().slice(0, 8)}`
const pg = { postgres: { id: "V1HMewWXgQBIMFpN", name: "Postgres account 6" } }
const node = (name: string, query: string, x: number) => ({
  parameters: { operation: "executeQuery", query, options: {} },
  id: randomUUID(), name, type: "n8n-nodes-base.postgres", typeVersion: 2.7, position: [x, 0], credentials: pg, alwaysOutputData: true, executeOnce: true,
})
const wf = await api("POST", "/workflows", {
  name: "TEMP psycray migration",
  settings: { executionOrder: "v1" },
  nodes: [
    { parameters: { httpMethod: "POST", path, authentication: "headerAuth", responseMode: "lastNode", options: {} }, id: randomUUID(), name: "Hook", type: "n8n-nodes-base.webhook", typeVersion: 2, position: [0, 0], webhookId: randomUUID(), credentials: { httpHeaderAuth: { id: "7RkLwKAkSSYctcRB", name: "X-Psycray-Key" } } },
    node("Migrate", readFileSync(join(root, file), "utf8"), 220),
    node("Verify", verify, 440),
  ],
  connections: { Hook: { main: [[{ node: "Migrate", type: "main", index: 0 }]] }, Migrate: { main: [[{ node: "Verify", type: "main", index: 0 }]] } },
})
try {
  await api("POST", `/workflows/${wf.id}/activate`)
  let r: Response | undefined
  for (let i = 0; i < 15; i++) {
    r = await fetch(`${host}/webhook/${path}`, { method: "POST", headers: { "X-Psycray-Key": env("N8N_WEBHOOK_SECRET") } })
    if (r.status !== 404) break
    await new Promise((ok) => setTimeout(ok, 1000))
  }
  console.log("migration:", r!.status, await r!.text())
} finally {
  await api("POST", `/workflows/${wf.id}/deactivate`).catch(() => {})
  for (let i = 0; i < 10; i++) {
    const d = await fetch(`${host}/api/v1/workflows/${wf.id}`, { method: "DELETE", headers: { "X-N8N-API-KEY": env("N8N_API_KEY") } })
    if (d.ok) { console.log("temporary workflow deleted"); break }
    await new Promise((ok) => setTimeout(ok, 2000))
  }
}
