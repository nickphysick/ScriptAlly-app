/**
 * Query stage source v1 · Part C — RECOMPUTE EVERY QUERY IN ONE ACCOUNT (one-off, idempotent).
 *
 * Some queries carry a stage their own log contradicts: a "Full Sent" step in `queries/{id}/activity` while the stored
 * `status` still says "Full Requested" (a seed re-wrote the status over a log an earlier run had left). This runs the
 * app's own derivation (`planQueryRepair` → `computeRecomputedFields`, the single writer's) over every query in the
 * signed-in account and lists what would change; `--apply` writes exactly the fields `recomputeQuery` writes.
 *
 *   ALLOW_LIVE_FIRESTORE=1 npx tsx tests/e2e/recomputeAccount.mts                 dry run (reads only)
 *   ALLOW_LIVE_FIRESTORE=1 npx tsx tests/e2e/recomputeAccount.mts --apply         write, after a backup
 *   ALLOW_LIVE_FIRESTORE=1 npx tsx tests/e2e/recomputeAccount.mts --revert <file> put the backed-up fields back
 *
 * The account is the one the e2e harness signs in as (`.env.local`'s SA_E2E_EMAIL / SA_E2E_PASSWORD), unless
 * SA_E2E_EMAIL and SA_E2E_PASSWORD are set in the environment — which is how another account is repaired, by its owner.
 * Without ALLOW_LIVE_FIRESTORE=1 it talks to the local emulator (tests/e2e/fsTarget.mjs); prod is refused either way.
 *
 * ⚠️ A query with no status-bearing step in its log is LEFT ALONE and counted ("no history"): an empty log derives
 *    Queried with no dates, which would flatten a stage that was only ever stored.
 * ⚠️ The backup holds the account's own query fields, so it goes to ~/ScriptAlly-backups, never into the (public) repo.
 * ⚠️ Idempotent: a second run plans nothing for a query the first one repaired. `--apply` re-reads every written query
 *    and exits 1 if any still differs.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { collection, deleteField, doc, getDoc, getDocs, updateDoc } from "firebase/firestore";
import { harnessDb } from "./harnessDocs";
import { planQueryRepair, REPAIR_FIELDS, type RepairPlan } from "../../src/lib/recomputeRepair";

const { db, uid } = await harnessDb();
const APPLY = process.argv.includes("--apply");
const REVERT = process.argv.indexOf("--revert");
const ser = (v: unknown): unknown => (v && typeof v === "object" && typeof (v as { toDate?: () => Date }).toDate === "function" ? (v as { toDate: () => Date }).toDate().toISOString() : v);
const day = (v: unknown) => { const s = ser(v); return typeof s === "string" ? s.slice(0, 10) : s == null ? "–" : String(s); };

if (REVERT > 0) {
  const file = process.argv[REVERT + 1];
  const b = JSON.parse(readFileSync(file, "utf8")) as { uid: string; queries: { id: string; before: Record<string, unknown> }[] };
  if (b.uid !== uid) throw new Error(`Refusing: the backup is for ${b.uid}, signed in as ${uid}.`);
  for (const q of b.queries) {
    await updateDoc(doc(db, "users", uid, "queries", q.id), Object.fromEntries(REPAIR_FIELDS.map((f) => [f, q.before[f] ?? deleteField()])));
  }
  console.log(`reverted ${b.queries.length} queries from ${file}`);
  process.exit(0);
}

/* read the account once: every query, its log, and the agents (for the list's names) */
const agents = new Map((await getDocs(collection(db, "users", uid, "agents"))).docs.map((d) => [d.id, String(d.data().name ?? "")]));
const queries = (await getDocs(collection(db, "users", uid, "queries"))).docs;
const plans: { id: string; who: string; stored: Record<string, unknown>; plan: RepairPlan }[] = [];
for (const d of queries) {
  const log = (await getDocs(collection(db, "users", uid, "queries", d.id, "activity"))).docs.map((a) => ({ id: a.id, data: a.data() }));
  const stored = d.data();
  plans.push({ id: d.id, who: agents.get(String(stored.agentId)) || "(no agent)", stored, plan: planQueryRepair(stored, log) });
}
const changed = plans.filter((p) => p.plan.kind === "change");
const none = plans.filter((p) => p.plan.kind === "no-history").length;
console.log(`account ${uid}: ${plans.length} queries · ${changed.length} would change · ${plans.length - changed.length - none} already match · ${none} with no history (left alone)`);
for (const p of changed) {
  if (p.plan.kind !== "change") continue;
  const st = p.plan.changes.find((c) => c.field === "status");
  const head = st ? `${st.from} → ${st.to}` : `${p.stored.status} (unchanged)`;
  const dates = p.plan.changes.filter((c) => c.field !== "status").map((c) => `${c.field} ${day(c.from)} → ${day(c.to)}`).join(" · ");
  console.log(`  ${p.id} · ${p.who} · ${head}${dates ? ` · ${dates}` : ""}`);
}
if (!APPLY) { console.log("dry run: nothing written (add --apply to write)"); process.exit(0); }

const dir = join(homedir(), "ScriptAlly-backups", "query-stage-source");
mkdirSync(dir, { recursive: true });
const file = join(dir, `recompute-${uid}-${Date.now()}.json`);
writeFileSync(file, JSON.stringify({ uid, at: new Date().toISOString(), queries: changed.map((p) => ({ id: p.id, before: Object.fromEntries(REPAIR_FIELDS.map((f) => [f, ser(p.stored[f]) ?? null])) })) }, null, 1));
console.log(`backup: ${file}`);
const refused: string[] = [];
for (const p of changed) {
  if (p.plan.kind !== "change") continue;
  try {
    await updateDoc(doc(db, "users", uid, "queries", p.id), Object.fromEntries(Object.entries(p.plan.patch).map(([k, v]) => [k, v ?? deleteField()])));
  } catch (e) { refused.push(`${p.id} (${(e as { code?: string }).code ?? e})`); }
}
/* read back: every written query must now plan "same" */
let still = 0;
for (const p of changed) {
  if (refused.some((r) => r.startsWith(`${p.id} `))) continue;
  const after = (await getDoc(doc(db, "users", uid, "queries", p.id))).data() ?? {};
  const log = (await getDocs(collection(db, "users", uid, "queries", p.id, "activity"))).docs.map((a) => ({ id: a.id, data: a.data() }));
  if (planQueryRepair(after, log).kind === "change") { still += 1; console.log(`  STILL DIFFERS: ${p.id}`); }
}
console.log(`wrote ${changed.length - refused.length} · refused ${refused.length}${refused.length ? ` (${refused.join(", ")})` : ""} · still differing ${still}`);
process.exit(still ? 1 : 0);
