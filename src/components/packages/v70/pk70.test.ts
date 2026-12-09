/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v70 (9 Dec) — source locks on the New package journey (Pk70Journey), its wiring
 * (SubmissionPackages, Pk62Drawer, Pk26Drawer) and Edit in the new frame. Each was proved red on a planted break.
 */
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";

const J = readFileSync("src/components/packages/v70/Pk70Journey.tsx", "utf8");
const D = readFileSync("src/components/packages/v62/Pk62Drawer.tsx", "utf8");
const P = readFileSync("src/components/SubmissionPackages.tsx", "utf8");
const M = readFileSync("src/components/packages/v26/Pk26Drawer.tsx", "utf8");
const block = (src: string, from: string, to: string) => {
  const i = src.indexOf(from);
  expect(i, from).toBeGreaterThan(-1);
  const j = src.indexOf(to, i + from.length);
  expect(j, to).toBeGreaterThan(i);
  return src.slice(i, j);
};

describe("v70 · the frame", () => {
  it("six steps from lib/packagesV70 STEPS; reached steps enabled, the rest disabled; a done step shows the tick", () => {
    expect(J).toContain("{W.STEPS.map(([k, label], i) => {");
    expect(J).toContain("disabled={i > max}");
    expect(J).toContain("const done = i < step && i <= max, cur = i === step;");
    expect(J).toContain('<span>{done ? <Ic k="check" /> : i + 1}</span>{label}');
  });
  it("the navy header: the page's hawk and the two-line title", () => {
    expect(J).toContain('<img src={HAWK_STANDING_FULL} alt="" data-pk70="hawk" />');
    expect(J).toContain("<h2>{W.J_TITLE}<span>{W.J_TITLE_2}</span></h2>");
  });
  it("Escape (only while showing), ✕ and the scrim close it; focus is trapped and returned (useOverlay)", () => {
    expect(J).toContain("useEscapeLayer(!hidden, onClose, ESC_LEVEL.pageModal);");
    expect(J).toContain('useOverlay(rootRef, { scrimClasses: ["pk70-scrim"], onScrimClick: onClose })');
    expect(J).toContain('data-pk70="close" onClick={onClose}');
  });
  it("the footer: Cancel on step one, Back after; Skip for now on Letter while none is picked; Save package last", () => {
    const f = block(J, '<div className="pk70-f">', "</div>\n      </aside>");
    expect(f).toContain('{step ? <button type="button" className="pk70-lnk" data-pk70="back" onClick={back}>{W.BACK}</button>');
    expect(f).toContain('data-pk70="cancel" onClick={onClose}>{W.CANCEL}</button>');
    expect(f).toContain('{key === "let" && !letterId ? <button type="button" className="pk70-lnk" data-pk70="skip"');
    expect(f).toContain('{key === "save" ? <button type="button" className="pk70-go" disabled={busy} data-pk70="save"');
    expect(J).toContain('const quietNext = (key === "let" && !letterId) || (key === "syn" && !synopsisId);');
  });
});

describe("v70 · the three stops", () => {
  it("leaving a step goes through stepStop; saving through saveStop; a stop writes nothing", () => {
    const n = block(J, "const next = () => {", "};");
    expect(n).toContain("const s = W.stepStop(key, { name, versionId });");
    expect(n).toContain("if (s) { setErr(s); return; }");
    const s = block(J, "const save = async () => {", "\n  };");
    expect(s).toContain("const s = W.saveStop({ name, versionId, letterId, use });");
    expect(s.indexOf("if (s) { setErr(s); return; }")).toBeLessThan(s.indexOf("onSave("));
  });
  it("the alert shows the stop's words, or the failure's, in the footer (role=alert)", () => {
    expect(J).toContain('const alert = err === "failed" ? W.FAILED : err ? W.STOP_WORDS[err] : "";');
    expect(J).toContain('<span className="pk70-err" role="alert" data-pk70="alert"');
  });
});

describe("v70 · ruling 2 — extras: each its own row, arriving ticked; the synopsis never among them", () => {
  it("they start ticked (startingExtras) and a row toggles only itself", () => {
    expect(J).toContain("useState<string[]>(() => W.startingExtras(extras))");
    expect(J).toContain('onClick={() => (k === "ext" ? setExtraIds((xs) => W.toggleId(xs, x.id)) : pick(k, x.id))}');
  });
  it("step 5 lists the manuscript's extras and nothing else — no synopsis, no grouping", () => {
    const e = block(J, 'if (key === "ext") body = (', "\n  );");
    expect(e).toContain('extras.map((x) => row("ext", { id: x.id, name: x.name, line: "" }, extraIds.includes(x.id), true))');
    expect(e).not.toMatch(/synops/i);
    expect(e).not.toMatch(/kind|group|You have/);
  });
});

describe("v70 · Add new", () => {
  it("letters, synopses and extras in place (onAdd = usePk62Actions addNamed); versions open the Versions form", () => {
    expect(J).toContain("if (!W.ADDS_IN_PLACE[k]) return <button type=\"button\" className=\"pk70-add\" data-pk70=\"add\" data-k={k} onClick={onNewVersion}>");
    expect(J).toContain("const id = await onAdd(key, v);");
    expect(P).toContain("onAdd: act.addNamed,");
    expect(P).toContain('onNewVersion: () => setMat({ m: "newver", parentId: null }),');
  });
  it("the Versions form hands its new version back, and the journey picks it", () => {
    expect(M).toContain("onMade?.(id);");
    expect(P).toContain('onVersionMade={drawer?.m === "new" ? setMadeVersion : undefined}');
    expect(P).toContain("hidden: !!mat, madeVersion,");
    expect(J).toContain("setVersionId(madeVersion); setFresh((f) => [...f, madeVersion]);");
  });
  it("what was made is marked New", () => {
    expect(J).toContain('{fresh.includes(x.id) ? <i data-pk70="new-tag">{W.NEW_TAG}</i> : null}');
  });
});

describe("v70 · saving and the switch", () => {
  it("the page saves through createPackage and opens the new package on the Live tab", () => {
    const s = block(P, "const onSaveNew = async", "\n  };");
    expect(s).toContain("const id = await act.createPackage(x, written);");
    expect(s).toContain('setView("live"); setCurId(id);');
  });
  it("an unwritten letter: the switch stays off and says so", () => {
    expect(J).toContain("const written = !letterId || (letter?.written ?? false);");
    expect(J).toContain("{written ? W.USE_SWITCH_LINE : W.UNWRITTEN}");
    expect(J).toContain("use: use && written }, written)");
  });
  it("?new=1&version= pre-picks the version", () => {
    expect(J).toContain("setVersionId((x) => x ?? preVersion);");
    expect(P).toContain("preVersion: withVersion,");
  });
});

describe("v70 · every opener opens the journey", () => {
  it("heading, slim bar, list card, day one and How it works all set the New view; ?new=1 and ?tab=builder too", () => {
    const opens = P.match(/setDrawer\(\{ m: "new" \}\)/g) ?? [];
    expect(opens.length).toBe(6);
    for (const at of ["<Pk69Slim onNew={() => setDrawer({ m: \"new\" })} />", "onNew={() => setDrawer({ m: \"new\" })} />", "const newFromHow = () => { leaveHow(); setDrawer({ m: \"new\" }); };",
      'if (t === "builder" || q.get("new") === "1") { setDrawer({ m: "new" }); setWithVersion(q.get("version")); }']) expect(P).toContain(at);
    expect(D).toContain('if (view.m === "new") return <Pk70Journey key="new" {...newProps} onClose={onClose} />;');
  });
  it("v68.1's one-drawer New is gone", () => {
    expect(existsSync("src/components/packages/v681")).toBe(false);
    expect(existsSync("src/lib/packagesV681.ts")).toBe(false);
  });
});

describe("v70 · Edit keeps today's fields and words, in the new frame without steps", () => {
  it("Name, Who is it for?, Icon, delete / can't delete, retire, Cancel, Save", () => {
    const e = block(D, "const Body: React.FC", "export const Pk62Drawer");
    for (const w of ['>Edit package</span>', '>Rename it, or change its icon or its note.</span>', ">Name</label>", ">Who is it for?</label>",
      "<small>Just for you. Agents don’t see this.</small>", ">Icon</span>", "You can’t delete this package because agents have received it.",
      ">Delete this package</button>", ">Retire this package</button>", ">Cancel</button>", ">Save</button>", 'placeholder="e.g. Agents who want a synopsis"',
      'placeholder="A note to yourself"', "Give it a name."]) expect(e, w).toContain(w);
    expect(e).toContain('data-pk70="edit"');
    expect(e).not.toContain("pk70-st");
    expect(e).toContain("const done = await onSave(p, { name, note, icon: ic });");
  });
});
