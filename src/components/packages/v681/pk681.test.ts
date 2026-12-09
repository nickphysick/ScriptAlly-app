/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v68.1 (9 Dec) — THE LOCKS on New package. As pk68.test: every check runs on the real files (green),
 * then on a planted break made in memory from the same text, which it must fail (red), in the same run. The rendered
 * drawer is measured in tests/e2e/pk681.measure.ts (T1–T6). The rules themselves are unit-tested in lib/packagesV681.test.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SRC = resolve(__dirname, "../../..");
const read = (p: string) => readFileSync(resolve(SRC, p), "utf8");
const noComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
/** the body of `const <name> = async (` up to the next `\n  };` */
const fnBody = (s: string, name: string) => {
  const at = s.indexOf(`const ${name} = async (`);
  expect(at, `no ${name}`).toBeGreaterThanOrEqual(0);
  return s.slice(at, s.indexOf("\n  };", at) + 5);
};

const FILES = {
  drawer: "components/packages/v681/Pk681New.tsx",
  shell: "components/packages/v62/Pk62Drawer.tsx",
  actions: "components/packages/v62/usePk62Actions.ts",
  page: "components/SubmissionPackages.tsx",
} as const;
type Key = keyof typeof FILES;
interface Lock { name: string; file: Key; check: (s: string) => void; plant: (s: string) => string }

const LOCKS: Lock[] = [
  {
    name: "C: the three stops — the first that applies is shown by the foot (role=alert), nothing is written, the name stop focuses the name",
    file: "drawer",
    check: (s) => {
      const c = noComments(s);
      const save = c.slice(c.indexOf("const save = async"), c.indexOf("const toggleExtra"));
      expect(save).toContain("const s = stopOf({ name, versionId, letterId, use }, versions.length > 0);");
      expect(save).toContain('if (s === "name") { nameRef.current?.focus(); return; }');
      expect(save).toContain("if (s) return;");
      expect(save.indexOf("if (s) return;")).toBeLessThan(save.indexOf("await onSave("));
      expect(c).toContain("const alert = stop ? STOP_WORDS[stop] : failed ? FAILED : null;");
      expect(c).toContain('role="alert" data-pk681="alert"');
    },
    plant: (s) => s.replace("    if (s) return;\n", ""),
  },
  {
    name: "D: a failed write keeps the drawer filled and says so; success closes it",
    file: "drawer",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain("if (ok) onClose(); else setFailed(true);");
    },
    plant: (s) => s.replace("if (ok) onClose(); else setFailed(true);", "onClose();"),
  },
  {
    name: "D: createWith is ONE db.addPackage of newFields, then only setActivePackage — no second package write, no useForNew",
    file: "actions",
    check: (s) => {
      const b = noComments(fnBody(s, "createWith"));
      expect(b.match(/db\.addPackage\(/g) ?? []).toHaveLength(1);
      expect(b).toContain('const f = newFields(msId, d, model.extras, "box");');
      expect(b).toContain("const res = await db.addPackage(f);");
      for (const no of ["updatePackage", "putPiece", "useForNew(", "toggleExtra", "addExtra", "updateManuscript"]) expect(b, no).not.toContain(no);
      expect(b).toContain("const made = makesActive(d.use, { ...f, id, status: \"Active\" }, active?.id);");
      expect(b).toContain("if (made) await db.setActivePackage(msId, id);");
      expect(b.match(/showToast\(/g) ?? []).toHaveLength(1);
      expect(b).toContain("message: savedToast(f.packageName)");
      expect(b).toContain("undo: async () => { if (made) await db.setActivePackage(msId, prev); await db.deletePackage(id); }");
    },
    plant: (s) => s.replace("if (made) await db.setActivePackage(msId, id);", "if (made) await db.setActivePackage(msId, id);\n    await db.updatePackage(id, { note: \"\" });"),
  },
  {
    name: "D: the in-use rules are the existing ones — switch on is useForNew's guard, off is put's first-finished rule",
    file: "actions",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain("if (!msId || !canMakeActive(p, active?.id) || !isFinished(p)) return false;");
      expect(c).toContain("if (!active && msId && isFinished(after)) await db.setActivePackage(msId, p.id);");
      const lib = noComments(read("lib/packagesV681.ts"));
      expect(lib).toContain("if (!isFinished(p)) return false;");
      expect(lib).toContain("return use ? canMakeActive(p, activeId) : !activeId;");
    },
    plant: (s) => s.replace("if (!active && msId && isFinished(after)) await db.setActivePackage(msId, p.id);", "await db.setActivePackage(msId!, p.id);"),
  },
  {
    name: "A: create, copy, save, remove, put and useForNew are unchanged (create's words and its single write stand)",
    file: "actions",
    check: (s) => {
      const create = fnBody(s, "create");
      expect(create).toContain("extraIds: [], icon: d.icon, ...(d.note.trim() ? { note: d.note.trim(), noteEditedAt: new Date().toISOString() } : {}),");
      expect(create).toContain("showToast({ message: `${name} created. Pick its pieces.`, undo: async () => { await db.deletePackage(id); } });");
      const copy = fnBody(s, "copy");
      expect(copy).toContain("const f = { ...copyFields(p, taken), packageName: copyNameOf(p.packageName, taken) };");
      expect(copy).toContain('showToast({ message: "Copied. Change a piece, then send it.", undo: async () => { await db.deletePackage(id); } });');
      expect(s).toContain("return { useForNew, create, createWith, copy, save, remove, put,");
    },
    plant: (s) => s.replace('"Copied. Change a piece, then send it."', '"Copied."'),
  },
  {
    name: "A: Edit keeps its fields and words — Name, Who is it for?, Icon, Save; New is Pk681New in the same shell",
    file: "shell",
    check: (s) => {
      const c = noComments(s);
      for (const w of ['<h3 id="k62-hdrT">Edit package</h3>', '<small id="k62-hdrS">Rename it, or change its icon or its note.</small>',
        '<span>Name</span>', 'placeholder="e.g. Agents who want a synopsis"', "Give it a name.", "<span>Who is it for?</span>", 'placeholder="A note to yourself"',
        '<span id="k62-icL">Icon</span>', 'role="radiogroup"', "Delete this package", "Retire this package", "You can’t delete this package because agents have received it.",
        'data-pk62="d-ok" onClick={() => void ok()}>Save</button>', "const done = await onSave(p, { name, note, icon: ic });"]) expect(c, w).toContain(w);
      expect(c).toContain('if (view.m === "new") return createPortal(<Pk681New key="new" {...newProps} onClose={onClose} />, document.body);');
      for (const gone of ["Create package", "onCreate", "Name it, then pick its pieces"]) expect(c, gone).not.toContain(gone);
    },
    plant: (s) => s.replace("<span>Who is it for?</span>", "<span>Note</span>"),
  },
  {
    name: "B/D: every opener opens the one New drawer; the page saves through createWith and opens the package on Live",
    file: "page",
    check: (s) => {
      const c = noComments(s);
      expect(c.match(/setDrawer\(\{ m: "new" \}\)/g)?.length ?? 0).toBeGreaterThanOrEqual(5);
      expect(c).toContain("const id = await act.createWith(x);");
      expect(c).toContain('setWithVersion(null); setView("live"); setCurId(id);');
      expect(c).toContain("preVersion: withVersion, onSave: onSaveNew,");
      expect(c).toContain("versions: versionOrder(model.versionRows)");
      for (const gone of ["act.create(", "onCreate"]) expect(c, gone).not.toContain(gone);
    },
    plant: (s) => s.replace("const id = await act.createWith(x);", "const id = await act.create({ name: x.name, note: \"\", icon: \"box\" });"),
  },
  {
    name: "B: pills are buttons with aria-pressed and a tick; the letter pill clears when pressed again; the switch is off on open",
    file: "drawer",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain('aria-pressed={on} data-pk681-pill={k} data-id={id} onClick={onClick}>{on ? TICK : null}');
      expect(c).toContain("const [use, setUse] = useState(false);");
      expect(c).toContain('role="switch" aria-checked={use}');
      expect(c).toMatch(/setLetterId\(\(x\) => \(x === [a-z.]+ \? null : [a-z.]+\)\)/);
      expect(c).toContain("useEffect(() => { nameRef.current?.focus(); }, []);");
    },
    plant: (s) => s.replace("const [use, setUse] = useState(false);", "const [use, setUse] = useState(true);"),
  },
  {
    name: "D: ?new=1&version= preselects the version once the versions have loaded, never over the writer's own pick",
    file: "drawer",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain("if (preApplied.current || !preVersion || !versions.some((v) => v.id === preVersion)) return;");
      expect(c).toContain("setVersionId((x) => x ?? preVersion);");
      expect(c).toContain("}, [preVersion, versions]);");
    },
    plant: (s) => s.replace("}, [preVersion, versions]);", "}, []);"),
  },
];

describe("Submission packages v68.1 — the locks (green on the real files)", () => {
  for (const l of LOCKS) it(l.name, () => l.check(read(FILES[l.file])));
});

describe("Submission packages v68.1 — every lock fails on its planted break (red)", () => {
  for (const l of LOCKS) {
    it(`red: ${l.name}`, () => {
      const real = read(FILES[l.file]);
      const broken = l.plant(real);
      expect(broken, "the planted break changed nothing — the lock's anchor has moved").not.toBe(real);
      expect(() => l.check(broken)).toThrow();
    });
  }
});
