/**
 * Card replies v1 — a pass that says how: its step carries what a reply with feedback pointed to (`passPoints`, a list),
 * beside its kind (`feedbackType`) and the next book (`openToMore`), which the nested allowlist already named.
 *
 * ⚠️ RED FIRST: `SA_RULES_FILE=<the rules before this change> npm run test:rules` — the "allowed" cases fail there
 * (`passPoints` is outside `hasOnly`). Recorded in reports/card-replies-v1/REPORT.md.
 */
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { readFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { doc, setDoc, Timestamp } from "firebase/firestore";
import { afterAll, afterEach, beforeAll, describe, it } from "vitest";

const __dirname = dirname(fileURLToPath(import.meta.url));
const RULES_PATH = process.env.SA_RULES_FILE ? resolve(process.env.SA_RULES_FILE) : resolve(__dirname, "../../firestore.rules");
const U = "crv1-writer";
let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-scriptally-crv1",
    firestore: { rules: readFileSync(RULES_PATH, "utf8"), host: "127.0.0.1", port: 8080 },
  });
});
afterAll(async () => { await env.cleanup(); });
afterEach(async () => { await env.clearFirestore(); });

const me = () => env.authenticatedContext(U).firestore();
/* the pass step as lib/qc152Write `planRecord` writes it for Record a response (lib/recordResponse `planResponse`'s
   activity base, the reply note, and the step's own fields) */
const passStep = (extra: Record<string, unknown>) => ({
  type: "Rejected", resultingStatus: "Rejected", createdAt: Timestamp.fromMillis(Date.UTC(2026, 11, 16, 12)),
  note: "Query rejected — detailed feedback recorded", queryId: "q-1", agentName: "Daniel O’Rourke", manuscriptTitle: "Murphy’s Day Out",
  eventKey: "pass", feedbackType: "detailed", replyNote: "I admired the premise but the voice did not quite land for me.",
  ...extra,
});
const at = "users/" + U + "/queries/q-1/activity/act-pass1";

describe("a pass that says how", () => {
  it("a reply with feedback: what it pointed to, and the next book", async () => {
    await assertSucceeds(setDoc(doc(me(), at), passStep({ passPoints: ["The voice", "Pacing"], openToMore: true })));
  });
  it("a form reply: an empty list", async () => {
    await assertSucceeds(setDoc(doc(me(), at), passStep({ feedbackType: "form", passPoints: [] })));
  });
  it("every point on the list at once", async () => {
    await assertSucceeds(setDoc(doc(me(), at), passStep({ passPoints: ["Not right for their list", "The opening", "The voice", "Pacing", "The premise", "Too close to a client’s book", "The market"] })));
  });
  it("an older pass, with none, is unchanged", async () => {
    await assertSucceeds(setDoc(doc(me(), at), passStep({})));
  });
  it("not a list: denied", async () => {
    await assertFails(setDoc(doc(me(), at), passStep({ passPoints: "The voice" })));
  });
  it("a list longer than twelve: denied", async () => {
    await assertFails(setDoc(doc(me(), at), passStep({ passPoints: Array.from({ length: 13 }, (_, i) => `p${i}`) })));
  });
  it("an unlisted key beside it is still denied", async () => {
    await assertFails(setDoc(doc(me(), at), passStep({ passPoints: [], passMood: "kind" })));
  });
});
