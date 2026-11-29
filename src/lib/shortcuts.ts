/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * THE KEYBOARD SHORTCUTS — one registry (manuscript switcher v2, Part B). Every binding reads its
 * key from here and the shortcuts sheet lists what is here, so the sheet and the bindings cannot
 * disagree.
 *
 * ⚠️ IT LISTS ONLY SHORTCUTS THAT EXIST — a binding that reaches the page, verified. Two bindings in
 * the Query Centre's internals are deliberately absent: `/` (its target, `browseSearchRef`, is
 * attached to nothing, so the handler always returns) and ⌘↵ (create mode's form is not shown to
 * be reachable on today's page). Escape closing a surface and Enter/arrows inside a menu are UI
 * conventions, not shortcuts, and are not listed either.
 *
 * ⚠️ `bound` NAMES THE FILE THAT READS THE ENTRY, and a unit lock checks that file actually does —
 * so an entry with no binding fails, which is the sheet's promise.
 */

export type ShortcutScope = "Everywhere" | "Search" | "To-do list" | "A task's choices" | "Corkboard" | "Comparable titles" | "Contact list" | "Discover" | "Query Centre" | "Responses" | "The agent card";
export const SCOPE_ORDER: readonly ShortcutScope[] = ["Everywhere", "Search", "To-do list", "A task's choices", "Corkboard", "Comparable titles", "Contact list", "Discover", "Query Centre", "Responses", "The agent card"];

/** One way to press it. `mod` is ⌘ on a Mac and Ctrl elsewhere; letters match either case. */
export interface KeyChord { key: string; mod?: boolean }

export interface Shortcut {
  /** The ways to press it — any one matches. */
  chords: readonly KeyChord[];
  /** What it does, as the sheet says it. */
  label: string;
  scope: ShortcutScope;
  /** The source file whose binding reads this entry (checked by a unit lock). */
  bound: string;
  /** Whether it stands down while focus is in an editable field (the binding's own rule, stated). */
  inFields: "stands down" | "works";
}

const k = (key: string, mod = false): KeyChord => ({ key, mod });

export const SHORTCUTS = {
  search:           { chords: [k("k", true)], label: "Search", scope: "Everywhere", bound: "src/components/shell/usePalette.tsx", inFields: "works" },
  /* search v1: inside ⌘K search, with focus in its field (the field is where the keys are read) */
  searchSecond:     { chords: [k("Enter", true)], label: "Run the selected result's second action", scope: "Search", bound: "src/components/shell/SearchDesk.tsx", inFields: "works" },
  searchScope:      { chords: [k("Tab")], label: "Narrow to the next kind of result (Shift Tab goes back)", scope: "Search", bound: "src/components/shell/SearchDesk.tsx", inFields: "works" },
  sidebar:          { chords: [k("\\", true), k("[")], label: "Open or close the sidebar", scope: "Everywhere", bound: "src/components/shell/useSidebarState.ts", inFields: "stands down" },
  switchManuscript: { chords: [k("m")], label: "Switch manuscript", scope: "Everywhere", bound: "src/components/shell/BarSwitcher.tsx", inFields: "stands down" },
  shortcuts:        { chords: [k("?")], label: "Show keyboard shortcuts", scope: "Everywhere", bound: "src/components/shell/ShortcutsSheet.tsx", inFields: "stands down" },
  undo:             { chords: [k("z", true)], label: "Undo, while its note is showing", scope: "Everywhere", bound: "src/components/queryActions/UndoBar.tsx", inFields: "stands down" },
  todoSearch:       { chords: [k("/")], label: "Find a task", scope: "To-do list", bound: "src/lib/taskShortcuts.ts", inFields: "stands down" },
  todoDown:         { chords: [k("j"), k("ArrowDown")], label: "Next task", scope: "To-do list", bound: "src/lib/taskShortcuts.ts", inFields: "stands down" },
  todoUp:           { chords: [k("k"), k("ArrowUp")], label: "Previous task", scope: "To-do list", bound: "src/lib/taskShortcuts.ts", inFields: "stands down" },
  todoOpen:         { chords: [k("Enter")], label: "Open the task", scope: "To-do list", bound: "src/lib/taskShortcuts.ts", inFields: "stands down" },
  todoSnooze:       { chords: [k("s")], label: "Snooze the task", scope: "To-do list", bound: "src/lib/taskShortcuts.ts", inFields: "stands down" },
  todoDismiss:      { chords: [k("d")], label: "Dismiss the task", scope: "To-do list", bound: "src/lib/taskShortcuts.ts", inFields: "stands down" },
  todoClose:        { chords: [k("Escape")], label: "Close the open task", scope: "To-do list", bound: "src/lib/taskShortcuts.ts", inFields: "stands down" },
  /* To-do list v51 (desktop): add a task. j/k, /, s and d are the entries above, read by the same page. */
  todoAdd:          { chords: [k("n")], label: "Add a task", scope: "To-do list", bound: "src/components/todo/ws/TodoWorkspace.tsx", inFields: "stands down" },
  taskChoice:       { chords: [k("1"), k("9")], label: "Choose an option by its number (1 to 9)", scope: "A task's choices", bound: "src/components/todo/TaskPane.tsx", inFields: "stands down" },
  compAdd:          { chords: [k("n")], label: "Add a comparable title", scope: "Comparable titles", bound: "src/components/manuscripts/ComparableTitlesPage.tsx", inFields: "stands down" },
  /* comps v25: the list's own keys — not in a field, and not while the drawer or the picker is open */
  compsFind:        { chords: [k("/")], label: "Find a comp", scope: "Comparable titles", bound: "src/components/manuscripts/ComparableTitlesPage.tsx", inFields: "stands down" },
  /* the Contact list's keys (v13 §8) — not in a field, and not while a card, the drawer or a popover is
     open */
  contactsHk:       { chords: [k("h")], label: "Open Housekeeping", scope: "Contact list", bound: "src/components/agents/AgentList.tsx", inFields: "stands down" },
  contactsFind:     { chords: [k("/")], label: "Find an agent", scope: "Contact list", bound: "src/components/agents/AgentList.tsx", inFields: "stands down" },
  corkboardNew:     { chords: [k("n")], label: "New note", scope: "Corkboard", bound: "src/components/todo/TodoNoteboardPage.tsx", inFields: "stands down" },
  /* Corkboard v15 (desktop): focus Find a note; Escape in the field clears it */
  corkboardFind:    { chords: [k("/")], label: "Find a note", scope: "Corkboard", bound: "src/components/todo/TodoNoteboardPage.tsx", inFields: "stands down" },
  contactsDown:     { chords: [k("j"), k("ArrowDown")], label: "Next agent", scope: "Contact list", bound: "src/components/agents/AgentList.tsx", inFields: "stands down" },
  contactsUp:       { chords: [k("k"), k("ArrowUp")], label: "Previous agent", scope: "Contact list", bound: "src/components/agents/AgentList.tsx", inFields: "stands down" },
  contactsOpen:     { chords: [k("Enter")], label: "Open the agent's card", scope: "Contact list", bound: "src/components/agents/AgentList.tsx", inFields: "stands down" },
  contactsAct:      { chords: [k("l")], label: "Start the agent's next action", scope: "Contact list", bound: "src/components/agents/AgentList.tsx", inFields: "stands down" },
  contactsLetGo:    { chords: [k("Escape")], label: "Let go of the agent", scope: "Contact list", bound: "src/components/agents/AgentList.tsx", inFields: "stands down" },
  /* v16 §E, v138.6 §C — the pin: owned by the shared pin hook (usePinList), not by the page; Escape leaves it last */
  contactsFull:     { chords: [k("f")], label: "Full screen", scope: "Contact list", bound: "src/components/shell/useFullScreenList.ts", inFields: "stands down" },
  /* Discover v1 — the Scout's picks: they act on the lead card, and stand down in a field, over a modal and while any
     escape-stack layer is open (the Tune drawer, the passed list, the query drawer) */
  discoverAdd:      { chords: [k("a")], label: "Add the lead pick to your contact list", scope: "Discover", bound: "src/components/agents/discover1/DvPicks.tsx", inFields: "stands down" },
  discoverPass:     { chords: [k("n")], label: "Not for me", scope: "Discover", bound: "src/components/agents/discover1/DvPicks.tsx", inFields: "stands down" },
  discoverSkip:     { chords: [k("s")], label: "Skip for now", scope: "Discover", bound: "src/components/agents/discover1/DvPicks.tsx", inFields: "stands down" },
  discoverNext:     { chords: [k("j")], label: "Next pick", scope: "Discover", bound: "src/components/agents/discover1/DvPicks.tsx", inFields: "stands down" },
  discoverPrev:     { chords: [k("k")], label: "Previous pick", scope: "Discover", bound: "src/components/agents/discover1/DvPicks.tsx", inFields: "stands down" },
  /* the Query Centre list's keys (v132 §4) — not in a field, and not while a card, a drawer or a popover is open */
  /* v138.6 §A — the pin: owned by the shared pin hook (usePinList), not by the page */
  qcPin:            { chords: [k("f")], label: "Full screen", scope: "Query Centre", bound: "src/components/shell/useFullScreenList.ts", inFields: "stands down" },
  qcFind:           { chords: [k("/")], label: "Find a query", scope: "Query Centre", bound: "src/components/queries/centre/useQcListKeys.ts", inFields: "stands down" },
  qcDown:           { chords: [k("j"), k("ArrowDown")], label: "Next query", scope: "Query Centre", bound: "src/components/queries/centre/useQcListKeys.ts", inFields: "stands down" },
  qcUp:             { chords: [k("k"), k("ArrowUp")], label: "Previous query", scope: "Query Centre", bound: "src/components/queries/centre/useQcListKeys.ts", inFields: "stands down" },
  qcOpen:           { chords: [k("Enter")], label: "Open the query", scope: "Query Centre", bound: "src/components/queries/centre/useQcListKeys.ts", inFields: "stands down" },
  qcAct:            { chords: [k("l")], label: "Start the query's next action", scope: "Query Centre", bound: "src/components/queries/centre/useQcListKeys.ts", inFields: "stands down" },
  qcLetGo:          { chords: [k("Escape")], label: "Clear the search, then let go of the query", scope: "Query Centre", bound: "src/components/queries/centre/useQcListKeys.ts", inFields: "works" },
  /* desktop Birds-eye world v1.2: the smooth zoom's keys, while Birds-eye shows (not in a field) */
  qcZoomIn:         { chords: [k("+"), k("=")], label: "Zoom Birds-eye in", scope: "Query Centre", bound: "src/components/queries/centre/DeskBirds.tsx", inFields: "stands down" },
  qcZoomOut:        { chords: [k("-")], label: "Zoom Birds-eye out", scope: "Query Centre", bound: "src/components/queries/centre/DeskBirds.tsx", inFields: "stands down" },
  qcZoomFit:        { chords: [k("0")], label: "See all of Birds-eye", scope: "Query Centre", bound: "src/components/queries/centre/DeskBirds.tsx", inFields: "stands down" },
  /* Responses v2 — the list of nos */
  respFind:         { chords: [k("/")], label: "Find in your Rejection collection", scope: "Responses", bound: "src/components/responses/RspCollection.tsx", inFields: "stands down" },
  respDown:         { chords: [k("j"), k("ArrowDown")], label: "Next answer, with one open", scope: "Responses", bound: "src/components/responses/RspPanel.tsx", inFields: "stands down" },
  respUp:           { chords: [k("k"), k("ArrowUp")], label: "Previous answer, with one open", scope: "Responses", bound: "src/components/responses/RspPanel.tsx", inFields: "stands down" },
  /* the quick view's keys (Agent card v1 §2–3) — they act only on the card that is open, and only
     when no field has focus; the card's own handler stops them reaching a page beneath it */
  cardEdit:         { chords: [k("e")], label: "Edit the agent", scope: "The agent card", bound: "src/components/agents/card/AgentQuickView.tsx", inFields: "stands down" },
  cardPrev:         { chords: [k("ArrowLeft")], label: "Previous agent in the list", scope: "The agent card", bound: "src/components/agents/card/AgentQuickView.tsx", inFields: "stands down" },
  cardNext:         { chords: [k("ArrowRight")], label: "Next agent in the list", scope: "The agent card", bound: "src/components/agents/card/AgentQuickView.tsx", inFields: "stands down" },
} as const satisfies Record<string, Shortcut>;

export type ShortcutId = keyof typeof SHORTCUTS;

/** The minimal event a matcher needs — a DOM KeyboardEvent or a test's plain object. */
export interface KeyLike { key: string; metaKey?: boolean; ctrlKey?: boolean; altKey?: boolean; shiftKey?: boolean }

/**
 * Does this event press one of the shortcut's chords? A `mod` chord needs ⌘ or Ctrl; a plain chord
 * refuses ⌘, Ctrl and Alt. Letters compare case-insensitively. `?` is matched by the character it
 * types, whatever the layout puts it under (it is ⇧/ on a UK or US keyboard).
 *
 * ⚠️ THE RANGE CHORD: `taskChoice` lists 1 and 9 as its ends, and matches any digit between them.
 */
export function matchesShortcut(sc: Shortcut, e: KeyLike): boolean {
  const mod = e.metaKey || e.ctrlKey;
  if (sc === SHORTCUTS.taskChoice) return !mod && !e.altKey && /^[1-9]$/.test(e.key);
  return sc.chords.some((c) => {
    if (c.mod ? !mod : (mod || e.altKey)) return false;
    return c.key.length === 1 ? e.key.toLowerCase() === c.key.toLowerCase() : e.key === c.key;
  });
}

/** Focus is in something that owns typed characters. */
export function isEditableTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el || typeof el.closest !== "function") return false;
  return !!el.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])");
}

/** A modal is open: anything that declares `aria-modal`, or an open `<dialog>`, and is laid out. */
export function modalOpen(): boolean {
  if (typeof document === "undefined") return false;
  return [...document.querySelectorAll<HTMLElement>('[aria-modal="true"], dialog[open]')].some((e) => e.getBoundingClientRect().width > 0);
}

/** The guard the plain-key global shortcuts share: never in a field, never over a modal. */
export function shortcutBlocked(e: { target: EventTarget | null }): boolean {
  return isEditableTarget(e.target) || modalOpen();
}

/** The keycaps for one chord, by platform: ["⌘", "K"] on a Mac, ["Ctrl", "K"] elsewhere. */
export function keycaps(c: KeyChord, mac: boolean): string[] {
  const NAMES: Record<string, string> = { ArrowDown: "↓", ArrowUp: "↑", ArrowLeft: "←", ArrowRight: "→", Enter: "↵", Escape: "Esc", "\\": "\\" };
  const key = NAMES[c.key] ?? (c.key.length === 1 ? c.key.toUpperCase() : c.key);
  return c.mod ? [mac ? "⌘" : "Ctrl", key] : [key];
}

export const isMac = (): boolean =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");

/** The single-key label a control's tooltip names ("M", "?"). */
export const shortcutLabel = (id: ShortcutId): string => keycaps(SHORTCUTS[id].chords[0], isMac()).join("");

/** The registry grouped by scope, in the sheet's order. */
export function shortcutGroups(): { scope: ShortcutScope; items: { id: ShortcutId; sc: Shortcut }[] }[] {
  const ids = Object.keys(SHORTCUTS) as ShortcutId[];
  return SCOPE_ORDER.map((scope) => ({
    scope,
    items: ids.filter((id) => SHORTCUTS[id].scope === scope).map((id) => ({ id, sc: SHORTCUTS[id] as Shortcut })),
  })).filter((g) => g.items.length > 0);
}
