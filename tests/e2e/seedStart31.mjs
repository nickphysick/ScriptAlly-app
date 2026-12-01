/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3.1 — a query as it stands (its document and the ids of its log and feed rows), and back to that:
 * rows written since are deleted and the document is put back whole. Emulator only.
 *
 *   node tests/e2e/seedStart31.mjs take '"<queryId>"'
 *   node tests/e2e/seedStart31.mjs back '{"id":…,"doc":…,"log":[…],"feed":[…]}'   # what `take` printed
 */
import { targetEnv, TARGET_PROJECT } from "./fsTarget.mjs";
import { readFileSync, existsSync } from "node:fs";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, getDoc, getDocs, collection, query, where, setDoc, deleteDoc } from "firebase/firestore";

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
if (TARGET_PROJECT !== "demo-scriptally") throw new Error("emulator only");
import { Timestamp } from "firebase/firestore";
const enc = (v) => v instanceof Timestamp ? { __ts: [v.seconds, v.nanoseconds] } : Array.isArray(v) ? v.map(enc) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) : v;
const dec = (v) => Array.isArray(v) ? v.map(dec) : v && typeof v === "object" ? (v.__ts ? new Timestamp(...v.__ts) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dec(x)]))) : v;
const id = cmd === "take" ? data : data.id;
const q = doc(db, "users", uid, "queries", id);
const rows = async () => ({ log: (await getDocs(collection(q, "activity"))).docs, feed: (await getDocs(query(collection(db, "users", uid, "activities"), where("queryId", "==", id)))).docs });
const r = await rows();
let out = {};
if (cmd === "take") out = { id, doc: enc((await getDoc(q)).data()), log: r.log.map((d) => d.id), feed: r.feed.map((d) => d.id) };
else if (cmd === "back") {
  for (const k of ["log", "feed"]) for (const d of r[k]) if (!data[k].includes(d.id)) await deleteDoc(d.ref);
  await setDoc(q, dec(data.doc));
} else throw new Error("usage: take | back");
console.log(JSON.stringify(out));
process.exit(0);
