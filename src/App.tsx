/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { canUse } from "./lib/entitlements";
import React, { useState, useEffect } from "react";
import { BrowserRouter, Navigate, useLocation, useNavigate } from "react-router-dom";
import { DbProvider, useScriptAllyDb } from "./lib/db";
import { ToastProvider } from "./components/toast/ToastProvider";
import { BrandProvider } from "./lib/brand";
import { Auth } from "./components/Auth";
import { AppShell, StagePage } from "./components/shell/AppShell";
// SidebarShell + QueriesRail are retired from the live path (the global AppShell absorbed the
// Queries rail) but still power the dev-only #/shell-lab review surface.
import { SidebarShell } from "./components/shell/SidebarShell";
import { QueriesRail } from "./components/shell/QueriesRail";
import { EditQueryHost } from "./components/EditQueryHost";
import { Dashboard } from "./components/Dashboard";
import { Queries } from "./components/Queries";
import { TodoRoute } from "./components/todo/TodoRoute";
import { TasksOverviewRoute } from "./components/todo/overview/TasksOverviewRoute";
import { Agents } from "./components/Agents";
import { DiscoverPage } from "./components/agents/discover1/DiscoverPage";
import { AgentsRoute, DiscoverRoute } from "./components/agents/phone/AgentsRoutes";
import { AnalyticsRoute, GoalsRoute, YouRoute, HelpRoute, ManuscriptRoute, PackagesRoute, PlansRoute, ResponsesRoute, SettingsRoute } from "./components/phone/pages/PageRoutes";
import { PACKAGES_PATH, packagesRedirectFor } from "./lib/packagesRoute";
import { DiaryLab } from "./components/dashboard/DiaryLab";
import { MaterialsLock } from "./components/letters/MaterialsLock";
import { MaterialsOverviewPage } from "./components/materials/overview/MaterialsOverviewPage";
import { ImportPage } from "./components/import/ImportPage";
import { BrandStudio } from "./components/BrandStudio";
import { AddManuscriptFocusForm } from "./components/AddManuscriptFocusForm";
// Rail "+ Record a response" host (the dashboard keeps its own independent instance).
import { PasteEmailFlow } from "./components/emailImport/PasteEmailFlow";
import { PASTE_RESPONSE_EVENT, closeQueryDrawer, hideUndoBar, openQueryDrawer } from "./lib/queryActions/drawerStore";
import { MOBILE_MEDIA_QUERY } from "./components/shell/mobileChrome";
import { closeQueryPanel, openResponse } from "./lib/queryPanelStore";
// Route tiers: marketing chrome for "/" + /pricing; EVERYTHING signed-in is workspace, in the
// one capsule shell (the focus tier is retired — capsule fixes P5).
import { MarketingShell } from "./marketing/MarketingShell";
import { LandingOnlySite, MarketingPage } from "./marketing/LandingOnlySite";
import { LANDING_ONLY, AUTH_HASH } from "./lib/siteMode";
import { pathFor } from "./lib/pathFor";
import { useHash } from "./lib/useHash";
import { readableSignedOut, tierForPath, WORKSPACE_PATHS } from "./marketing/routeTiers";
import { HelpCentre } from "./components/HelpCentre";
import { shellForRoute } from "./lib/shellForRoute";
import { routeBase } from "./lib/helpPath";
import { QUERIES_STATUS_PARAM, parseStatusFilter } from "./lib/queriesFilterParam";
import { todoPageForPath, todoRedirectFor } from "./lib/todoRoutes";
import { accountRedirectFor, accountSectionForPath } from "./lib/accountRoutes";
/* ⚠️ THE RETIRED CALENDAR PAGE'S STYLESHEETS, PINNED WHERE ITS IMPORT USED TO SIT (29 Oct). The app ships ONE
   stylesheet in first-import order, and `TodoCalendarPage` was the first importer of these three; deleting it moved
   `tasksLayout.css` behind sheets imported by the Corkboard, which is a cascade change nobody asked for. Pinned here,
   the built CSS is byte-identical to the build before the retirement (checked by `cmp`). All three are still shared. */
import "./components/todo/tasksLayout.css";
import "./components/todo/taskChrome.css";
import "./components/todo/todoCalendar.css";
import { NoteboardRoute } from "./components/todo/NoteboardRoute";
// ⚠️ PARKED, NOT DELETED (Amendment 1, G4) — held for the public marketing site.
// import { TopNavHost } from "./components/shell/TopNavHost";
import { TopNavPanelData } from "./components/shell/TopNavPanelData";
import { Onboarding } from "./components/Onboarding";
import { ErrorBoundary, ThrowLab } from "./components/ErrorBoundary";
import { PageBoundary, crashProbe } from "./components/PageBoundary";
import { redeemKeptCode, JOIN_PREFIX } from "./lib/inviteCode";
import { SIGNIN_LINK_PATH } from "./lib/authActions";
import { NotFoundCard } from "./components/NotFoundCard";
import { closeAgentCard } from "./lib/agentCardStore";
import { PhoneSectionLanding, phoneSectionFor } from "./components/phone/PhoneSectionLanding";
import { desktopV5Redirect, phoneV5Redirect } from "./lib/phoneV5";
import { MaterialsRoute } from "./components/phone/v5/MaterialsV5";
import { QueryLettersPage } from "./components/letters/QueryLettersPage";
import { MaterialsLibraryPage } from "./components/materials/library/MaterialsLibraryPage";
import { LIBRARY_PATH, libraryRedirectFor } from "./lib/materialsLibrary";
import { PhoneMaterialsHost } from "./components/phone/materials/PhoneMaterialsHost";
import { StatusDotDemo } from "./components/StatusDotDemo";
import { PlansPage } from "./components/PlansPage";
import { PlansLab } from "./components/plans/PlansLab";
import { QueryStatus, SubmissionMethod, UserPlan } from "./types";
// TEMP: Form11Drawer review harness (#/drawer-lab) — renders the Edit Agent / Edit Query drawers over
// a mock record so the shared shell can be eyeballed without signing in. DEV only.
import { EditQueryDrawer } from "./components/EditQueryDrawer";
// TEMP: query reading-pane review harness (#/reading-pane-lab) — DEV only.
import { QueryTimeline } from "./components/reading-pane/QueryTimeline";
// Dev review surface for the notes pieces (PostIt / quick-add / editor) — #/notes-lab, DEV only.
import { NotesLab } from "./components/notes/NotesLab";
// Dev review surface for the Contact list's three states — #/contact-lab, DEV only. The blank
// state is unreachable on any account that has agents, which is every real one.
import { ContactListLab } from "./components/agents/ContactListLab";
import { OnbLab } from "./components/onboarding/OnbLab";
import { EmailDropLab } from "./components/emailImport/EmailDropLab";
import { PsLab } from "./components/phone/PsLab";
import { QueryDrawer } from "./components/queryActions/QueryDrawer";
import { RespondStagesPanel } from "./components/queries/centre/RespondStagesPanel";
import { AddAgentPanel } from "./components/queries/centre/AddAgentPanel";
import { PracticeOverlay } from "./components/queries/practice/PracticeOverlay";
import { AgentCardHost } from "./components/agents/card/AgentCardHost";
import { openNewAgentCard } from "./lib/agentCardStore";
import { UndoBar } from "./components/queryActions/UndoBar";
import { Palette, X, Check, HelpCircle, Bell, Settings, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { openContactLog } from "./lib/contactLogStore";
/* Your notes v1 — imported last so its sheets (and the Dashboard's it reads) keep their first-import places */
import { YourNotesPage } from "./components/notes/YourNotesPage";

/** TEMP dev harness for the shared Form11Drawer (#/drawer-lab): renders EditQueryDrawer over a mock
 *  query so the shell can be reviewed without signing in. Sits inside DbProvider, so the drawer's
 *  useScriptAllyDb works (queries/manuscripts come back empty when signed out). Its agent half went
 *  with EditAgentDrawer (Agent card v1 P6) — the agent card has its own lab, #/contact-lab. */
const DrawerLab: React.FC = () => {
  const [open, setOpen] = useState(true);
  const mockQuery = {
    id: "lab-query", userId: "lab", manuscriptId: "lab-ms", agentId: "lab-agent", packageId: "",
    status: QueryStatus.PARTIAL_REQUESTED, dateSent: "2026-03-04T10:00:00.000Z",
    personalisationNotes: "Mentioned their love of saltmarsh settings and a recent podcast interview.",
    sendMethod: SubmissionMethod.EMAIL,
    materialsWanted: ["Query Letter", "Synopsis", "First 50 pages"],
    responseDeadline: "2026-08-01T10:00:00.000Z",
  } as any;
  const btn = (active: boolean): React.CSSProperties => ({
    padding: "7px 14px", borderRadius: 8, border: `1px solid ${active ? "#e8c8bc" : "#e0d5c8"}`,
    background: active ? "#f5e2da" : "#fffdf9", color: active ? "#7c3a2a" : "#9c8878",
    fontFamily: "'JetBrains Mono', monospace", fontSize: 10, textTransform: "uppercase", cursor: "pointer",
  });
  return (
    <div style={{ minHeight: "100vh", background: "#F5F0EA", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "fixed", top: 20, left: 20, display: "flex", gap: 8, zIndex: 2000 }}>
        {!open && <button style={btn(false)} onClick={() => setOpen(true)}>Reopen</button>}
      </div>
      <EditQueryDrawer query={mockQuery} isOpen={open} onClose={() => setOpen(false)} />
    </div>
  );
};

/** TEMP dev harness for the query reading-pane redesign (#/reading-pane-lab): renders the timeline
 *  over a mock partial-sent query (turnaround + scheduled nudge) so the pipeline can be eyeballed. */
const ReadingPaneLab: React.FC = () => {
  const dayMs = 86400000;
  const sentMs = Date.now() - 41 * dayMs;
  const mockAgent = { id: "lab", name: "Priya Raman", agency: "Saltmarsh Literary", responseTimeWeeks: 8 } as any;
  const mockQuery = {
    id: "lab-q", agentId: "lab", manuscriptId: "lab-ms", status: QueryStatus.PARTIAL_SENT,
    dateSent: new Date(sentMs).toISOString(), sendMethod: SubmissionMethod.EMAIL,
    materialsWanted: ["Query letter", "Synopsis"],
    nudgeDate: new Date(Date.now() + 9 * dayMs).toISOString(), revisionRound: 1,
  } as any;
  const mockEvents = [
    { type: QueryStatus.QUERIED, createdAt: new Date(sentMs).toISOString() },
    { type: QueryStatus.PARTIAL_REQUESTED, createdAt: new Date(sentMs + dayMs).toISOString() },
    { type: QueryStatus.PARTIAL_SENT, createdAt: new Date(sentMs + 2 * dayMs).toISOString() },
  ];
  // Overdue case (Aisha): queried ~800 days ago, 6-week window — bar must cap + read "no reply yet".
  const overdueSentMs = Date.now() - 800 * dayMs;
  const overdueAgent = { id: "lab2", name: "Aisha Kapoor", agency: "Northwind", responseTimeWeeks: 6 } as any;
  const overdueQuery = { id: "lab-q2", agentId: "lab2", manuscriptId: "lab-ms", status: QueryStatus.QUERIED, dateSent: new Date(overdueSentMs).toISOString(), sendMethod: SubmissionMethod.EMAIL, materialsWanted: ["Query letter"] } as any;
  const overdueEvents = [{ type: QueryStatus.QUERIED, createdAt: new Date(overdueSentMs).toISOString() }];
  const Card = ({ title, q, a, ev }: any) => (
    <div style={{ maxWidth: 360, background: "#fdfaf5", border: "1px solid #e9dfd0", borderRadius: 11, overflow: "hidden", marginBottom: 24 }}>
      <div style={{ padding: "9px 16px", textAlign: "center", background: "linear-gradient(135deg,#f5e2da,#efd5ca)", borderBottom: "1px solid #e8cabb" }}>
        <span style={{ fontFamily: "'Playfair Display',serif", fontSize: 14, fontWeight: 600, color: "#241c15" }}>{title}</span>
      </div>
      <div style={{ padding: "16px 16px 18px" }}><QueryTimeline query={q} agent={a} events={ev} /></div>
    </div>
  );
  // Static mock of the new pane header (frame + rail + straddling pills + identity) — geometry check.
  const pill: React.CSSProperties = { background: "#fdfaf5", border: "1.5px solid #241c15", borderRadius: 999, boxShadow: "0 2px 7px rgba(36,28,21,0.20)" };
  const Header = () => (
    <div style={{ position: "relative", paddingTop: 17, width: 620 }}>
      <div style={{ position: "absolute", top: 17, left: 26, right: 26, transform: "translateY(-50%)", zIndex: 6, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div style={{ ...pill, display: "inline-flex", alignItems: "center", gap: 8, padding: "5px 14px 5px 6px" }}>
          <span style={{ width: 21, height: 21, borderRadius: "50%", background: "#f8e7dc", border: "1.6px solid #7c3a2a" }} />
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 10, letterSpacing: ".15em", color: "#7c3a2a", fontWeight: 500, textTransform: "uppercase" }}>PARTIAL SENT</span>
        </div>
        <div style={{ ...pill, padding: "2px 16px 4px", fontFamily: "'Caveat',cursive", fontSize: 21, color: "#241c15", lineHeight: 1.1 }}>waiting on Priya…</div>
      </div>
      <div style={{ position: "relative", border: "1px solid #241c15", borderRadius: 14, background: "#fff", boxShadow: "0 14px 38px rgba(58,28,20,0.11)", overflow: "hidden" }}>
        <div style={{ height: 10, background: "#241c15" }} />
        <div style={{ position: "relative", padding: "18px 28px 21px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
            <span style={{ width: 46, height: 46, borderRadius: "50%", background: "#7c3a2a", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter',sans-serif", fontSize: 16, fontWeight: 600 }}>PR</span>
            <div>
              <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 27, fontWeight: 600, color: "#2a2017", lineHeight: 1.1 }}>Priya Raman</div>
              <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 9.5, letterSpacing: ".14em", textTransform: "uppercase", color: "#a89a8a", marginTop: 3 }}>Saltmarsh Literary</div>
            </div>
          </div>
          <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: "#7c3a2a", marginTop: 11 }}>priya.raman@saltmarshliterary.co.uk</div>
          <div style={{ fontFamily: "'Inter',sans-serif", fontStyle: "italic", fontSize: 11.5, color: "#8a7d6e", marginTop: 11 }}>“Character-driven thrillers and upmarket book-club fiction.”</div>
        </div>
      </div>
    </div>
  );
  return (
    <div style={{ minHeight: "100vh", background: "#f2ede7", padding: 30 }}>
      <div style={{ marginBottom: 30 }}><Header /></div>
      <div style={{ display: "flex", gap: 24, alignItems: "flex-start", flexWrap: "wrap" }}>
        <Card title="Tracking — within window" q={mockQuery} a={mockAgent} ev={mockEvents} />
        <Card title="Tracking — overdue" q={overdueQuery} a={overdueAgent} ev={overdueEvents} />
      </div>
    </div>
  );
};

/** TEMP dev harness for the new SidebarShell chrome (#/shell-lab): renders the rail (global nav +
 *  Queries context stub + a static account chip) and the top strip (breadcrumb + a static utility
 *  cluster) around a placeholder well, so the shell can be eyeballed without signing in. DEV only. */
const ShellLab: React.FC = () => {
  const [tab, setTab] = useState("queries");
  // Mock data so the live QueriesRail (filter rows + StatusDots + counts + sort) can be eyeballed
  // without signing in. Real desk data still requires auth (Queries returns null when signed out).
  const [statusFilters, setStatusFilters] = useState<string[]>(["All"]);
  const [msFilter, setMsFilter] = useState("All");
  const [sort, setSort] = useState("Newest first");
  const mockManuscripts = [{ id: "m1", title: "Murphy's Day Out" }, { id: "m2", title: "The Lantern" }] as any;
  const mockQueries = [
    QueryStatus.QUERIED, QueryStatus.QUERIED, QueryStatus.QUERIED, QueryStatus.PARTIAL_REQUESTED,
    QueryStatus.PARTIAL_SENT, QueryStatus.FULL_REQUESTED, QueryStatus.FULL_SENT, QueryStatus.REVISE_RESUBMIT,
    QueryStatus.OFFER, QueryStatus.REJECTED, QueryStatus.REJECTED, QueryStatus.NO_RESPONSE,
  ].map((status, i) => ({ id: `q${i}`, status, manuscriptId: i % 2 ? "m2" : "m1" })) as any;
  const account = (
    <div style={{ marginTop: "auto", paddingTop: 13, borderTop: "0.5px solid #e7ddd2", display: "flex", alignItems: "center", gap: 10 }}>
      <span style={{ width: 29, height: 29, borderRadius: "50%", background: "#fdfaf5", border: "1px solid rgba(124,58,42,0.25)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Playfair Display',serif", fontWeight: 600, fontSize: 13, color: "#7c3a2a" }}>N</span>
      <span style={{ flex: 1, fontFamily: "'Source Sans Pro',sans-serif", fontSize: 12.5, color: "#3a1c14" }}>Nick Physick</span>
      <ChevronDown className="w-3 h-3" style={{ color: "#9a8c80" }} />
    </div>
  );
  const iconBtn: React.CSSProperties = { width: 31, height: 31, borderRadius: 9, border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#7c3a2a" };
  const utility = (
    <>
      <button style={iconBtn}><HelpCircle className="w-4 h-4" /></button>
      <button style={{ ...iconBtn, position: "relative" }}><Bell className="w-4 h-4" /><span style={{ position: "absolute", top: 1, right: 1, background: "#7c3a2a", color: "#fff", fontFamily: "'JetBrains Mono',monospace", fontSize: 7, fontWeight: 600, padding: "1px 3px", borderRadius: 5, lineHeight: 1 }}>3</span></button>
      <button style={iconBtn}><Settings className="w-4 h-4" /></button>
      <span style={{ width: 30, height: 30, borderRadius: "50%", background: "#fdfaf5", border: "1px solid rgba(124,58,42,0.25)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Playfair Display',serif", fontWeight: 600, fontSize: 13, color: "#7c3a2a" }}>N</span>
    </>
  );
  return (
    <SidebarShell
      activeTab={tab}
      onNavigate={(t) => setTab(t)}
      breadcrumb={["Queries", "Query Database"]}
      context={
        <QueriesRail
          queries={mockQueries}
          manuscripts={mockManuscripts}
          selectedStatusFilters={statusFilters}
          setSelectedStatusFilters={setStatusFilters}
          selectedManuscriptFilter={msFilter}
          setSelectedManuscriptFilter={setMsFilter}
          sortOption={sort}
          setSortOption={setSort}
        />
      }
      account={account}
      utility={utility}
    >
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", height: "100%", padding: 16 }}>
        <span style={{ fontFamily: "'Caveat',cursive", fontSize: 22, color: "#9a8c80" }}>
          Live rail at left · desk needs auth (signed-out Queries renders null)
        </span>
      </div>
    </SidebarShell>
  );
};

/** Dev review surface for the canonical StatusDot (no router — reached via #/status-dots).
 *  ⚠️ DEFINED ONLY IN DEV. A hook runs in every build, so the hash it compares against shipped to
 *  production although nothing could render there (`prodBuild.test.ts` P1). In a production build
 *  this is a constant `false`, and the string is gone with the body. */
const useStatusDotDemoRoute: () => boolean = import.meta.env.DEV
  ? () => {
      const [isDemo, setIsDemo] = useState(() => window.location.hash === "#/status-dots");
      useEffect(() => {
        const onHashChange = () => setIsDemo(window.location.hash === "#/status-dots");
        window.addEventListener("hashchange", onHashChange);
        return () => window.removeEventListener("hashchange", onHashChange);
      }, []);
      return isDemo;
    }
  : () => false;

export { pathFor } from "./lib/pathFor";

// The workspace route set lives in marketing/routeTiers.ts (one source for the tier model);
// marketing paths return from their tier branch before the unknown-path redirect (the focus
// tier is retired — capsule fixes P5).

function AppContent() {
  const { currentUser, authReady, updateUserProfile, entitlement } = useScriptAllyDb();

  // URL routing — replaces the old activeTab/activeSubPage state machine. The path is the single
  // source of truth; pages stay mounted across navigation (StagePage display toggling).
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname.replace(/\/+$/, "") || "/";
  /* Query panel v1 — a query opened over another page (the Dashboard) belongs to that page: leaving it closes it */
  useEffect(() => { closeQueryPanel(); }, [path]);
  /* Non-workspace v1, Phase 1 — a founder's code kept from the invite link is redeemed once there is an account */
  useEffect(() => { if (currentUser?.id) void redeemKeptCode(); }, [currentUser?.id]);
  const routeKey = path.split("/")[1] || "";
  const params = new URLSearchParams(location.search);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isBrandStudioOpen, setIsBrandStudioOpen] = useState<boolean>(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  /* v4 P2 — the Log-a-Query POPUP is retired. Every "Log query" launch point in the app still
     calls handleNavigate("queries", "Log a query"[, {agentId|manuscriptId}]); the interception now
     routes to the Queries hub and hands it this SEED, which opens inline create mode there. A new
     object per invocation, so a repeat press with no seeds still fires the hub's effect. */
  const [createQuerySeed, setCreateQuerySeed] = useState<{ agentId: string | null; manuscriptId: string | null } | null>(null);
  const [isAddManuscriptOpen, setIsAddManuscriptOpen] = useState<boolean>(false);
  // Query actions v1.1 — the Pro paste-an-email lane, opened from the drawer's query picker. It
  // lived in RecordResponseScreen (retired); App hosts the EXISTING flow so it sits above everything.
  const [isPasteResponseOpen, setIsPasteResponseOpen] = useState<boolean>(false);
  useEffect(() => {
    const open = () => setIsPasteResponseOpen(true);
    window.addEventListener(PASTE_RESPONSE_EVENT, open);
    return () => window.removeEventListener(PASTE_RESPONSE_EVENT, open);
  }, []);

  useEffect(() => {
    if (successToast) {
      const timer = setTimeout(() => {
        setSuccessToast(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [successToast]);

  // The navigate bridge — same signature and interception contract as the old state setter, so no
  // onNavigate call site needed touching. Interceptions open overlays and NEVER navigate. The
  // optional third param is additive: opts.agentId preselects the Log-a-Query agent (Agents page
  // Send-query/Up-next; Discover's draft-query wiring will reuse it) and opts.manuscriptId the
  // manuscript (the bookplate hero / Send-first) — every existing two-arg call is untouched.
  const handleNavigate = (tab: string, subPageName?: string, opts?: { agentId?: string; manuscriptId?: string }) => {
    if (subPageName === "Log a query" || subPageName === "Send a query") {
      /* Contact list v25.1 C4 — on the Contact list the log flow opens IN PLACE, in its panel; elsewhere unchanged */
      if (window.location.pathname === "/agents" && openContactLog({ agentId: opts?.agentId ?? null, manuscriptId: opts?.manuscriptId ?? null })) return;
      /* Log a query v1.2 — ONE JOURNEY EVERYWHERE: on a desktop the staged journey opens over the page it was asked for on
         (QueryDrawer hands "log" to it). The Query Centre keeps its own host, so it still navigates there; the phone too. */
      const desk = typeof window.matchMedia === "function" && !window.matchMedia(MOBILE_MEDIA_QUERY).matches;
      if (desk && window.location.pathname !== "/queries") {
        openQueryDrawer({ mode: "log", ...(opts?.agentId ? { agentId: opts.agentId } : {}), ...(opts?.manuscriptId ? { manuscriptId: opts.manuscriptId } : {}) });
        return;
      }
      // Inline creation lives on the hub, so this one NAVIGATES (the popup did not) and seeds it.
      setCreateQuerySeed({ agentId: opts?.agentId ?? null, manuscriptId: opts?.manuscriptId ?? null });
      navigate(pathFor("queries"));
      return;
    }
    if (subPageName === "Add an agent") {
      /* Add an agent v2 — through the ONE opener every door uses: on a desktop it opens the add journey over the page on
         screen (lib/addAgentStore); the phone keeps its own flow. Nothing navigates. */
      openNewAgentCard({ from: "button", host: "panel" });
      return;
    }
    if (subPageName === "Record a response") {
      /* Record a response v2 — the one door: the response journey at "Who replied?", over the page on screen (the phone keeps its flow) */
      openResponse();
      return;
    }
    if (subPageName === "Add a manuscript" || subPageName === "Add a Manuscript") {
      setIsAddManuscriptOpen(true);
      return;
    }
    navigate(pathFor(tab, subPageName));
    // Clear quick filters on direct pivots (matches the old behaviour — never on interceptions)
    setSearchQuery("");
  };

  const isStatusDotDemo = useStatusDotDemoRoute();
  const hash = useHash();
  /* LANDING-ONLY: a sign-in hash is cleared from the address bar. replaceState fires no
     hashchange, so one is dispatched to bring useHash's state in line; without it, `/` would keep
     re-reading a hash that is no longer in the URL. */
  useEffect(() => {
    if (!LANDING_ONLY || !AUTH_HASH.test(hash)) return;
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }, [hash]);
  // Dev-only review surface — never reachable in the production build (import.meta.env.DEV is
  // false there). In prod the #/status-dots hash simply falls through to the normal app/landing.
  if (isStatusDotDemo && import.meta.env.DEV) {
    return <StatusDotDemo />;
  }
  // (The ungated #/notes-scan branch is GONE. It was marked temporary in its own comment and was
  // deliberately NOT DEV-gated, so in production any signed-in user reaching that hash had the
  // entire app replaced by a diagnostic table. A one-off measurement surface is not worth a live
  // route; if the numbers are needed again, take them from a local build behind the DEV gate.)
  // Dev-only review surface for the presentational plans page (same pattern as #/status-dots).
  // It's also registered in the activeTab switch below; this hash hatch lets it be reviewed
  // without signing in. In prod the hash simply falls through to the normal app/landing.
  if (hash === "#/plans" && import.meta.env.DEV) {
    return <PlansPage />;
  }
  /**
   * Contact list review surface — the real page over a stub db, so its blank state can be seen at
   * all. Three data states + the theme toggle; no auth, no persistence.
   *
   * ⚠️ IT IS GATED ON `MODE`, NOT ON `DEV`, AND IT IS THE ONLY LAB THAT IS. Vite derives
   * `import.meta.env.DEV` from NODE_ENV rather than from `--mode`, so `vite build --mode
   * development` strips every `#/…-lab` route from the bundle — verified, `grep -c notes-lab
   * dist/assets/index-*.js` returns 0. That is right for the labs that exist to be looked at on a
   * dev SERVER, and wrong for this one: the state it shows needs an account with no agents, which
   * no real account is, so a dev DEPLOY that dropped it could not show the page it was deploying.
   * `MODE` is "development" for `build:dev` and "production" for both `build` and `build:prod`, so
   * this reaches the dev site and can never reach production.
   */
  if (hash === "#/contact-lab" && import.meta.env.MODE !== "production") {
    return <ContactListLab />;
  }
  /* #/onb-lab — the screens before the app (sign-up, sign-in, the set-up steps), each held in one
     state over fixtures inside the real SetupFrame. Gated on MODE exactly as the contact lab is:
     served by `build:dev`, absent from production. It carries a query (`?s=fork&…`), so it is
     matched by prefix. ⚠️ `MODE` FIRST: with the hash first, the minifier kept the `startsWith`
     call, and the lab's name with it, in the production bundle (`prodBuild.test.ts` P1). */
  /* #/ps-lab — every part of the phone style sheet, for the PS2 lock (Phone style v1, Phase 2). Dev only, MODE first. */
  if (import.meta.env.MODE !== "production" && hash === "#/ps-lab") {
    return <PsLab />;
  }
  /* #/email-drop-lab — the phone email drop over a fixture (phone last screens v1, PLS1 L6). Dev only.
     MODE first, for the same reason. */
  if (import.meta.env.MODE !== "production" && hash.startsWith("#/email-drop-lab")) {
    return <EmailDropLab />;
  }
  if (import.meta.env.MODE !== "production" && hash.startsWith("#/onb-lab")) {
    return <OnbLab />;
  }
  /* #/plans-lab — the Plans page for any viewer (plans v3). Today every account is a founding writer, so the three
     after-launch states and the selling flag can be seen and measured nowhere else; `?v=founding|trial|free|pro`,
     `&days=N`, `&sell=1`. MODE first, as the labs above. */
  if (import.meta.env.MODE !== "production" && hash.startsWith("#/plans-lab")) {
    return <PlansLab hash={hash} />;
  }
  // Dev-only notes review surface (PostIt / quick-add / editor) — local state, no persistence.
  if (hash === "#/notes-lab" && import.meta.env.DEV) {
    return <NotesLab />;
  }
  // Dev-only diary depth-carousel review surface (theme-toggleable, no auth, stage-replicating). TEMP.
  if (hash === "#/diary-lab" && import.meta.env.DEV) {
    return <DiaryLab />;
  }
  // Dev-only Form11Drawer review surface (Edit Agent over a mock record). DEV only.
  if (hash === "#/drawer-lab" && import.meta.env.DEV) {
    return <DrawerLab />;
  }
  // Dev-only query reading-pane timeline review surface. DEV only.
  if (hash === "#/reading-pane-lab" && import.meta.env.DEV) {
    return <ReadingPaneLab />;
  }
  // Dev-only SidebarShell chrome review surface (no login) — rail + top strip + breadcrumb + the
  // Queries context stub around a placeholder well. TEMP: remove when the shell migration lands.
  if (hash === "#/shell-lab" && import.meta.env.DEV) {
    return <ShellLab />;
  }
  // Boot: while Firebase Auth is still resolving the session, show a neutral splash — never a
  // landing/auth view. Stops the old "calmer place to query" landing flashing on a hard refresh.
  // ── LANDING-ONLY (production, queryhawk.net): the public site and nothing else. Ahead of the
  // boot splash and the auth check, so no visitor ever sees a sign-in screen, not even for a frame.
  if (LANDING_ONLY) {
    return <LandingOnlySite path={path} hash={hash} onNavigate={handleNavigate} />;
  }

  if (!authReady) {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "#F5F0EA",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span
          style={{
            fontFamily: '"Playfair Display", Georgia, serif',
            fontSize: 22,
            letterSpacing: "-0.01em",
            color: "#7c3a2a",
            opacity: 0.45,
          }}
        >
          QueryHawk
        </span>
      </div>
    );
  }

  // ── Marketing tier (public): "/", "/pricing", "/terms" and "/privacy" render for EVERYONE. A
  // signed-in user is never auto-redirected away from the landing — their nav shows
  // "Open dashboard" instead.
  // The pre-auth hashes stay the auth transport on these routes (#/login · #/signin → sign-in,
  // #/signup → create account — the holding page's existing links keep working); once auth
  // completes while a hash is set, the journey finishes in the workspace.
  const tier = tierForPath(path);
  if (tier === "marketing") {
    const authHash =
      hash === "#/login" || hash === "#/signin" ? "login"
      : hash === "#/signup" ? "signup"
      : null;
    if (authHash) {
      if (!currentUser) return <Auth initialMode={authHash} />;
      return <Navigate to="/dashboard" replace />; // auth just completed (or a stale link) → workspace
    }
    return (
      <MarketingShell user={currentUser} onNavigate={handleNavigate} path={path}>
        <MarketingPage path={path} onNavigate={handleNavigate} />
      </MarketingShell>
    );
  }

  /* Non-workspace v1, Phase 7: the Help centre is readable signed out, in the public shell (someone who cannot sign in
     can still reach the help). Signed in, it stays a workspace page in the app shell below. */
  if (!currentUser && readableSignedOut(path)) {
    return (
      <MarketingShell user={null} onNavigate={handleNavigate} path={path}>
        <HelpCentre />
      </MarketingShell>
    );
  }

  // Logged-out front door for the app tiers. As a founding-members acquisition page the screen
  // defaults to Create account; an explicit #/login (or #/signin) deep link opens it in sign-in
  // mode instead. (Deep links keep their URL until sign-in — unchanged behaviour.)
  if (!currentUser) {
    if (hash === "#/login" || hash === "#/signin") return <Auth initialMode="login" />;
    return <Auth initialMode="signup" />;
  }

  const freshSignupFlag = sessionStorage.getItem("scriptally_new_signup") === "true";
  if (currentUser.onboardingComplete === false || freshSignupFlag) {
    return (
      <Onboarding
        onComplete={async () => {
          sessionStorage.removeItem("scriptally_new_signup");
          try {
            await updateUserProfile({ onboardingComplete: true });
          } catch (e) {
            console.error("Failed to persist onboardingComplete:", e);
          }
          // Some branch exits land somewhere specific (e.g. A3b "Save & explore agents" → the
          // agent database) rather than the default dashboard.
          const dest = sessionStorage.getItem("scriptally_post_onboarding_tab");
          if (dest) {
            sessionStorage.removeItem("scriptally_post_onboarding_tab");
            handleNavigate(dest);
          }
        }}
      />
    );
  }

  // (The focus tier is RETIRED — capsule fixes P5: /account, /plans and /help are workspace
  // routes now, rendered in the one capsule shell below. FocusShell is deleted; the shell
  // census is capsule (signed-in) · marketing (logged-out) · onboarding-outside.)

  /* Settings resolves to a SECTION, so the bare `/account` and any unrecognised `/account/*` are
     replaced with the first section rather than rendered. This sits ABOVE the unknown-path guard
     deliberately: `/account/nonsense` is not a workspace path, so the guard below would send it
     to the dashboard — landing a mistyped settings link on the wrong page entirely instead of on
     the section list. `replace`, so Back leaves settings rather than bouncing off the redirect. */
  const accountRedirect = accountRedirectFor(path);
  /* Phone app v2 Part 8B: on a phone the bare `/account` is the Settings index (SettingsRoute), not a redirect */
  const phoneAccountIndex = path === "/account" && typeof window !== "undefined" && !!window.matchMedia?.("(max-width: 767.98px)").matches;
  if (accountRedirect && !phoneAccountIndex) return <Navigate to={accountRedirect} replace />;

  /* Corkboard v1: `/todo/noteboard` is the Corkboard's OLD address (and, since 29 Oct, `/todo/calendar` the retired
     Calendar page's, which lands on the To-do list). It sits above the unknown-path guard for
     the same reason the settings redirect does — the retired path is no longer a workspace path, so the guard
     would send a bookmark to the dashboard. The query string and hash travel with it (`?q=` deep links). */
  const todoRedirect = todoRedirectFor(path, location.search, location.hash);
  if (todoRedirect) return <Navigate to={todoRedirect} replace />;
  /* Submission packages v26: /manuscripts/packages moved to /queries/packages — above the guard, same reason */
  const packagesRedirect = packagesRedirectFor(path, location.search, location.hash);
  if (packagesRedirect) return <Navigate to={packagesRedirect} replace />;
  /* Phone last screens v1, 4B: below 768px the desktop-only Packages, Comps and Versions addresses land
     on the phone Manuscript page at their section (PhoneSectionLanding scrolls there and opens a
     `?pkg=`/`?version=` item). Read like Part 8B's account index above, without a hook, because this
     sits among early returns. `replace`, so the back gesture returns to wherever the link was opened. */
  const isPhoneNow = typeof window !== "undefined" && !!window.matchMedia?.("(max-width: 767.98px)").matches;
  /* Phone app v5: the dock is Today · To do · Materials · Profile. Below 768px `/queries` and `/agents` land on Today
     on that tab (their full lists are pushed), and packages, letters, versions and comps land on Materials on theirs;
     a deep link that names one thing keeps going where it went (lib/phoneV5). At 768px and up the two new addresses
     (`/queries/all`, `/materials`) send a computer where it went before they existed. */
  const v5Redirect = isPhoneNow ? phoneV5Redirect(path, location.search, location.hash) : desktopV5Redirect(path, location.search);
  if (v5Redirect) return <Navigate to={v5Redirect} replace />;
  /* Materials shelves v1 (11 Dec; brief 2): on a computer, the three pages the Materials page replaced — Query letters,
     Synopses, Comparable titles — land on its shelf, with their query string (`?syn=` opens that synopsis there; `?new=1`
     becomes `?new={shelf}`, the shelf's add journey). The phone's addresses are untouched (phoneV5Redirect above). */
  const libraryRedirect = isPhoneNow ? null : libraryRedirectFor(path, location.search);
  if (libraryRedirect) return <Navigate to={libraryRedirect} replace />;
  const phoneSection = isPhoneNow ? phoneSectionFor(path) : null;
  if (phoneSection) return <Navigate to={`/manuscripts${location.search}#${phoneSection}`} replace />;
  /* (Phone app v3 sent `/todo` to Today and `/materials/letters` to the book page on a phone. Phone app v5: To do is a
     dock tab again, and the letters are Materials' Letters tab — phoneV5Redirect above.) */

  // Any unknown path lands on the dashboard. All the early returns above (dev labs, marketing,
  // auth, onboarding, focus) run first, so a logged-out deep link keeps its URL until sign-in.
  /* An invite link or a sign-in link opened by someone already signed in has done its job: go to the Dashboard. */
  if (path.startsWith(JOIN_PREFIX) || path === SIGNIN_LINK_PATH) return <Navigate to="/dashboard" replace />;
  /* Non-workspace v1, Phase 1 (getting-in-v1.html, screen 6): an unknown address says so, in the app's shell, instead
     of silently landing on the Dashboard — a mistyped or out-of-date link used to look like the app ignoring you. */
  if (!WORKSPACE_PATHS.has(routeBase(path))) {
    return (
      <AppShell
        routeKey="not-found" onNavigate={handleNavigate} searchQuery={searchQuery} setSearchQuery={setSearchQuery}
        theme={currentUser?.queriesTheme === "bold" || currentUser?.queriesTheme === "editorial" ? currentUser.queriesTheme : "cappuccino"}
      >
        <StagePage name="not-found" active>
          <NotFoundCard onNavigate={handleNavigate} />
        </StagePage>
      </AppShell>
    );
  }

  // ── WHICH SHELL (app-shell pack, Phase 5) — ONE mapping, in one place (lib/shellForRoute).
  // An unmapped route throws in DEVELOPMENT and falls back to the workspace shell in production:
  // a silent default is how a page ends up in the wrong chrome for a month, but a throw in
  // production is worse than wrong chrome.
  /* ⚠️ THE TOP-NAV BRANCH IS GONE, AND THE COMPONENT IS NOT (Amendment 1, G4). Every signed-in
     route renders in the workspace shell now — with Dashboard on the top-nav shell, going home
     swapped the entire chrome: sidebar gone, nav relocated, ground recoloured. That is a jarring
     loss of wayfinding on the most-visited page in the app.

     `TopNavShell`, `TopNavHost` and `TopNavPanelData` are intact and unmounted, PARKED for the
     public marketing site where the morphing mega nav becomes the logged-out header. No
     marketing work in this pack — this is the seam it comes back through. */

  // Queries subpage-equivalent, read from the URL: ?q=<id> is deep-selection (Queries treats an
  // unrecognised subpage value as a query id, exactly as it did with the old activeSubPage).
  const queriesSub = params.get("q") ?? "Query database";
  /**
   * ⚠️ THE MANUSCRIPTS PAGE'S VIEW, READ HERE BECAUSE `?q=` IS READ HERE. Absent renders the library
   * grid; an id renders that book's dossier. It is a URL param rather than page state so that the
   * shell's switcher and the sidebar's `Manuscripts` item can reach it — the grid had no route back
   * once a book was opened, because nothing outside the page could clear the state that decided it.
   *
   * ⚠️ THIS IS VIEW, NOT SCOPE. `scriptally_active_manuscript_id` remains the section-wide pointer
   * packages, comps and analytics read; the two are different facts and stay on different channels.
   */
  const manuscriptView = params.get("m");
  /* The shell's four Queries children are ONE hub under four filters (shell-rebuild pack,
     Phase 3). Parsed here beside `?q=` because this is already where the hub's params are read;
     an unknown value falls back to "all" rather than filtering to an empty list, which would
     read as "you have no queries" — the worst lie this page could tell. */
  const queriesStatus = parseStatusFilter(params.get(QUERIES_STATUS_PARAM));
  /**
   * ⚠️ `?q=` IS THE WHOLE ROUTE MODEL NOW. Query Centre is a list and a record: the grid is the page,
   * and a query id opens that record. `?view=detail` is gone — a mode with nothing selected was a
   * state with no content, and the tab that selected it is deleted with it. Deep links from To-do,
   * Calendar and Noteboard already carry `?q=<id>` and are unchanged.
   *
   * ⚠️ IT IS COMPUTED HERE RATHER THAN IN THE PAGE because Queries reads its params as PROPS: the
   * page renders inside the router and its specs do not mount one, so a `useLocation` in there would
   * make every existing Queries spec depend on a provider it has never needed.
   */
  const queriesView: "cards" | "detail" = params.has("q") ? "detail" : "cards";
  const queriesAnalytics = path === "/queries/analytics";
  /* Responses v2 — the third Queries tab; like Analytics it is its own slot, and the Query Centre stands aside */
  const queriesResponses = path === "/queries/responses";
  /* Submission packages v26 — the packages page is a Queries slot of its own, like Analytics */
  const queriesPackages = path === PACKAGES_PATH;
  const todoPage = todoPageForPath(path);
  const agentsDiscover = path === "/agents/discover";
  /* Materials overview v1 (4 Dec): bare `/materials` on a computer is the Overview; on a phone it stays the dock's
     Materials tab (MaterialsRoute, in the "materials" stage below) */
  const materialsOverview = routeBase(path) === "/materials" && !isPhoneNow;
  /* Materials shelves v1 (11 Dec): the Materials page — four shelves — on a computer; on a phone `/materials/*` stays the
     dock's Materials tab */
  const materialsLibrary = path === LIBRARY_PATH && !isPhoneNow;
  const manuscriptsVersions = path === "/manuscripts/versions";

  return (
    <div className="text-[#3a1c14] selection:bg-[#7c3a2a]/20 selection:text-[#3a1c14] selection:font-bold">
      <PhoneSectionLanding active={isPhoneNow} />
      <PhoneMaterialsHost active={isPhoneNow} />
      {/* Global AppShell: persistent left rail + the stage (the app's scroll container); pages
          render inside as persistent StagePage slots. EditQueryHost mounts the single Edit Query
          drawer as an app-level overlay (useOpenEditQuery — no route change, scroll preserved);
          agents open in the agent card, mounted below beside the query drawer. */}
      <EditQueryHost onSavedToast={(msg) => setSuccessToast(msg)}>
      <AppShell
        routeKey={routeKey}
        onNavigate={handleNavigate}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        theme={currentUser?.queriesTheme === "bold" || currentUser?.queriesTheme === "editorial" ? currentUser.queriesTheme : "cappuccino"}
      >
        {/* The four main pages stay MOUNTED across navigation (display toggling) so page-local
            state — Queries filters/sort/selection above all — survives leaving and returning. */}
        {/* ⚠️ `flow` AGAIN (stages 2–3, 17 Sep). The dashboard was a one-screen page — a `fill` slot
            paired with `fit` on the work wrapper, so it took exactly the space under the bar and
            never scrolled. Nick dropped that lock: the page now grows with its rows and the stage
            scrolls it, so the slot is a plain block and the route is off `fit` in AppShell. */}
        <StagePage name="dashboard" active={routeKey === "dashboard"}>
          <Dashboard
            onNavigate={handleNavigate}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
          />
        </StagePage>

        {/* The Queries desk owns its internal scroll (no page scrollbar). F12: the page renders
            its OWN chrome (F12Page — its own crumb header + centred --maxw column), so the slot has
            no contentVariant cap; the .t-f12 root paints the oat ground edge-to-edge. */}
        <StagePage name="queries" active={routeKey === "queries" && !queriesAnalytics && !queriesResponses && !queriesPackages} layout="fill" clip>
          <Queries searchQuery={searchQuery} onNavigate={handleNavigate} activeSubPage={queriesSub} inShell
            statusFilter={queriesStatus} view={queriesView} idsFilter={params.get("ids")} idsLabel={params.get("from")} viewParam={params.get("view")}
            onSelectView={() => { const n = new URLSearchParams(params); n.delete("view"); n.delete("q"); navigate({ pathname: "/queries", search: n.toString() ? `?${n.toString()}` : "" }); }}
            onOpenQuery={(id) => { const n = new URLSearchParams(params); n.set("q", id); n.delete("view"); navigate({ pathname: "/queries", search: `?${n.toString()}` }); }}
            createSeed={createQuerySeed} onCreateSeedConsumed={() => setCreateQuerySeed(null)}
            routeActive={routeKey === "queries" && !queriesAnalytics && !queriesResponses && !queriesPackages} />
        </StagePage>

        {/* Amendment 1 (H3) — Analytics is a real destination so the nav carries no dead link.
            The page itself is a placeholder and says so; TODO(analytics-page). */}
        {/* ⚠️ NO `contentVariant` (header spec §1). The ultrawide caps — `work` 1600 and
            `read` 1200 — are retired for every grid page: they sit on the route SLOT, an
            ancestor of the page, so they capped the header, the toolbar and the scroller
            together and centred the lot. Measured at 2400px against the built stylesheet:
            Contact list (no variant) 2400, Discover (`work`) 1600, Manuscripts (`read`)
            1200 — four width regimes across six pages that share two tokens. */}
        {/* ⚠️ `layout="fill"`, AND IT WAS `flow` UNTIL THE PAGE HAD CONTENT IN IT. A flow slot is a
            plain block, so `.qa-wrap`'s `height: 100%` resolved against a content-sized parent and
            the grid took its content's height instead of the row's. That is invisible while the
            page is short — measured empty at 1600×900: grid 439px, row 3 the scroller, page
            scroll 0, all correct — and inverts the moment it is not. Measured again with 3000px of
            content injected: `.qa-wrap` 3469px, row 3's own scrollable range ZERO, and the shell's
            `.ws-wbody` absorbing 2659px, which scrolls the pinned plate away with the content.
            `fill` gives the slot `flex: 1; min-height: 0`, so it takes the REMAINING height of the
            fixed-viewport work wrapper and the chain resolves. Same fault as `.tpl-cols` and
            `.f12-body`; same tell — a page that scrolls where its spec says its rows do. */}
        <StagePage name="analytics" active={queriesAnalytics} layout="fill" clip>
          <AnalyticsRoute onNavigate={handleNavigate} />
        </StagePage>

        {/* Responses v2 (15 Oct) — every agent answer for the book in scope. A flowing page in the shared grid. */}
        <StagePage name="packages" active={queriesPackages} layout="fill" clip>
          <MaterialsLock page="packages" desktop={!isPhoneNow}><PackagesRoute active={queriesPackages} onNavigate={handleNavigate} /></MaterialsLock>
        </StagePage>
        <StagePage name="responses" active={queriesResponses} layout="fill" clip>
          <ResponsesRoute onNavigate={handleNavigate} routeActive={queriesResponses} />
        </StagePage>

        {/* THE TO-DO WORKSPACE — four routes under one routeKey (To-do workspace pack, Phase 1).
            The list page owns its internal scroll like the Queries desk and stays mounted so its
            mode/filter/selection survive; the other three are ordinary flow pages. */}
        {/* Tasks overview v1: on a phone `/todo/overview` is the dock's To do, as `/todo` is (nothing below 768px changes) */}
        <StagePage name="todo" active={routeKey === "todo" && (todoPage === "list" || (todoPage === "overview" && isPhoneNow))} layout="fillColumn" clip>
          {/* To-do list v5: the tray and the desk on a desktop, the v2 page on a phone (TodoRoute chooses) */}
          <TodoRoute onNavigate={handleNavigate} />
        </StagePage>

        {/* ⚠️ THE TASKS SLOTS ARE IDENTICAL — `layout="fillColumn" clip`, no contentVariant
            (tasks-audit addendum, hardened on Nick's call: align the rest to the BOARD's width).
            The first fix removed the leftover read caps; the second removed the LAST slot-level
            difference — the board scrolled inside its own .tdb-wrap (fill) while the others
            scrolled the stage (flow), leaving the chassis with different scrollers and different
            available widths to centre in. One slot shape, one scroller, one column: the pages
            cannot diverge on either axis because nothing about their mounting differs at all.
            (Today's slot went with its page — tasks-consolidation P1.) */}

        {/* Calendar retired (29 Oct): its slot went with the page. `/todo/calendar` now redirects to `/todo`
            (TODO_RETIRED_PATHS); the To-do list keeps its own calendar card and slide-out drawer. */}

        {/* Tasks overview v1 (11 Dec): "what's on my plate?" — the Tasks section's landing page on a computer */}
        <StagePage name="todo-overview" active={routeKey === "todo" && todoPage === "overview" && !isPhoneNow} layout="fillColumn" clip>
          <TasksOverviewRoute active={routeKey === "todo" && todoPage === "overview" && !isPhoneNow} />
        </StagePage>

        {/* tasks-pages P4: the Noteboard is REAL — the placeholder era ends for good. */}
        <StagePage name="corkboard" active={routeKey === "todo" && todoPage === "noteboard"} layout="fillColumn" clip>
          <NoteboardRoute onNavigate={handleNavigate} onNavigatePath={(p) => navigate(p)} />
        </StagePage>

        {/* The agents slot is SPLIT (F12): Discover keeps the capped work column;
            the Contact List page renders the F12 shell (its own chrome), so its slot is bare. */}
        {/* ⚠️ NO `contentVariant` (header spec §1). The ultrawide caps — `work` 1600 and
            `read` 1200 — are retired for every grid page: they sit on the route SLOT, an
            ancestor of the page, so they capped the header, the toolbar and the scroller
            together and centred the lot. Measured at 2400px against the built stylesheet:
            Contact list (no variant) 2400, Discover (`work`) 1600, Manuscripts (`read`)
            1200 — four width regimes across six pages that share two tokens. */}
        <StagePage name="discover" active={routeKey === "agents" && agentsDiscover} layout="fillColumn">
          <MaterialsLock page="scout"><DiscoverRoute onNavigate={handleNavigate} /></MaterialsLock>
        </StagePage>
        <StagePage name="agents" active={routeKey === "agents" && !agentsDiscover} layout="fill" clip>
          <AgentsRoute searchQuery={searchQuery} onNavigate={handleNavigate} active={routeKey === "agents" && !agentsDiscover} />
        </StagePage>

        {/* ⚠️ NO `contentVariant` (header spec §1). The ultrawide caps — `work` 1600 and
            `read` 1200 — are retired for every grid page: they sit on the route SLOT, an
            ancestor of the page, so they capped the header, the toolbar and the scroller
            together and centred the lot. Measured at 2400px against the built stylesheet:
            Contact list (no variant) 2400, Discover (`work`) 1600, Manuscripts (`read`)
            1200 — four width regimes across six pages that share two tokens. */}
        {/* Materials shelves v1 (11 Dec): /manuscripts/comps is no longer drawn here — a computer's goes to the Materials
            page's Comparable titles shelf, a phone's to its Materials tab (both redirect above). ComparableTitlesPage
            stays in the tree and draws that shelf. */}
        <StagePage name={manuscriptsVersions ? "versions" : "manuscripts"} active={routeKey === "manuscripts"} layout="fill">
          {
            /* Manuscripts v12 (25 Sep): the route renders `ManuscriptPage` — one manuscript. `AllManuscripts` is a
               locked file and stays in the tree, unrouted.
               ⚠️ MANUSCRIPT v30 (11 Dec): /manuscripts and /manuscripts/versions are the SAME element here — the
               Manuscript page's two views (The book, Versions) — so switching between them never remounts the page,
               its header or its switch. Versions (VersionsV2Page) renders inside it, `embedded`. */
            <ManuscriptRoute
              onNavigate={handleNavigate}
              openId={manuscriptView}
              view={manuscriptsVersions ? "versions" : "book"}
              active={routeKey === "manuscripts"}
            />
          }
        </StagePage>

        {/* Sidebar materials v1 (6 Nov) — the Materials section's own route. Query letters is a placeholder until the
            Query letters pack; Comparable titles and Submission packages keep their old addresses. */}
        {/* Phone app v5: below 768px `/materials` is the dock's Materials tab (MaterialsRoute chooses by width) */}
        {/* Materials shelves v1 (11 Dec): on a computer this slot draws nothing now — /materials/letters and
            /materials/synopses redirect to the Materials page's shelves, which are QueryLettersPage and SynopsesPage in
            shelf mode (one instance each: SynopsesPage's packages model runs a one-time migration that must not run
            twice, and a second letters page would double its listeners and ids). Below 768px it is still the phone's
            Materials tab: MaterialsRoute draws MaterialsV5 there and never its children, which are unchanged. */}
        <StagePage name="materials" active={routeKey === "materials" && !materialsOverview && !materialsLibrary}>
          {isPhoneNow ? <MaterialsRoute><MaterialsLock page="letters"><QueryLettersPage active={routeKey === "materials"} /></MaterialsLock></MaterialsRoute> : null}
        </StagePage>
        {/* Materials shelves v1 (11 Dec; design-refs/materials-four-tabs-v1, brief 2): the Materials page, four shelves */}
        <StagePage name="materials-library" active={materialsLibrary}>
          <MaterialsLock page="library" desktop={!isPhoneNow}><MaterialsLibraryPage active={materialsLibrary} onNavigate={handleNavigate} /></MaterialsLock>
        </StagePage>
        {/* Materials overview v1 (4 Dec; design-refs/materials-overview-v1.html): the section's index on a computer.
            The same gate as the pages it leads to (read-only on Free). */}
        <StagePage name="materials-overview" active={materialsOverview}>
          <MaterialsLock page="overview" desktop={!isPhoneNow}><MaterialsOverviewPage active={materialsOverview} onNavigate={handleNavigate} /></MaterialsLock>
        </StagePage>

        {/* Secondary pages mount on demand (same lifecycle as the old conditional render).
            /account, /plans and /help are BACK in this shell (capsule fixes P5 — the focus
            tier is retired); only /pricing stays out, on the marketing tier. */}
        {/* ⚠️ SETTINGS IS `fill` AND OWNS ITS OWN COLUMN — no `.sv2-focuscol`. That wrapper is a
            860px flowing block, which does two things settings cannot have: it caps the width
            below what a rail plus a 660px comparison needs, and it gives the page no height, so
            the STAGE scrolls rather than the settings plane. `fill` hands down flex:1/min-height:0
            and `.acct-page` continues the chain. /plans and /help keep the wrapper unchanged. */}
        {routeKey === "account" && (
          <StagePage name="account" active layout="fill">
            <SettingsRoute path={path} section={accountSectionForPath(path) ?? "profile"} onNavigate={handleNavigate} />
          </StagePage>
        )}
        {/* Your notes v1 (9 Nov) — the founding writer's notes. Mounted on demand: its read of the writer's notes and a
            note's thread run only while the page is open. */}
        {routeKey === "your-notes" && (
          <StagePage name="your-notes" active>
            <YourNotesPage active />
          </StagePage>
        )}
        {/* Phone app v3 — You: a phone tab; a computer is sent to the dashboard (YouRoute) */}
        {routeKey === "you" && (
          <StagePage name="you" active>
            <YouRoute />
          </StagePage>
        )}
        {/* Phone app v2 Part 7D — Streaks & goals: a phone page; a computer is sent to the dashboard (GoalsRoute) */}
        {routeKey === "goals" && (
          <StagePage name="goals" active layout="fill">
            <GoalsRoute />
          </StagePage>
        )}
        {routeKey === "plans" && (
          <StagePage name="plans" active>
            <PlansRoute />
          </StagePage>
        )}
        {routeKey === "help" && (
          <StagePage name="help" active>
            {/* Help Centre v1 — its own column (1120, 40px either side), not the 860px focus column */}
            <HelpRoute path={path} />
          </StagePage>
        )}
        {routeKey === "import" && (
          <StagePage name="import" active><ImportPage onNavigate={handleNavigate} /></StagePage>
        )}

        {/* The legacy site footer ("QueryHawk · The Literary Querying Companion" + Help Centre)
            is RETIRED from the workspace tier — a marketing artefact that had no business on a
            workspace page, and on the taller pages it printed over the content. Help Centre is
            reached from the shell rail. The MARKETING footer (Landing.tsx `.mk-foot`) is a
            separate element and is untouched. */}
      </AppShell>
      </EditQueryHost>

      {/* Crash reporting v1: every drawer and dock outside the pages has its own boundary, so a crash
          in one is a one-line card ("This panel hit a problem.") rather than the whole screen. */}
      <PageBoundary name="panel:add-manuscript" kind="panel" onClose={() => setIsAddManuscriptOpen(false)}>
        <AddManuscriptFocusForm
          isOpen={isAddManuscriptOpen}
          onClose={() => setIsAddManuscriptOpen(false)}
          onSuccessToast={(msg) => setSuccessToast(msg)}
        />
      </PageBoundary>

      {/* Agent card v1 — THE agent card, mounted once for the workspace. Every surface opens it
          through `openAgentCard(…)` / `openNewAgentCard(…)` (lib/agentCardStore). */}
      <PageBoundary name="panel:agent-card" kind="panel" onClose={closeAgentCard}><AgentCardHost /></PageBoundary>

      {/* Query actions v1 — THE query drawer and its undo bar, mounted once for the workspace.
          Every surface opens it through `openQueryDrawer(…)` (lib/queryActions/drawerStore). */}
      {/* v139 §B — the drawer alone sees the practice query, through its own copy of the context */}
      <PageBoundary name="panel:query-drawer" kind="panel" onClose={closeQueryDrawer}>
        <PracticeOverlay><QueryDrawer /></PracticeOverlay>
      </PageBoundary>
      {/* Record a response v2 — THE response journey, mounted once for the workspace: every desktop door's `openResponse`
          (lib/queryPanelStore) opens it over the page on screen. The phone does not mount a listener (its own flow). */}
      <PageBoundary name="panel:record-response" kind="panel" onClose={() => {}}><RespondStagesPanel /></PageBoundary>
      {/* Add an agent v2 — the add journey, opened in place from every desktop door (lib/addAgentStore) */}
      <PageBoundary name="panel:add-agent" kind="panel" onClose={() => {}}><AddAgentPanel /></PageBoundary>
      <PageBoundary name="panel:undo-bar" kind="panel" onClose={hideUndoBar}><UndoBar /></PageBoundary>

      {/* The Pro paste-an-email lane (v1.1): the existing flow, opened from the drawer's picker. */}
      {currentUser && canUse(entitlement, "emailDrop") && (
        <PageBoundary name="panel:paste-email" kind="panel" onClose={() => setIsPasteResponseOpen(false)}>
          <PasteEmailFlow
            isOpen={isPasteResponseOpen}
            onClose={() => setIsPasteResponseOpen(false)}
            onNavigate={handleNavigate}
            onSuccessToast={(msg) => setSuccessToast(msg)}
          />
        </PageBoundary>
      )}

      {/* Toast Notification HUD */}
      <AnimatePresence>
        {successToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            /* ⚠️ `sa-inktoast` (ink shell v1): at ≥768px the toast rises at the bottom centre of the sheet
               as an ink pill (inkShell.css); the utilities below remain its phone position */
            className="sa-inktoast fixed bottom-6 right-6 z-55 bg-stone-900 border border-stone-800 text-[#F8F5F0] rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.15)] p-4 flex items-center gap-3 select-none"
          >
            <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-white shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <p className="text-xs font-bold leading-none">{successToast}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Theme Builder — DEV-only builder tool (localStorage theme tweaking). Hidden in
          the production build so normal users can't reach it; use `npm run dev` to access it.
          Offset upward (bottom 72) so it clears the global help "?" FAB now parked bottom-right. */}
      {import.meta.env.DEV && (
        <button
          onClick={() => setIsBrandStudioOpen(true)}
          className="fixed right-6 z-45 w-12 h-12 rounded-full bg-[#7c3a2a] text-white hover:scale-110 active:scale-95 shadow-[0_4px_16px_rgba(124,58,42,0.3)] hover:shadow-[0_8px_24px_rgba(124,58,42,0.45)] transition-all flex items-center justify-center group"
          style={{ bottom: 72 }}
          title="Builder Branding Room"
          id="builder-brand-floater"
        >
          <Palette className="w-5.5 h-5.5 group-hover:rotate-12 transition-transform" />
        </button>
      )}

      {/* Designer Studio Overlay Modal — DEV-only (the trigger above is dev-gated too). */}
      {import.meta.env.DEV && isBrandStudioOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fade-in" id="brand-studio-modal">
          <div className="bg-white rounded-3xl shadow-2xl border border-stone-200/50 w-full max-w-5xl max-h-[90vh] overflow-y-auto relative animate-fade-in-scale p-1">
            {/* Close trigger button */}
            <button
              onClick={() => setIsBrandStudioOpen(false)}
              className="absolute top-5 right-5 z-55 p-2 text-stone-400 hover:text-stone-900 hover:bg-stone-100 rounded-full transition-all"
              title="Close Design Room"
              id="close-design-room-btn"
            >
              <X className="w-5 h-5" />
            </button>
            <BrandStudio />
          </div>
        </div>
      )}

    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      {/* Dev builds only: `#/throw-lab` forces a render error so the fallback can be measured. */}
      {import.meta.env.MODE !== "production" && <ThrowLab />}
      {/* Crash reporting v1: the dev trigger's probe for the top level, outside every page boundary */}
      {crashProbe("app")}
      <DbProvider>
        <BrandProvider>
          {/* BrowserRouter carries the URL; the dev-lab hashes (#/shell-lab etc.) and the pre-auth
              #/login / #/signin / #/plans deep links read window.location.hash directly and coexist
              with it (a hash is never part of the pathname). */}
          <BrowserRouter>
            <ToastProvider>
              <AppContent />
            </ToastProvider>
          </BrowserRouter>
        </BrandProvider>
      </DbProvider>
    </ErrorBoundary>
  );
}
