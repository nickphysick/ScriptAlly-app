/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ⚠️ THE PHONE'S OFFER, FROZEN. Query card v169 makes an Offer navy with the pen nib, and changes nothing below 768px
 *    (Nick's brief: no phone style, route or card). These are the colours and the mark the phone had, kept in the one
 *    file that reads the viewport, so taking the phone with it later is this file's deletion (and its two readers':
 *    lib/stageColours and components/StatusDot). No desktop surface may read a value from here.
 */
export const PHONE_OFFER = { band: "#c5e0d8", bandRequested: "#c5e0d8", tint: "#eef6f3", edge: "#a9cdc2", mark: "#7fb3a5", rim: "#7fb3a5", rimHi: "#e2f0ec" } as const;
export const PHONE_OFFER_ACCENT = { accent: "#a9cdc2", ink: "#2f5a4e", rest: "#54786e" } as const;
/** status marks v3's star seal (design-refs/status-marks-v3.html): solid, and its outline with a star for a step not reached */
export const PHONE_SEAL = {
  solid: "M12.00 2.40A2.78 2.78 0 0 1 16.80 3.69A2.78 2.78 0 0 1 20.31 7.20A2.78 2.78 0 0 1 21.60 12.00A2.78 2.78 0 0 1 20.31 16.80A2.78 2.78 0 0 1 16.80 20.31A2.78 2.78 0 0 1 12.00 21.60A2.78 2.78 0 0 1 7.20 20.31A2.78 2.78 0 0 1 3.69 16.80A2.78 2.78 0 0 1 2.40 12.00A2.78 2.78 0 0 1 3.69 7.20A2.78 2.78 0 0 1 7.20 3.69A2.78 2.78 0 0 1 12.00 2.40ZM12.00 6.70L13.41 10.36L17.33 10.57L14.28 13.04L15.29 16.83L12.00 14.70L8.71 16.83L9.72 13.04L6.67 10.57L10.59 10.36Z",
  outline: "M12.00 3.20A2.55 2.55 0 0 1 16.40 4.38A2.55 2.55 0 0 1 19.62 7.60A2.55 2.55 0 0 1 20.80 12.00A2.55 2.55 0 0 1 19.62 16.40A2.55 2.55 0 0 1 16.40 19.62A2.55 2.55 0 0 1 12.00 20.80A2.55 2.55 0 0 1 7.60 19.62A2.55 2.55 0 0 1 4.38 16.40A2.55 2.55 0 0 1 3.20 12.00A2.55 2.55 0 0 1 4.38 7.60A2.55 2.55 0 0 1 7.60 4.38A2.55 2.55 0 0 1 12.00 3.20Z",
  star: "M12.00 7.80L13.12 10.66L16.18 10.84L13.81 12.79L14.59 15.76L12.00 14.10L9.41 15.76L10.19 12.79L7.82 10.84L10.88 10.66Z",
} as const;
/** below 768px (components/shell/mobileChrome `MOBILE_MEDIA_QUERY`); false where there is no window */
export const phoneView = (): boolean =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(max-width: 767.98px)").matches;
