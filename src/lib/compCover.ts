/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46 §5 — a comp's cover: shrunk in the browser to a 240px-wide JPEG (quality 0.82), and only that
 * thumbnail is uploaded, to the app's existing Cloud Storage under a path private to the signed-in writer
 * (`users/{uid}/compCovers/{file}.jpg`; storage.rules: the owner alone reads, creates and deletes; a JPEG of at most
 * 100 KB; no update). The original never leaves the browser and is never kept.
 *
 * ⚠️ NOTHING IS FETCHED FROM AN OUTSIDE SERVICE. A cover is the writer's own picture or none.
 * ⚠️ A FILE NAME IS NEVER REUSED (random), so replacing a cover writes a new object and the old one is deleted on its
 *    own: a save's Undo can put the old URL back for as long as its toast offers it (the page defers the delete).
 */
/* ⚠️ FIREBASE IS LOADED WHEN A COVER IS UPLOADED OR DELETED, NOT WHEN THIS MODULE IS: the comp form imports this file,
   and the form's unit tests (and any page that renders it without Firebase) must not start an app to read a constant. */
const storageOf = async () => {
  const [{ getStorage, ref, uploadBytes, getDownloadURL, deleteObject }, { app }] = await Promise.all([import("firebase/storage"), import("./firebase")]);
  return { storage: getStorage(app), ref, uploadBytes, getDownloadURL, deleteObject };
};

export const COVER_WIDTH = 240;
export const COVER_QUALITY = 0.82;
export const COVER_MAX_BYTES = 100 * 1024;
export const COVER_LINE = "A photo or a saved image is fine. We shrink it to a thumbnail, and only you see it.";
export const COVER_TOO_BIG = "That picture is still too big once shrunk. Try a simpler one.";
export const COVER_NOT_IMAGE = "That file isn’t a picture we can read. Try a JPEG or PNG.";
export const COVER_FAILED = "The cover didn’t upload. Nothing was saved.";

/** The storage path for a new cover under the writer's own folder. */
export const coverPath = (uid: string, name: string): string => `users/${uid}/compCovers/${name}.jpg`;
const randomName = (): string => {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return `cv_${Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("")}`;
};

/** The thumbnail's height for a picture `w` × `h` at 240 wide. */
export const coverHeight = (w: number, h: number): number => Math.max(1, Math.round((h * COVER_WIDTH) / Math.max(1, w)));

/** Shrink an image file to the 240px-wide JPEG thumbnail. Rejects a file the browser cannot draw. */
export async function shrinkCover(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error(COVER_NOT_IMAGE));
      im.src = url;
    });
    const w = COVER_WIDTH, h = coverHeight(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error(COVER_NOT_IMAGE);
    /* a transparent PNG would turn black as a JPEG: lay it on white first */
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", COVER_QUALITY));
    if (!blob) throw new Error(COVER_NOT_IMAGE);
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Upload a thumbnail; resolves with its download URL. Refuses 100 KB or more: storage.rules allows UNDER 100 KB only. */
export async function uploadCover(uid: string, thumb: Blob): Promise<string> {
  if (thumb.size >= COVER_MAX_BYTES) throw new Error(COVER_TOO_BIG);
  const s = await storageOf();
  const r = s.ref(s.storage, coverPath(uid, randomName()));
  await s.uploadBytes(r, thumb, { contentType: "image/jpeg" });
  return s.getDownloadURL(r);
}

/**
 * Delete a stored cover by its download URL. ⚠️ A FAILURE IS LOGGED WITH THE URL, never swallowed: the comp no longer
 * points at it, so a failed delete leaves an orphan, and an orphan you can find is better than one you cannot.
 */
export async function deleteCover(url: string): Promise<void> {
  try {
    const s = await storageOf();
    await s.deleteObject(s.ref(s.storage, url));
  } catch (e) {
    console.error(`[comp covers] the old cover could not be deleted and is orphaned: ${url}`, e);
  }
}
