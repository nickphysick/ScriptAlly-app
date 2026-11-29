/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do start v2 · Phase 3 — the query's history as STORED, for the corner card's Undo lock: the query document, every
 * activity on it and every task flag on it, each sorted by id. The lock reads it before Log it and after Undo, and the
 * two must be equal. Emulator or dev only (fsTarget's `targetEnv`).
 *   node tests/e2e/todoStartHistory.mjs <queryId>                     # read: prints the history as one JSON line
 *   node tests/e2e/todoStartHistory.mjs <queryId> restore <file.json>  # put back the history a read printed
 * `restore` is the lock's own clean-up where the card leaves by itself (no Undo to press): every activity and flag that
 * was not there is deleted, every one that was is written back whole, and the query's fields are put back one by one
 * (a field that was not there is removed). Timestamps go back as Timestamps.
 */
import { targetEnv, TARGET_PROJECT } from "./fsTarget.mjs";
import { readFileSync, existsSync } from "node:fs";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, getDoc, getDocs, collection, query, where, writeBatch, deleteField, Timestamp } from "firebase/firestore";

const env = (f) => Object.fromEntries(readFileSync(f, "utf8").split("\n").map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"))
  .map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")]; }));
const dev = targetEnv();
const local = existsSync(".env.local") ? env(".env.local") : {};
if (dev.VITE_FIREBASE_PROJECT_ID !== TARGET_PROJECT) throw new Error("dev or emulator only");
const PASSWORD = process.env.SA_E2E_PASSWORD ?? local.SA_E2E_PASSWORD;
if (!PASSWORD) throw new Error("No SA_E2E_PASSWORD in .env.local");

const app = initializeApp({ apiKey: dev.VITE_FIREBASE_API_KEY, authDomain: dev.VITE_FIREBASE_AUTH_DOMAIN, projectId: dev.VITE_FIREBASE_PROJECT_ID, appId: dev.VITE_FIREBASE_APP_ID });
const db = getFirestore(app);
const { user } = await signInWithEmailAndPassword(getAuth(app), process.env.SA_E2E_EMAIL ?? "harness@scriptally.test", PASSWORD);
const uid = user.uid;
const qid = process.argv[2];
if (!qid) throw new Error("usage: todoStartHistory.mjs <queryId>");

/* each document as { _doc: its id, data: what is stored } — the stored data may carry its own `id` field, kept whole */
const sorted = (snap) => snap.docs.map((d) => ({ _doc: d.id, data: d.data() })).sort((a, b) => (a._doc < b._doc ? -1 : a._doc > b._doc ? 1 : 0));
/* keys in a fixed order, so two reads of the same data print the same text */
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
const read = async () => ({
  query: (await getDoc(doc(db, "users", uid, "queries", qid))).data() ?? null,
  activities: sorted(await getDocs(query(collection(db, "users", uid, "activities"), where("queryId", "==", qid)))),
  flags: sorted(await getDocs(query(collection(db, "users", uid, "taskFlags"), where("queryId", "==", qid)))),
});
/* a value read back from JSON: a printed Timestamp ({seconds, nanoseconds}) becomes a Timestamp again */
const revive = (v) => (Array.isArray(v) ? v.map(revive) : v && typeof v === "object"
  ? (Object.keys(v).length === 2 && "seconds" in v && "nanoseconds" in v ? new Timestamp(v.seconds, v.nanoseconds) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, revive(x)])))
  : v);
if (process.argv[3] === "restore") {
  const before = JSON.parse(readFileSync(process.argv[4], "utf8"));
  const now = await read();
  const b = writeBatch(db);
  for (const [coll, list, was] of [["activities", now.activities, before.activities], ["taskFlags", now.flags, before.flags]]) {
    const keep = new Set(was.map((x) => x._doc));
    for (const x of list) if (!keep.has(x._doc)) b.delete(doc(db, "users", uid, coll, x._doc));
    for (const x of was) b.set(doc(db, "users", uid, coll, x._doc), revive(x.data));
  }
  if (before.query && now.query) {
    const patch = {};
    for (const k of Object.keys(now.query)) if (!(k in before.query)) patch[k] = deleteField();
    for (const [k, v] of Object.entries(before.query)) if (JSON.stringify(canon(now.query[k])) !== JSON.stringify(v)) patch[k] = revive(v);
    if (Object.keys(patch).length) b.update(doc(db, "users", uid, "queries", qid), patch);
  }
  await b.commit();
}
console.log(JSON.stringify(canon(await read())));
process.exit(0);
