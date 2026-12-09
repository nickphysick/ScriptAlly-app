/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v62 — the page's writes, in the brief's words (§5.1, §5.9). Each one is the app's own store
 * writer (lib/db); only the snackbars and what Undo restores are this page's.
 *
 * ⚠️ UNDO RESTORES EVERYTHING THE ACTION CHANGED, and nothing navigates between a write and its Undo:
 *    - a delete is undone by re-adding the package with every stored field it had (pieces, extras, icon, colour, note,
 *      where it was copied from), and making it the package for new queries again if it was;
 *    - a save is undone by writing back the name, the note (absent when it had none) and the icon.
 * ⚠️ ONLY A FINISHED PACKAGE GOES OUT (§6.1). A new package is never made the one for new queries; when the piece that
 *    finishes a package lands and the manuscript has no package for new queries, that package becomes it.
 */
import { deleteField } from "firebase/firestore";
import { useScriptAllyDb } from "../../../lib/db";
import { useToast } from "../../toast/ToastProvider";
import { copyFields, canMakeActive } from "../../../lib/packagesV40";
import { copyNameOf, isFinished } from "../../../lib/packagesV62";
import { FAILED, makesActive, newFields, savedToast, type NewDraft } from "../../../lib/packagesV70";
import { extraNamed } from "../../../lib/packagesV26";
import type { PackageIcon, SubmissionPackage } from "../../../types";
import type { Pk26Model, PieceKind } from "../v26/usePk26Model";

type Fields = Omit<SubmissionPackage, "id" | "userId" | "status" | "createdDate">;

/** Every stored field a re-add can carry (the store sets id, user, status and date). */
function refill(p: SubmissionPackage): Fields {
  const { id: _i, userId: _u, status: _s, createdDate: _c, firstSentAt: _f, edition: _e, editions: _es, retiredAt: _r, ...rest } = p;
  return rest as Fields;
}

export function usePk62Actions(model: Pk26Model) {
  const db = useScriptAllyDb();
  const { showToast } = useToast();
  const { activeMs, msPkgs, active } = model;
  const msId = activeMs?.id ?? "";

  /** Make it the package for new queries (the Change picker, "Use for new queries"). */
  const useForNew = async (p: SubmissionPackage): Promise<boolean> => {
    if (!msId || !canMakeActive(p, active?.id) || !isFinished(p)) return false;
    const prev = activeMs?.activePackageId ?? "";
    await db.setActivePackage(msId, p.id);
    showToast({ message: `${p.packageName} now goes out with new queries.`, undo: () => db.setActivePackage(msId, prev) });
    return true;
  };

  /** New package: a name, a note, an icon, and no pieces. Returns its id. */
  const create = async (d: { name: string; note: string; icon: PackageIcon }): Promise<string | null> => {
    if (!msId) return null;
    const name = d.name.trim();
    const res = await db.addPackage({
      manuscriptId: msId, packageName: name, queryLetterVersionId: "", synopsisVersionId: "", samplePagesVersionId: "",
      extraIds: [], icon: d.icon, ...(d.note.trim() ? { note: d.note.trim(), noteEditedAt: new Date().toISOString() } : {}),
    });
    if (!res.success || !res.id) { showToast({ message: res.error ?? "That didn't save. Try again." }); return null; }
    const id = res.id;
    showToast({ message: `${name} created. Pick its pieces.`, undo: async () => { await db.deletePackage(id); } });
    return id;
  };

  /**
   * v70 · THE NEW PACKAGE JOURNEY's save: everything in one write (lib/packagesV70 `newFields` — the name, letter,
   * version, synopsis and extras; note absent, icon today's default). Then the existing in-use rules (`makesActive`:
   * switch on → useForNew's guard; off → put's first-finished rule; never with an unwritten letter) through the same
   * writer. One toast, "{name} saved.", whose Undo puts back whatever was in use and deletes the package. Returns its
   * id, or null when the write failed (the journey then stays filled and says so — no toast here).
   * ⚠️ useForNew is NOT called: its own toast would sit over "{name} saved." and split one act across two undos.
   */
  const createPackage = async (d: NewDraft, written: boolean): Promise<string | null> => {
    if (!msId) return null;
    const f = newFields(msId, d, model.extras, "box");
    const res = await db.addPackage(f);
    if (!res.success || !res.id) return null;
    const id = res.id;
    const prev = activeMs?.activePackageId ?? "";
    const made = makesActive(d.use, { ...f, id, status: "Active" }, active?.id, written);
    if (made) await db.setActivePackage(msId, id);
    showToast({
      message: savedToast(f.packageName),
      undo: async () => { if (made) await db.setActivePackage(msId, prev); await db.deletePackage(id); },
    });
    return id;
  };

  /**
   * v70 · "Add new" in the journey, with only a name, through each kind's existing create path (lib/packagesV70
   * ADDS_IN_PLACE): a query letter or a synopsis is an empty draft (usePk26Model.addMaterial); an extra is a
   * `{ id, name }` on the manuscript (extraNamed — an extra of that name already there is reused, not doubled).
   * Versions are not made here: their link opens the existing Versions form. Returns the new id, or null.
   */
  const addNamed = async (kind: "let" | "syn" | "ext", name: string): Promise<string | null> => {
    const n = name.trim();
    if (!msId || !n) return null;
    if (kind !== "ext") return model.addMaterial(kind, { name: n, summary: "", text: "" });
    const { extra, created } = extraNamed(n, model.extras);
    if (!created) return extra.id;
    try { await db.updateManuscriptQuiet(msId, { extras: [...model.extras, extra] }); } catch { showToast({ message: FAILED }); return null; }
    return extra.id;
  };

  /** Make a copy: "{name} copy", the same pieces, nothing sent, and where it came from. Returns its id. */
  const copy = async (p: SubmissionPackage): Promise<string | null> => {
    const taken = msPkgs.map((x) => x.packageName);
    const f = { ...copyFields(p, taken), packageName: copyNameOf(p.packageName, taken) };
    const res = await db.addPackage(f);
    if (!res.success || !res.id) { showToast({ message: res.error ?? "That didn't save. Try again." }); return null; }
    const id = res.id;
    showToast({ message: "Copied. Change a piece, then send it.", undo: async () => { await db.deletePackage(id); } });
    return id;
  };

  /** Edit: the name, the note ("Who is it for?") and the icon. Never the pieces. */
  const save = async (p: SubmissionPackage, d: { name: string; note: string; icon: PackageIcon }): Promise<boolean> => {
    const note = d.note.trim();
    const was = { packageName: p.packageName, note: p.note, noteEditedAt: p.noteEditedAt, icon: p.icon };
    const err = await db.updatePackage(p.id, {
      packageName: d.name.trim(), icon: d.icon,
      ...(note !== (p.note ?? "") ? (note ? { note, noteEditedAt: new Date().toISOString() } : { note: deleteField() as unknown as string, noteEditedAt: deleteField() as unknown as string }) : {}),
    });
    if (err) { showToast({ message: err }); return false; }
    showToast({
      message: "Saved.",
      undo: async () => {
        await db.updatePackage(p.id, {
          packageName: was.packageName,
          ...(was.icon ? { icon: was.icon } : {}),
          ...(was.note ? { note: was.note, noteEditedAt: was.noteEditedAt ?? new Date().toISOString() } : { note: deleteField() as unknown as string, noteEditedAt: deleteField() as unknown as string }),
        });
      },
    });
    return true;
  };

  /** Delete: only a package that has never been sent (the drawer offers it on no other). */
  const remove = async (p: SubmissionPackage, sent: boolean): Promise<boolean> => {
    if (sent || p.firstSentAt) return false;
    const wasActive = active?.id === p.id;
    if (wasActive) await db.setActivePackage(msId, "");
    const ok = await db.deletePackage(p.id);
    if (!ok) { showToast({ message: `${p.packageName} couldn't be deleted.` }); return false; }
    showToast({
      message: `${p.packageName} deleted.`,
      undo: async () => {
        const r = await db.addPackage(refill(p));
        if (r.id && wasActive) await db.setActivePackage(msId, r.id);
      },
    });
    return true;
  };

  /** Choose a piece. When it finishes the package and nothing goes out with new queries yet, this one does. */
  const put = async (p: SubmissionPackage, kind: PieceKind, id: string) => {
    await model.putPiece(p, kind, id);
    const after = { ...p, [kind === "let" ? "queryLetterVersionId" : kind === "ver" ? "bookVersionId" : "synopsisVersionId"]: id };
    if (!active && msId && isFinished(after)) await db.setActivePackage(msId, p.id);
  };

  return { useForNew, create, createPackage, addNamed, copy, save, remove, put, retire: model.retire, take: model.removePiece, toggleExtra: model.toggleExtra, addExtra: model.addExtra };
}
