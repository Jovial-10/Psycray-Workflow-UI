import { writeFileSync } from "node:fs"
import { readFileSync } from "node:fs"
// Saves the live Psycray workflows to n8n/workflows/backups/<name>.<suffix>.json (deploy-n8n.ts requires a fresh backup).
//   node scripts/backup-n8n.mjs 2026-12-07c
const env = (n) => readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n").find((l) => l.startsWith(n + "="))?.slice(n.length + 1).trim()
const host = env("N8N_WEBHOOK_BASE").replace(/\/webhook\/.*$/, "")
for (const [id, file] of [["w3vjp1OmemH8zG3A", "psycray-research-agent-v2"], ["oRmS31cJqbOcTmQ4", "psycray-research-api"], ["gGaWTj8LKazKErXE", "psycray-icp-api"]]) {
  const d = await (await fetch(`${host}/api/v1/workflows/${id}`, { headers: { "X-N8N-API-KEY": env("N8N_API_KEY") } })).json()
  writeFileSync(new URL(`../n8n/workflows/backups/${file}.${process.argv[2]}.json`, import.meta.url), JSON.stringify(d, null, 2) + "\n")
  console.log(file, d.updatedAt, d.nodes.length, "active=" + d.active)
}
