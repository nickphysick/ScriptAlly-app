/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do housekeeping v1 — the locks' fixture beside seedTd54's: reads agents' asks and sites and which agents' queries are
 * all closed, and puts a query's materials or status back. Emulator or dev only (fsTarget's `targetEnv`).
 *
 *   node tests/e2e/seedHouse.mjs agents '["<agentId>"]' | sites '["<agentId>"]' | closed null | reopen '"<agentId>"'
 *   node tests/e2e/seedHouse.mjs rules '[]'          # mutedTaskRules; prints what it held (the harness has asks tasks off)
 *   node tests/e2e/seedHouse.mjs setq '{"<queryId>":[…]|null}' | status '{"<queryId>":"Rejected"}'
 */
import { targetEnv, TARGET_PROJECT } from "./fsTarget.mjs";
import { readFileSync, existsSync } from "node:fs";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, doc, getDoc, getDocs, updateDoc, deleteField } from "firebase/firestore";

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
const [cmd, arg] = process.argv.slice(2);
const data = JSON.parse(arg ?? "null");
const out = {};
const at = (k, id) => doc(db, "users", uid, k, id);
const CLOSED = ["No Response", "Rejected", "Withdrawn"];
if (cmd === "agents") { for (const id of data) out[id] = (await getDoc(at("agents", id))).data()?.materialsWanted ?? null; }
else if (cmd === "sites") { for (const id of data) out[id] = (await getDoc(at("agents", id))).data()?.website ?? ""; }
else if (cmd === "closed") {
  for (const d of (await getDocs(collection(db, "users", uid, "agents"))).docs) { const m = d.data().materialsWanted; out[d.id] = { open: 0, closed: 0, asks: Array.isArray(m) ? m.length > 0 : !!m }; }
  for (const d of (await getDocs(collection(db, "users", uid, "queries"))).docs) { const q = d.data(); if (out[q.agentId]) out[q.agentId][CLOSED.includes(q.status) ? "closed" : "open"]++; }
} else if (cmd === "reopen") {
  const hit = (await getDocs(collection(db, "users", uid, "queries"))).docs.find((d) => d.data().agentId === data);
  if (!hit) throw new Error("no query to reopen");
  out.q = hit.id; out.was = hit.data().status;
  await updateDoc(at("queries", hit.id), { status: "Queried" });
} else if (cmd === "status") { for (const [id, st] of Object.entries(data)) await updateDoc(at("queries", id), { status: st }); }
else if (cmd === "rules") { const ref = doc(db, "users", uid); out.before = (await getDoc(ref)).data()?.mutedTaskRules ?? []; await updateDoc(ref, { mutedTaskRules: data }); }
else if (cmd === "site") { for (const [id, w] of Object.entries(data)) { const r = at("agents", id); out[id] = (await getDoc(r)).data()?.website ?? ""; await updateDoc(r, { website: w }); } }
else if (cmd === "setq") { for (const [id, m] of Object.entries(data)) await updateDoc(at("queries", id), { materialsWanted: m ?? deleteField() }); }
else throw new Error("usage: agents | sites | closed | reopen | status | rules | setq");
console.log(JSON.stringify(out));
process.exit(0);
