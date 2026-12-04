/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * workspaceShell — the pure state grammar of the DOUBLE-DECKER shell (shell-rebuild pack, Phase 2;
 * ref design-refs/shell-workspace-doubledecker.html).
 *
 * ⚠️ ONE FILL ON SCREEN AT A TIME (Baked 5). This is the rule the whole file exists to hold, and
 * it is the one most likely to be "simplified" into "the active row gets the fill":
 *
 *   · accordion OPEN  → the active CHILD carries the parchment pill; the parent goes QUIET
 *                       (bold ink, no fill) — it is context, not a destination.
 *   · accordion SHUT  → the fill AND the attention count ROLL UP to the parent, because the
 *                       child that owns them is not on screen to carry them.
 *
 * A parent and its child both filled reads as two selections; a shut section with no count hides
 * the attention that made it worth opening. Both are locked.
 *
 * ⚠️ ACTIVE STATE IS OWNED BY THE ROUTE, never by click. The shell derives what is lit from the
 * pathname and search, so a link, a back button and a click all agree. `openId` is the ONLY piece
 * of local state, because "which section is expanded" genuinely is not in the URL.
 */
import { isAccountPath } from "./accountRoutes";
import { routeBase } from "./helpPath";

/** A child row — always a real destination. A child with no route is a dead link, so there is no
 *  optional path here: absence is expressed by omitting the child. */
export interface ShellChild {
  id: string;
  /** The page's FULL name — the folder tab (active and siblings), the bar, breadcrumbs and every reader but the
   *  sidebar's own row. */
  label: string;
  /** The sidebar row's SHORT label, where it differs (Nick's ruling, 25 Oct: "Queries", "Packages"). The sidebar
   *  ALONE reads it — `sidebarLabel()` — so the page keeps its full name everywhere else. */
  navLabel?: string;
  /** SHELL NAV v3 (13 Nov): the page's short name in the folder tab strip ONLY ("Letters", "Packages", "Comps",
   *  "Manuscript"). Absent = `label`. The palette, the document title, breadcrumbs and aria-labels keep `label`. */
  tabLabel?: string;
  /** Where it goes, search included (e.g. "/queries?status=attention"). */
  path: string;
  count?: number;
  /** Burgundy dot — attention, not volume. */
  urgent?: boolean;
  /** The row's OWN icon key. Every destination carries one now — the flat nav has no parent row
   *  to inherit from, and a row without an icon in a list of rows with them reads as broken. */
  icon?: string;
  /** A Pro page, named by its entitlement (Manuscripts v27 Part E gave Versions a "PRO" tag shown to everyone;
   *  sidebar rail v1 makes every Pro tag DORMANT): the rail and the full sidebar draw the tag only when the
   *  user is NOT entitled (lib/entitlements). With today's founding access nobody sees one. */
  pro?: ProEntitlement;
  /** The rail panel's plain group label drawn ABOVE this row (materials overview v1: "Your book", "What you send").
   *  Typography only: not clickable, no state. The tab strip ignores it. */
  group?: string;
  /** A plain tally in the rail panel (how many there are), not attention: drawn as a figure, never as the To-do
   *  badge. Injected by the shell; undefined draws nothing. */
  tally?: number;
}

/** The entitlements a nav mark can name (lib/entitlements). Shell nav v3: every mark is a PAGE's; "materials" is
 *  carried by Query letters, Submission packages and Comparable titles. */
export type ProEntitlement = "discover" | "packages" | "versions" | "materials";

export interface ShellSection {
  id: string;
  label: string;
  /** Childless sections navigate directly; parents fall back to this when nothing else is lit. */
  path?: string;
  children?: ShellChild[];
  /** The child a parent opens onto. Required when `children` is present. */
  def?: string;
  count?: number;
  urgent?: boolean;
  /** The sidebar draws no heading over this group (Dashboard's, 25 Oct). The label stays: the rail row and every
   *  section lookup still read it. */
  noHeading?: boolean;
  /** The section's own icon key in WORKSPACE_ICONS (sidebar rail v1: the rail draws one row per section). */
  icon?: string;
}

/** The text the SIDEBAR prints for a row — its short `navLabel` where it has one, else its full `label`. */
export const sidebarLabel = (ch: Pick<ShellChild, "label" | "navLabel">): string => ch.navLabel ?? ch.label;

/** The to-do pill's figure — "99+" above 99 (ink shell v1): the full sidebar's rows and the rail's page panels. */
export function inkCount(n: number): string {
  return n > 99 ? "99+" : String(n);
}

/** What the route says is lit. `child` is absent for childless sections. */
export interface ShellHit {
  section: string;
  child?: string;
}

/**
 * ⚠️ LONGEST PATH WINS, and the ordering is why. `/agents` is a prefix of `/agents/discover`, so a
 * first-match scan lights the contact list while you are on Discover. Matching is exact on
 * pathname+search first, then exact on pathname, then longest-prefix — never "startsWith, first
 * hit", which is the bug this comment exists to prevent.
 */
export function shellHitFor(
  sections: ShellSection[],
  pathname: string,
  search = "",
): ShellHit | null {
  const full = `${pathname}${search && !search.startsWith("?") ? `?${search}` : search}`;

  // 1. A child whose whole path (including its filter) matches what the browser is showing.
  for (const sec of sections) {
    for (const ch of sec.children ?? []) {
      if (ch.path === full) return { section: sec.id, child: ch.id };
    }
  }
  // 2. A childless section's own exact path.
  for (const sec of sections) {
    if (!sec.children && sec.path === pathname) return { section: sec.id };
  }
  // 3. A child on this pathname, ignoring the filter — the default child of an unfiltered visit.
  for (const sec of sections) {
    const bare = (sec.children ?? []).filter((c) => c.path.split("?")[0] === pathname);
    if (bare.length) {
      const def = bare.find((c) => c.id === sec.def) ?? bare[0];
      return { section: sec.id, child: def.id };
    }
  }
  // 4. Longest matching prefix, so a sub-route lights its own section rather than a shorter one.
  let best: ShellHit | null = null;
  let bestLen = -1;
  for (const sec of sections) {
    const own = sec.path && pathname.startsWith(sec.path) ? sec.path.length : -1;
    if (own > bestLen) { bestLen = own; best = { section: sec.id }; }
    for (const ch of sec.children ?? []) {
      const base = ch.path.split("?")[0];
      if (pathname.startsWith(base) && base.length > bestLen) {
        bestLen = base.length;
        best = { section: sec.id, child: ch.id };
      }
    }
  }
  return best;
}

/** The panel label's treatment. `quiet` is bold ink with NO fill — context, not a destination. */
export type LabelFill = "none" | "pill" | "quiet";

export interface ShellCount {
  n: number;
  urgent: boolean;
}

export interface RowState {
  /** The rail icon cell's rounded square. Lit for the active SECTION in every state. */
  railOn: boolean;
  fill: LabelFill;
  /** Own count, or a child's rolled up while shut. Null when there is nothing to say. */
  count: ShellCount | null;
  open: boolean;
  /** Composed `Section · Child` — the collapsed tooltip (Baked 7). */
  tip: string;
}

/**
 * The whole of Baked 5, in one function.
 *
 * ⚠️ `collapsed` FORCES EVERY SECTION SHUT (Baked 7). The accordion cannot be open in a 52px rail
 * — there is nowhere for a child to render — so the roll-up is what a collapsed parent shows, and
 * the flyout is where its children go. Passing the real `openId` here while collapsed would light
 * a parent quiet with no children beneath it: a row that has given its fill away to nothing.
 */
export function sectionRowState(
  sec: ShellSection,
  hit: ShellHit | null,
  openId: string | null,
  collapsed: boolean,
): RowState {
  const secActive = hit?.section === sec.id;
  const hasKids = !!sec.children?.length;
  const open = !collapsed && hasKids && openId === sec.id;

  const fill: LabelFill = !secActive ? "none" : open ? "quiet" : "pill";

  let count: ShellCount | null = typeof sec.count === "number"
    ? { n: sec.count, urgent: !!sec.urgent }
    : null;
  // THE ROLL-UP: a shut parent speaks for the child that is not on screen to speak for itself.
  if (!count && hasKids && !open) {
    const kid = sec.children!.find((c) => typeof c.count === "number");
    if (kid) count = { n: kid.count!, urgent: !!kid.urgent };
  }

  const child = secActive && hit?.child
    ? sec.children?.find((c) => c.id === hit.child)
    : undefined;

  return {
    railOn: secActive,
    fill,
    count,
    open,
    tip: sec.label + (child ? ` · ${child.label}` : ""),
  };
}

/**
 * The bar's crumb (Baked 13) — `Section · Child`.
 *
 * ⚠️ THE MANUSCRIPT IS DELIBERATELY ABSENT. The shell's selector carries which book you are in,
 * on every page and in every state; repeating it in the crumb gives that fact two homes, and two
 * homes eventually disagree.
 */
export function shellCrumb(
  sections: ShellSection[],
  hit: ShellHit | null,
): { section: string; child?: string } | null {
  if (!hit) return null;
  const sec = sections.find((s) => s.id === hit.section);
  if (!sec) return null;
  const child = hit.child ? sec.children?.find((c) => c.id === hit.child) : undefined;
  /* ⚠️ A ONE-ITEM GROUP CONTRIBUTES NO SEGMENT (final ref: the group segment appears only when
     `items.length > 1`). "Workspace / Dashboard" states a grouping that exists for the nav's
     benefit, not the reader's — the group tells you nothing the page does not, and a crumb whose
     first half never varies is a crumb with one real step in it. */
  if (child && (sec.children?.length ?? 0) < 2) return { section: child.label };
  return { section: sec.label, child: child?.label };
}

/**
 * What a click on a parent row does.
 *
 * ⚠️ A PARENT IS A DESTINATION AS WELL AS A TOGGLE. Clicking `Queries` opens the accordion AND
 * lands on its default child — an accordion that only expands leaves you looking at a menu when
 * you asked for a page. Re-clicking the section you are already in collapses it, because at that
 * point the toggle is the only thing left to want.
 *
 * ⚠️⚠️ AMENDMENT 1 (E2) — ANY CLICK IN THE SIDEBAR EXPANDS IT, and there is NO click path that
 * opens a flyout. This SUPERSEDES the original Baked 7, where a collapsed parent's click opened
 * one. The two grammars are genuinely different products:
 *
 *   · Slack/Jira: click navigates and the sidebar STAYS collapsed — collapse is a setting.
 *   · Notion/Linear: click commits and the sidebar RESTORES — collapse is a temporary focus mode.
 *
 * This is the second. Hovering peeks (the flyout, pointer-only); clicking commits, and committed
 * navigation restores your wayfinding. It is the whole reason the flyout needs no foot action:
 * "Expand sidebar" was redundant the moment every click did it.
 */
export interface SectionClick {
  /** The section to expand, or null to shut the accordion. */
  open: string | null;
  /** Where to navigate. Null when the click only toggles, or you are already there. */
  go: string | null;
  /** Collapsed clicks always expand the shell (Amendment 1, E2). */
  expand: boolean;
  /** Polish §4 — clicking the ACTIVE section's rail icon collapses the panel. */
  collapse?: boolean;
}

export function sectionClick(
  sec: ShellSection,
  hit: ShellHit | null,
  openId: string | null,
  collapsed: boolean,
): SectionClick {
  const hasKids = !!sec.children?.length;

  if (collapsed) {
    // Childless: expand AND navigate. Sectioned: expand, open the accordion, and land on the
    // default child — unless the child you are already on belongs to this section, in which case
    // moving you would be the surprise.
    if (!hasKids) return { open: null, go: sec.path ?? null, expand: true };
    const keeps = hit?.section === sec.id && !!hit?.child
      && sec.children!.some((c) => c.id === hit.child);
    const def = sec.children!.find((c) => c.id === sec.def) ?? sec.children![0];
    return { open: sec.id, go: keeps ? null : def.path, expand: true };
  }

  if (!hasKids) return { open: null, go: sec.path ?? null, expand: false };

  const alreadyHere = hit?.section === sec.id;
  if (alreadyHere && openId === sec.id) return { open: null, go: null, expand: false };

  const def = sec.children!.find((c) => c.id === sec.def) ?? sec.children![0];
  // Already in the section but shut: reopen without moving off the child you are actually on.
  const go = alreadyHere && hit?.child ? null : def.path;
  return { open: sec.id, go, expand: false };
}






/** The section that should be open when the route decides for you (arriving, or navigating in). */
export function openForHit(hit: ShellHit | null): string | null {
  return hit?.child ? hit.section : null;
}

/* ⚠️ RETIRED WITH THE RAIL (app-shell-v2): `railClick`, `railBadge`, `peeksOnHover`,
   `collapseKeyAllowed`, `readCollapsed`, `writeCollapsed`, `PEEK_INTENT_MS`, `PEEK_GRACE_MS` and
   `SHELL_COLLAPSED_KEY`. They modelled a sidebar that could shut, and the rail was the only UI
   that state ever had — remove the rail and collapsing left you with no navigation at all. The
   ACCORDION is a different thing and survives: `sectionClick` and `sectionRowState` still drive
   which section is open. Recoverable at 02356ba.
   ⚠️ `sectionClick`'s `expand`/`collapse` limbs now name nothing; its callers pass `false` and
   read only `open`/`go`. Left in place rather than reshaped so the pure function keeps its own
   table-driven tests — but it is dead weight, and a later pass may narrow it. */

/**
 * The bar's page name (page header v2 §1): the page's sidebar label, with its sidebar section
 * heading above it as an eyebrow — or the name alone where the sidebar draws no heading (the first
 * group, the Dashboard's) or the page is in no section.
 *
 * ⚠️ THE EYEBROW IS THE HEADING THE SIDEBAR DRAWS — WITH ONE STATED DIFFERENCE SINCE THE SIDEBAR
 * METRICS PASS. The sidebar now heads Dashboard with WORKSPACE (the first rule separates the capture
 * button from the nav), and the bar still names the Dashboard alone: the bar's contents were out of
 * that pass's scope, and "Workspace / Dashboard" names a group of one. Flagged for Nick in the run
 * report rather than changed here. A table keyed by route would be a second description of the
 * nav, free to disagree with it.
 *
 * ⚠️ THE SETTINGS PAGES HAVE NO NAV SECTION ANY MORE (the ACCOUNT section went back to the foot's
 * gear), so they are named by `isAccountPath` — the same predicate the route table reads — with the
 * words the bar showed while the section existed: `Account / Settings`.
 *
 * Routes outside the nav name themselves from the table below — the words their own headers use.
 */
/* Shell nav v3: /your-notes left the nav (it has no section now), so its tab names it from here */
export const OFF_NAV_NAMES: Record<string, string> = { "/import": "Import", "/plans": "Plans", "/help": "Help centre", "/your-notes": "Your notes" };

export function barPageName(
  sections: ShellSection[],
  hit: ShellHit | null,
  pathname: string,
): { section: string | null; name: string } | null {
  if (hit) {
    const gi = sections.findIndex((s) => s.id === hit.section);
    const sec = gi >= 0 ? sections[gi] : undefined;
    const child = hit.child ? sec?.children?.find((c) => c.id === hit.child) : undefined;
    const name = child?.label ?? sec?.label;
    if (!sec || !name) return null;
    return { section: gi > 0 ? sec.label : null, name };
  }
  /* non-workspace v1.1 (4a): a plain name, like the Plans tab — no small-capitals "Account" label in settings mode */
  if (isAccountPath(pathname)) return { section: null, name: "Settings" };
  const n = OFF_NAV_NAMES[routeBase(pathname.replace(/\/+$/, "") || "/")];
  return n ? { section: null, name: n } : null;
}
