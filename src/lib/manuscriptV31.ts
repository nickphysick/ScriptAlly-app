/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript v31 (12 Dec; design-refs/materials-four-tabs-v5, the Manuscript tab) — the page's words. Nothing here writes.
 */
export const MS_HEADER = {
  title: "Manuscript",
  edit: "Edit details",
  newVersion: "+ New version",
} as const;

/** the plain header's line: "{title}, by {author}" — the title alone when the account has no name */
export const msHeaderLine = (title: string, author: string | null): string => (author ? `${title}, by ${author}` : title);
