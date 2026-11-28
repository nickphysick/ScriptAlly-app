/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * A card as a picture (lifted from the phone Birds-eye's recap share unchanged, desktop Birds-eye world v1, so both
 * recaps share one route): the element through html2canvas, then the device's share sheet with the file, or a download
 * where there is none. A share the writer cancels, or no picture, says nothing.
 */
export async function shareCardImage(el: HTMLElement, fileName: string, title: string): Promise<void> {
  try {
    const { default: html2canvas } = await import("html2canvas");
    const canvas = await html2canvas(el, { backgroundColor: null, scale: 2, ignoreElements: (n) => n.getAttribute?.("data-html2canvas-ignore") === "true" });
    const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/png"));
    if (!blob) return;
    const file = new File([blob], fileName, { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
    if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) { await nav.share({ files: [file], title }); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch { /* a share the writer cancelled, or no picture: nothing to say */ }
}
