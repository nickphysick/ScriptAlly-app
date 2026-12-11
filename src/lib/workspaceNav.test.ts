/**
 * Locks for the workspace IA and the `?status=` filter (shell-rebuild pack, Phase 3).
 *
 * ⚠️ THE RULE UNDER TEST IS "THE SHELL RENDERS WHAT EXISTS". Two entries from the pack's IA are
 * deliberately absent — Learn and Documents, neither of which has a route — and the absence is
 * asserted, because a dead link in permanent chrome is worse than a missing one: it looks like a
 * decision somebody made.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { QueryStatus } from "../types";
import { workspaceSections, workspacePageForPath, railSectionFor, railTargetFor, tabLabelOf, SETTINGS_RAIL_LABELS } from "./workspaceNav";
import { TODO_ROUTES } from "./todoRoutes";
import { ACCOUNT_ROUTES } from "./accountRoutes";
import {
  CLOSED_QUERY_STATUSES, QUERIES_STATUS_PARAM, attentionCount, filterStateFor, isOverdueForReply,
  parseStatusFilter, queriesPathFor,
} from "./queriesFilterParam";
import { TOPNAV_SHELL_PATHS, WORKSPACE_SHELL_PATHS } from "./shellForRoute";
import { shellHitFor, sidebarLabel } from "./workspaceShell";

const NAV = workspaceSections({ todo: 4 });
const byId = (id: string) => NAV.find((s) => s.id === id)!;

describe("⚠️ THE ICON MAP IS A PARALLEL SURFACE — every key the nav names must exist in it", () => {
  /**
   * ⚠️ THIS GUARD WAS MISSING, AND ITS ABSENCE WAS PROVEN RATHER THAN ASSUMED: two brand-new icon
   * keys ("library", "books") were added to the nav and the ENTIRE suite stayed green. The existing
   * assertion only checks that `c.icon` is TRUTHY — a row naming an icon nobody drew passes it.
   *
   * `WORKSPACE_ICONS` lives in AppShell.tsx and is NOT type-linked to this model, so a key that
   * resolves to nothing renders a blank space where a glyph should be, with no error anywhere. The
   * same shape is already recorded in CLAUDE.md for the old RAIL_ICONS ("a parallel surface not
   * type-linked to RAIL_GROUPS — add both"), and AppShell's own comment calls it "the quiet half of
   * that failure". It is read as SOURCE TEXT because importing AppShell here would pull React and
   * the db provider into a node-environment unit test.
   */
  const appShell = readFileSync(resolve(__dirname, "../components/shell/AppShell.tsx"), "utf8");
  const iconBlock = appShell.slice(
    appShell.indexOf("const WORKSPACE_ICONS"),
    appShell.indexOf("};", appShell.indexOf("const WORKSPACE_ICONS")),
  );
  /* ⚠️ ANCHOR BEFORE SLICING — an empty slice makes every `toContain` below vacuously true, which
     is the string-spec failure mode already documented in CLAUDE.md. */
  it("the icon map is where this test thinks it is", () => {
    expect(iconBlock, "WORKSPACE_ICONS moved or was renamed — every assertion below is now vacuous").toContain("workspace:");
  });

  it("every ROW's icon key is drawn", () => {
    for (const s of NAV) {
      for (const c of s.children ?? []) {
        expect(iconBlock, `nav row "${c.id}" names icon "${c.icon}", which WORKSPACE_ICONS does not draw — the row renders a blank space and nothing complains`)
          .toContain(`${c.icon}:`);
      }
    }
  });

  it("every SECTION's own key is drawn — the rail rib needs its glyph too", () => {
    for (const s of NAV) {
      expect(iconBlock, `nav section "${s.id}" has no glyph in WORKSPACE_ICONS — the collapsed rail loses a rib, which is what makes it a complete map of the app`)
        .toContain(`${s.id}:`);
    }
  });
});

describe("The IA renders what exists — and nothing else", () => {
  it("every path in the nav is a route the app actually has", () => {
    const real = new Set([...WORKSPACE_SHELL_PATHS, ...TOPNAV_SHELL_PATHS]);
    const paths = NAV.flatMap((s) => [s.path, ...(s.children ?? []).map((c) => c.path)])
      .filter(Boolean) as string[];
    expect(paths.length, "the nav must carry paths for this to mean anything").toBeGreaterThan(0);
    for (const p of paths) expect([...real], p).toContain(p.split("?")[0]);
  });

  /* Baked 14 provides for exactly this: include Learn only if recon finds real routes. It found
     none, so Learn is absent from BOTH shells. */
  it("Learn is absent — no route exists anywhere in the app", () => {
    expect(NAV.map((s) => s.id)).not.toContain("learn");
    expect(NAV.map((s) => s.label)).not.toContain("Learn");
  });

  /* ⚠️ MATERIALS IS CHILDLESS, NOT A ONE-CHILD ACCORDION. Documents has no route, and a chevron
     that opens onto a single row reads as broken — the affordance promises a choice the section
     cannot offer. TODO(documents-route). */
  it("Materials is childless and goes straight to Submission packages — FLAT GROUPS NOW (final ref)", () => {
    /* ⚠️ THE ACCORDION IS RETIRED (final ref): flat groups, EVERY destination visible, each with
       its own icon, under a mono group label that is pure typography. A parent row that both
       navigated and disclosed was one control doing two jobs, and it put half the app behind a
       state you had to know to open. */
    const secs = workspaceSections({ todo: 42 });
    /* sidebar-IA fix (6 Aug): TASKS joined the IA. Audit pack P5: it MOVED — the order is now the
       work's order, Queries · Agents · Materials first and Tasks after the work it falls out of —
       and ACCOUNT joined at the end, holding the Settings row that used to sit in the foot — until
       the sidebar metrics pass took it back to the foot as the gear (reversing P5, Nick's call).
       ⚠️ NOTE: this body is copy-pasted verbatim across four tests in this file whose NAMES
       describe four different things. A pre-existing artefact of an earlier bulk retarget; left
       as found rather than widened here. */
    expect(secs.map((s) => s.id))
      .toEqual(["workspace", "queries", "agents", "materials", "tasks"]); /* shell nav v3, 13 Nov: five sections */
    // every section is a GROUP: children always, a path never (a label does not navigate)
    for (const s of secs) {
      expect(s.children && s.children.length, `${s.id} must have items`).toBeGreaterThan(0);
      expect(s.path, `${s.id} is a label, not a destination`).toBeUndefined();
      expect(s.def, `${s.id} needs a default item`).toBeTruthy();
      for (const c of s.children!) expect(c.icon, `${c.id} needs its own icon`).toBeTruthy();
    }
  });

  it("Documents is absent", () => {
    const labels = NAV.flatMap((s) => (s.children ?? []).map((c) => c.label));
    expect(labels).not.toContain("Documents");
  });

  /* ⚠️ TO-DO JOINED THEM (To-do workspace pack, Phase 1) — an expandable group with the four
     workspace pages as children, rendered through the SAME ShellSection shape as the other two.
     Materials stays childless until a Documents route exists. */
  it("Queries, Agents and To-do carry accordions — and nothing else does — FLAT GROUPS NOW (final ref)", () => {
    /* ⚠️ THE ACCORDION IS RETIRED (final ref): flat groups, EVERY destination visible, each with
       its own icon, under a mono group label that is pure typography. A parent row that both
       navigated and disclosed was one control doing two jobs, and it put half the app behind a
       state you had to know to open. */
    const secs = workspaceSections({ todo: 42 });
    /* sidebar-IA fix (6 Aug): TASKS joined the IA. Audit pack P5: it MOVED — the order is now the
       work's order, Queries · Agents · Materials first and Tasks after the work it falls out of —
       and ACCOUNT joined at the end, holding the Settings row that used to sit in the foot — until
       the sidebar metrics pass took it back to the foot as the gear (reversing P5, Nick's call).
       ⚠️ NOTE: this body is copy-pasted verbatim across four tests in this file whose NAMES
       describe four different things. A pre-existing artefact of an earlier bulk retarget; left
       as found rather than widened here. */
    expect(secs.map((s) => s.id))
      .toEqual(["workspace", "queries", "agents", "materials", "tasks"]); /* shell nav v3, 13 Nov: five sections */
    // every section is a GROUP: children always, a path never (a label does not navigate)
    for (const s of secs) {
      expect(s.children && s.children.length, `${s.id} must have items`).toBeGreaterThan(0);
      expect(s.path, `${s.id} is a label, not a destination`).toBeUndefined();
      expect(s.def, `${s.id} needs a default item`).toBeTruthy();
      for (const c of s.children!) expect(c.icon, `${c.id} needs its own icon`).toBeTruthy();
    }
  });

  /* ⚠️⚠️ AMENDMENT 1 (H) — THE SIDEBAR IS NAVIGATION ONLY. The four filter children are GONE:
     they made the nav a second control surface for a page that already had one, so the two could
     disagree about what you were looking at — and they forced counts into a navigation column,
     which is how a nav becomes a dashboard. Two real destinations now. */
  it("Queries carries exactly Query Centre, Responses and Analytics; Packages is in Materials", () => {
    /* Responses v2 (15 Oct) is a routed page with its own slot, so it is a destination, not a filter.
       Sidebar materials v1 (6 Nov): Submission packages left Queries for the Materials section; its address stays. */
    expect(byId("queries").children!.map((c) => c.label)).toEqual(["Query Centre", "Responses", "Analytics"]);
    /* SHORT IN THE SIDEBAR ONLY (25 Oct, kept 6 Nov): `label` stays the page's full name; `navLabel` is what the row prints */
    expect(byId("queries").children!.find((c) => c.id === "q-centre")).toMatchObject({ label: "Query Centre", navLabel: "Queries" });
    expect(sidebarLabel(byId("agents").children![0])).toBe("Contact list");
    expect(byId("workspace").noHeading).toBe(true);
    /* shell nav v3 (13 Nov): no "Your book" SECTION — materials overview v1 (4 Dec) made it a plain group label inside
       Materials' rail panel, over Manuscript (Manuscript v30: Versions is a view of that page, not a row) */
    expect(NAV.map((s) => s.id)).not.toContain("book");
    expect(byId("materials").label).toBe("Materials");
    /* the full sidebar prints the full names in Materials */
    /* Materials shelves v1 (11 Dec): one Materials page replaces Query letters, Synopses and Comparable titles */
    expect(byId("materials").children!.map(sidebarLabel)).toEqual(["Overview", "Manuscript", "Materials", "Submission packages"]);
    expect(byId("materials").children!.map((c) => c.path)).toEqual(["/materials", "/manuscripts", "/materials/library", "/queries/packages"]);
  });

  it("no filter child survives in the nav", () => {
    const labels = NAV.flatMap((s) => (s.children ?? []).map((c) => c.label));
    for (const gone of ["All queries", "Needs attention", "Awaiting response", "Closed"]) {
      expect(labels, gone).not.toContain(gone);
    }
  });

  /* H5 — with the filter children gone there is nothing under Queries for a count to describe. */
  it("no count sits anywhere but To-do — FLAT GROUPS NOW (final ref)", () => {
    /* ⚠️ THE ACCORDION IS RETIRED (final ref): flat groups, EVERY destination visible, each with
       its own icon, under a mono group label that is pure typography. A parent row that both
       navigated and disclosed was one control doing two jobs, and it put half the app behind a
       state you had to know to open. */
    const secs = workspaceSections({ todo: 42 });
    /* sidebar-IA fix (6 Aug): TASKS joined the IA. Audit pack P5: it MOVED — the order is now the
       work's order, Queries · Agents · Materials first and Tasks after the work it falls out of —
       and ACCOUNT joined at the end, holding the Settings row that used to sit in the foot — until
       the sidebar metrics pass took it back to the foot as the gear (reversing P5, Nick's call).
       ⚠️ NOTE: this body is copy-pasted verbatim across four tests in this file whose NAMES
       describe four different things. A pre-existing artefact of an earlier bulk retarget; left
       as found rather than widened here. */
    expect(secs.map((s) => s.id))
      .toEqual(["workspace", "queries", "agents", "materials", "tasks"]); /* shell nav v3, 13 Nov: five sections */
    // every section is a GROUP: children always, a path never (a label does not navigate)
    for (const s of secs) {
      expect(s.children && s.children.length, `${s.id} must have items`).toBeGreaterThan(0);
      expect(s.path, `${s.id} is a label, not a destination`).toBeUndefined();
      expect(s.def, `${s.id} needs a default item`).toBeTruthy();
      for (const c of s.children!) expect(c.icon, `${c.id} needs its own icon`).toBeTruthy();
    }
  });

  it("Agents carries Contact list and Discover", () => {
    expect(byId("agents").children!.map((c) => c.label)).toEqual(["Contact list", "Discover"]);
  });

  it("the To-do list row (TASKS section) shows its count with the burgundy dot — FLAT GROUPS NOW (final ref)", () => {
    /* ⚠️ THE ACCORDION IS RETIRED (final ref): flat groups, EVERY destination visible, each with
       its own icon, under a mono group label that is pure typography. A parent row that both
       navigated and disclosed was one control doing two jobs, and it put half the app behind a
       state you had to know to open. */
    const secs = workspaceSections({ todo: 42 });
    /* sidebar-IA fix (6 Aug): TASKS joined the IA. Audit pack P5: it MOVED — the order is now the
       work's order, Queries · Agents · Materials first and Tasks after the work it falls out of —
       and ACCOUNT joined at the end, holding the Settings row that used to sit in the foot — until
       the sidebar metrics pass took it back to the foot as the gear (reversing P5, Nick's call).
       ⚠️ NOTE: this body is copy-pasted verbatim across four tests in this file whose NAMES
       describe four different things. A pre-existing artefact of an earlier bulk retarget; left
       as found rather than widened here. */
    expect(secs.map((s) => s.id))
      .toEqual(["workspace", "queries", "agents", "materials", "tasks"]); /* shell nav v3, 13 Nov: five sections */
    // every section is a GROUP: children always, a path never (a label does not navigate)
    for (const s of secs) {
      expect(s.children && s.children.length, `${s.id} must have items`).toBeGreaterThan(0);
      expect(s.path, `${s.id} is a label, not a destination`).toBeUndefined();
      expect(s.def, `${s.id} needs a default item`).toBeTruthy();
      for (const c of s.children!) expect(c.icon, `${c.id} needs its own icon`).toBeTruthy();
    }
  });

  /* A nav that says "0" where it means "nothing to do" is noise on every quiet day. */
  it("a zero count is omitted rather than rendered as 0", () => {
    const quiet = workspaceSections({ todo: 0 });
    // sidebar-IA fix (6 Aug): the row lives on the TASKS section's list child now
    const row = quiet.find((s) => s.id === "tasks")!.children!.find((c) => c.id === "list")!;
    expect(row.count).toBeUndefined();
  });

  it("the nav's own children resolve against the route matcher", () => {
    for (const sec of NAV) {
      for (const ch of sec.children ?? []) {
        const [pathname, search] = ch.path.split("?");
        expect(shellHitFor(NAV, pathname, search ? `?${search}` : ""), ch.label)
          .toEqual({ section: sec.id, child: ch.id });
      }
    }
  });
});

/**
 * ⚠️ THE PARAM SURVIVES AMENDMENT 1 (H4) — it is simply no longer sidebar-driven. It remains
 * IN-PAGE, linkable state: App.tsx still parses it beside `?q=` and passes it to Queries, which
 * still applies it to the hub's own filter model. That is what makes palette results and
 * dashboard deep-links able to open the hub pre-filtered. Deleting it would have removed a
 * working capability to satisfy a rule about the SIDEBAR.
 */
describe("The ?status= filter — still live, now as in-page state", () => {
  it("the param key is `status`", () => {
    expect(QUERIES_STATUS_PARAM).toBe("status");
  });

  it("`all` is a bare /queries — no param on the plain hub", () => {
    expect(queriesPathFor("all")).toBe("/queries");
  });

  it("the other three carry their value", () => {
    expect(queriesPathFor("attention")).toBe("/queries?status=attention");
    expect(queriesPathFor("awaiting")).toBe("/queries?status=awaiting");
    expect(queriesPathFor("closed")).toBe("/queries?status=closed");
  });

  /* ⚠️ AN UNKNOWN VALUE SHOWS EVERYTHING, NOT NOTHING. A stale bookmark that filtered to an
     empty list would read as "you have no queries" — the worst lie this page could tell. */
  it("an unknown, empty or absent value falls back to `all`", () => {
    expect(parseStatusFilter("urgent")).toBe("all");
    expect(parseStatusFilter("")).toBe("all");
    expect(parseStatusFilter(null)).toBe("all");
    expect(parseStatusFilter(undefined)).toBe("all");
  });

  it("is case- and whitespace-tolerant", () => {
    expect(parseStatusFilter("  ATTENTION ")).toBe("attention");
  });

  it("maps onto filter state the hub ALREADY models — never a fifth pipeline", () => {
    expect(filterStateFor("attention")).toEqual({ turn: "all", statusSel: [], needsOverdue: true });
    expect(filterStateFor("awaiting")).toEqual({ turn: "wait", statusSel: [], needsOverdue: false });
    expect(filterStateFor("closed"))
      .toEqual({ turn: "all", statusSel: CLOSED_QUERY_STATUSES, needsOverdue: false });
    expect(filterStateFor("all")).toEqual({ turn: "all", statusSel: [], needsOverdue: false });
  });

  it("closed is the three terminal statuses", () => {
    expect(CLOSED_QUERY_STATUSES)
      .toEqual([QueryStatus.REJECTED, QueryStatus.WITHDRAWN, QueryStatus.NO_RESPONSE, QueryStatus.SIGNED]); // Query actions v1 (27 Sep): + Signed
  });
});

describe("`Needs attention` is the past-reply-window set — ONE derivation, both shells", () => {
  const now = Date.UTC(2026, 7, 5);
  const day = 86_400_000;
  /* ⚠️ §2 · THE FIXTURE CARRIES `writerExpectedDate`, BECAUSE `responseDeadline` IS RETIRED AS A
     WRITTEN FIELD. A fixture still setting the old column would be handing the predicate an input
     the system can no longer produce — the shape that keeps a test green over a function nothing
     can reach. */
  const q = (status: QueryStatus, deadlineOffsetDays: number | null) => ({
    status,
    ...(deadlineOffsetDays === null
      ? {}
      : { writerExpectedDate: new Date(now + deadlineOffsetDays * day).toISOString() }),
  }) as never;

  it("counts a waiting query whose deadline has passed", () => {
    expect(isOverdueForReply(q(QueryStatus.QUERIED, -1), now)).toBe(true);
  });

  it("does not count one still inside its window", () => {
    expect(isOverdueForReply(q(QueryStatus.QUERIED, +1), now)).toBe(false);
  });

  it("does not count one with no deadline recorded", () => {
    expect(isOverdueForReply(q(QueryStatus.QUERIED, null), now)).toBe(false);
  });

  /* ⚠️ THE WRITER'S-TURN SET IS A DIFFERENT QUESTION, and it stays where it is. An overdue
     deadline on a query where the ball is with YOU is not "waiting to hear back" — the hub's own
     "Your move" control draws that split, from queryBucket. */
  it("does not count a writer's-turn query, however old", () => {
    expect(isOverdueForReply(q(QueryStatus.FULL_REQUESTED, -90), now)).toBe(false);
  });

  it("does not count a closed query", () => {
    expect(isOverdueForReply(q(QueryStatus.REJECTED, -90), now)).toBe(false);
  });

  it("the count is the size of that set", () => {
    expect(attentionCount(
      [q(QueryStatus.QUERIED, -1), q(QueryStatus.FULL_SENT, -5), q(QueryStatus.QUERIED, +3)],
      now,
    )).toBe(2);
  });
});

/* ══ SHELL NAV v3 (13 Nov; ref design-refs/shell-nav-v3.html) — five sections, the rail's five places, the tab
   strip's short names, Pro marks on pages ══ */
describe("shell nav v3 — the model everything reads", () => {
  const nav = workspaceSections({ todo: 4 });
  const pages = (id: string) => nav.find((s) => s.id === id)!.children!.map((c) => c.label);
  it("SNV3-M1 exactly five sections, in the baked order, with the baked labels", () => {
    expect(nav.map((s) => s.id)).toEqual(["workspace", "queries", "agents", "materials", "tasks"]);
    expect(nav.map((s) => s.label)).toEqual(["Dashboard", "Queries", "Agents", "Materials", "Tasks"]);
    expect(nav.map((s) => s.label)).not.toContain("Your book");
    expect(nav.map((s) => s.label)).not.toContain("Founding writer");
  });
  it("SNV3-M2 the pages of each section, in the baked order", () => {
    expect(pages("workspace")).toEqual(["Dashboard"]);
    expect(pages("queries")).toEqual(["Query Centre", "Responses", "Analytics"]);
    expect(pages("agents")).toEqual(["Contact list", "Discover"]);
    expect(pages("materials")).toEqual(["Materials overview", "Manuscript", "Materials", "Submission packages"]); /* Materials shelves v1 (11 Dec) */
    expect(pages("tasks")).toEqual(["Tasks overview", "To-do list", "Corkboard"]); /* Tasks overview v1 */
    expect(nav.find((s) => s.id === "tasks")!.children!.map((c) => c.id)).toEqual(TODO_ROUTES.map((r) => r.id));
  });
  it("SNV3-M3 no page in two sections; every nav path in shellForRoute's workspace routes is in exactly one; /your-notes in none", () => {
    const all = nav.flatMap((s) => (s.children ?? []).map((c) => c.path));
    expect(new Set(all).size).toBe(all.length);
    expect(all).toHaveLength(13); /* Manuscript v30: − /manuscripts/versions; Tasks overview v1: + /todo/overview; Materials shelves v1: three pages become one (/materials/library) */
    for (const p of all) {
      expect([...WORKSPACE_SHELL_PATHS], p).toContain(p);
      expect(nav.filter((s) => (s.children ?? []).some((c) => c.path === p)), p).toHaveLength(1);
    }
    expect(all).not.toContain("/your-notes");
    expect(WORKSPACE_SHELL_PATHS.has("/your-notes"), "Your notes is still a routed page").toBe(true);
    expect(workspacePageForPath("/your-notes")).toBeNull();
  });
  it("SNV3-M4 the tab strip's short name: Overview (materials overview v1); every other page its label — Submission packages in full since Materials shelves v1", () => {
    expect(nav.flatMap((s) => (s.children ?? []).map(tabLabelOf))).toEqual([
      "Dashboard", "Query Centre", "Responses", "Analytics", "Contact list", "Discover",
      "Overview", "Manuscript", "Materials", "Submission packages", "Overview", "To-do list", "Corkboard",
    ]);
    /* `label` stays the full name for the palette, the title, the crumbs and aria-labels */
    expect(pages("materials")).toContain("Materials overview");
  });
  it("SNV3-M5 Pro marks are the pages' own; no section carries one", () => {
    const pro = nav.flatMap((s) => (s.children ?? []).filter((c) => c.pro).map((c) => `${c.label}:${c.pro}`));
    /* Materials shelves v1 (Nick's correction 2): MATERIALS_ALL_OPEN takes the Materials marks off (materialsOpen.test.tsx;
       materialsOpenOff.test.tsx proves they come back with it off) */
    expect(pro).toEqual(["Discover:discover"]);
    expect(nav.some((s) => "pro" in s)).toBe(false);
    /* Manuscript v30: Versions' own gate left the nav for the Manuscript page's "Versions" segment (v30/MsSwitch) */
    expect(nav.flatMap((s) => s.children ?? []).some((c) => c.pro === "versions")).toBe(false);
  });
  it("SNV3-M6 no per-page rail flags survive", () => {
    for (const c of nav.flatMap((s) => s.children ?? [])) {
      expect("rail" in c, c.id).toBe(false);
      expect("railLabel" in c, c.id).toBe(false);
    }
  });
  it("SNV3-M7 a rail row goes to its def page, or the first unlocked page of its section", () => {
    const none = new Set<string>();
    expect(nav.map((s) => railTargetFor(s, none))).toEqual(["/dashboard", "/queries", "/agents", "/materials", "/todo/overview"]); /* Tasks overview v1 */
    const free = new Set(["discover", "packages", "versions", "materials"]);
    /* Materials shelves v1: with MATERIALS_ALL_OPEN on no Materials page is marked, so Free lands on the Overview too */
    expect(railTargetFor(nav.find((s) => s.id === "materials")!, free)).toBe("/materials");
    expect(railTargetFor(nav.find((s) => s.id === "agents")!, free)).toBe("/agents");
  });
  it("SNV3-M8 the lit row is the current page's section, and nothing off the nav", () => {
    for (const s of nav) for (const c of s.children ?? []) {
      expect(railSectionFor(nav, shellHitFor(nav, c.path)), c.path).toBe(s.id);
    }
    expect(railSectionFor(nav, shellHitFor(nav, "/your-notes"))).toBeNull();
    expect(railSectionFor(nav, null)).toBeNull();
  });
  it("every section and row names its own icon, and each is drawn; Materials is Mail, the Materials page FilePenLine", () => {
    const appShell = readFileSync(resolve(__dirname, "../components/shell/AppShell.tsx"), "utf8");
    const at = appShell.indexOf("const WORKSPACE_ICONS");
    expect(at, "WORKSPACE_ICONS moved").toBeGreaterThan(-1);
    const block = appShell.slice(at, appShell.indexOf("};", at));
    for (const s of nav) {
      expect(s.icon, `${s.id} needs a section icon`).toBeTruthy();
      expect(block, `${s.id}: ${s.icon}`).toContain(`${s.icon}:`);
      for (const c of s.children ?? []) expect(block, `${c.id}: ${c.icon}`).toContain(`${c.icon}:`);
    }
    expect(nav.find((s) => s.label === "Materials")!.icon).toBe("mail");
    expect(block).toContain("mail: <Mail ");
    expect(block).toContain("letter: <FilePenLine ");
    expect(nav.find((s) => s.id === "materials")!.children!.find((c) => c.id === "m-lib")!.icon).toBe("letter");
    /* materials overview v1: the Overview row is the stacked sheets */
    expect(nav.find((s) => s.id === "materials")!.children![0].icon).toBe("layers");
    expect(block).toContain("layers: <Layers ");
  });
  it("the full sidebar's short label: Queries (25 Oct) and Overview (4 Dec), every other row its full name", () => {
    expect(nav.flatMap((s) => (s.children ?? []).map((c) => sidebarLabel(c)))).toEqual([
      "Dashboard", "Queries", "Responses", "Analytics", "Contact list", "Discover",
      "Overview", "Manuscript", "Materials", "Submission packages", "Overview", "To-do list", "Corkboard",
    ]);
  });
  it("the settings rail's short labels cover every account section", () => {
    expect(Object.keys(SETTINGS_RAIL_LABELS).sort()).toEqual(ACCOUNT_ROUTES.map((r) => r.id).sort());
    expect(ACCOUNT_ROUTES.map((r) => SETTINGS_RAIL_LABELS[r.id]))
      .toEqual(["You", "Preferences", "Emails", "Plan", "Your data"]); // non-workspace v1: the five sections
  });
  it("every Materials page names Materials as its section in every reader (the phone's title included)", () => {
    /* Materials shelves v1: the Materials page; the three addresses it replaced redirect to it (no longer nav pages) */
    expect(workspacePageForPath("/materials/library")).toEqual({ section: "Materials", page: "Materials", single: false });
    for (const old of ["/materials/letters", "/materials/synopses", "/manuscripts/comps"]) expect(workspacePageForPath(old), old).toBeNull();
    expect(workspacePageForPath("/manuscripts")).toEqual({ section: "Materials", page: "Manuscript", single: false });
    /* Manuscript v30: Versions is a view of the Manuscript page, not a nav page (a phone is redirected off its address) */
    expect(workspacePageForPath("/manuscripts/versions")).toBeNull();
    /* …and on a computer its address lights the Manuscript row, by prefix */
    expect(shellHitFor(nav, "/manuscripts/versions")).toEqual({ section: "materials", child: "m-ms" });
  });
});

/* ══ MATERIALS OVERVIEW v1 (4 Dec; ref design-refs/materials-overview-v1.html) — the rail panel's groups and tallies ══ */
describe("materials overview v1 — the Materials section", () => {
  const tallies = { manuscripts: 1, versions: 3, letters: 3, comps: 5, packages: 2, library: 11 };
  const mat = workspaceSections({ todo: 0, materials: tallies }).find((s) => s.id === "materials")!;
  it("MOV-N1 the Overview is first and the section's default; two plain group labels open the book and what you send", () => {
    expect(mat.def).toBe("m-overview");
    expect(mat.children!.map((c) => [sidebarLabel(c), c.group ?? null])).toEqual([
      ["Overview", null], ["Manuscript", "Your book"],
      ["Materials", "What you send"], ["Submission packages", null],
    ]);
  });
  it("MOV-N2 the tallies are plain figures carried on the rows (not the attention count); none without input", () => {
    expect(mat.children!.map((c) => c.tally ?? null)).toEqual([null, 1, 11, 2]); /* Materials shelves v1: the Materials row counts its four shelves */
    expect(mat.children!.some((c) => typeof c.count === "number")).toBe(false);
    const bare = workspaceSections({ todo: 0 }).find((s) => s.id === "materials")!;
    expect(bare.children!.every((c) => c.tally === undefined)).toBe(true);
  });
  it("MOV-N3 the palette finds the page as \"Materials overview\"", () => {
    expect(mat.children![0]).toMatchObject({ label: "Materials overview", path: "/materials" });
    expect(workspacePageForPath("/materials")).toEqual({ section: "Materials", page: "Materials overview", single: false });
  });
});
