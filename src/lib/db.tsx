/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { sendTheWords } from "./requestVoice";
import { latestStepOf } from "./stepOf";
import { freeWriterAid } from "./railReviewAid";
import { MONTHS_SHORT } from "./dates";
import { findExistingAgent } from "./importDuplicates";
import React, { createContext, useCallback, useContext, useMemo, useState, useEffect, useRef } from "react";
import {
  User,
  UserPlan,
  SmartImportUsage,
  Manuscript,
  ManuscriptStatus,
  ManuscriptVersion,
  ComponentType,
  SubmissionPackage,
  type BookVersion,
  Agent,
  SubmissionStatus,
  SubmissionMethod,
  Query,
  QueryStatus,
  type EventKey,
  Activity,
  ActivityType,
  JournalEntry,
  Note,
  StoredNoteColour,
  UserTask,
  TaskStep,
  SurfaceOffset,
  DismissedTask,
  TaskFlag,
  Task,
  CommunityAgent
} from "../types";

import {
  seedManuscripts,
  seedVersions,
  seedPackages,
  seedAgents,
  seedQueries,
  seedActivities,
  seedJournalEntries
} from "./seeds";

import { seedCommunityAgentsIfEmpty, localSeedCommunityAgents } from "./seedCommunityAgents";
import { narratesManuscriptWrite } from "./manuscriptFeed";
import { packagesUnlocked, resolveEntitlement, type Entitlement } from "./entitlements";
import { packageWriteOpen } from "./materialsOpen";
import { manuscriptLimitError } from "./manuscripts";
import { versionAtLogging } from "./versionsV2";

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged
} from "firebase/auth";

import {
  doc,
  setDoc as _setDoc,
  getDoc,
  getDocFromServer,
  updateDoc as _updateDoc,
  deleteDoc as _deleteDoc,
  collection,
  onSnapshot,
  getDocs,
  query as fsQuery,
  where,
  deleteField,
  writeBatch as _writeBatch,
  Timestamp,
  serverTimestamp,
  type DocumentReference
} from "firebase/firestore";

import { tracked, trackWrite } from "./saveSignal";

/* ⚠️ THE WRITE PRIMITIVES ARE INSTRUMENTED AT THE IMPORT BOUNDARY, not at their call sites. The
   bar's status whisper must never claim "saved" while a write is in the air, and this file makes
   roughly a hundred writes — aliasing the four primitives once catches every one of them without
   editing (or missing) a single call. Reads are deliberately NOT tracked: fetching is not saving,
   and a whisper that said "Saving…" while a list loaded would be lying in the other direction.

   `writeBatch` is wrapped by its COMMIT, because a batch is one write when it commits and no
   write at all if it is built and abandoned. */
const setDoc: typeof _setDoc = tracked(_setDoc) as typeof _setDoc;
const updateDoc: typeof _updateDoc = tracked(_updateDoc) as typeof _updateDoc;
const deleteDoc: typeof _deleteDoc = tracked(_deleteDoc as (...a: unknown[]) => Promise<void>) as typeof _deleteDoc;
const writeBatch: typeof _writeBatch = ((...args: Parameters<typeof _writeBatch>) => {
  const batch = _writeBatch(...args);
  const commit = batch.commit.bind(batch);
  batch.commit = () => trackWrite(commit());
  return batch;
}) as typeof _writeBatch;

import { db, auth, app, handleFirestoreError, OperationType } from "./firebase";
/**
 * ⚠️ THE FIRST `firebase/storage` IMPORT IN `src/`. Until this commit the upload fence was ABSENCE
 * — no import, no bucket block, no rules — and several comments cited that absence as the reason
 * the attachments panel rendered empty. Those comments are now wrong wherever they still say it;
 * the fence is `storage.rules`, which is a real control rather than a missing dependency.
 */
import { getStorage, ref as storageRef, uploadBytesResumable, deleteObject, getDownloadURL } from "firebase/storage";
import { Attachment } from "../types";
import { attachmentStoragePath, newAttachmentId } from "./attachments";
import { TodoWriteError, classifyWriteError } from "./todoWrite";
import { deriveQueryFields, getActivityTime, normalizeResultingStatus } from "./queryDerivation";
import { queriesForManuscript, queriesForAgent, activityIdsForQueries, flagIdsForCascade, cascadePlan, chunkArray } from "./cascade";
import { recomputeQuery as recomputeQueryOnline, subcollectionDocToDerivable, monotonicEventTime } from "./recomputeQuery";
import { importedSentDate, seedsOwnHistory, seedSentAtMs } from "./addQueryShape";
import { buildNudgeWrites, reconcileNudge, NUDGE_NESTED_TYPE, type StoredNudge } from "./logNudge";
import { writeActivity, type ActivityInput, type ActivityWriteOpts } from "./activityWrite";
import { recordedNow } from "./recordedAt";
import { createManuscript, updateManuscriptFields } from "./manuscriptWrite";
import { narrate } from "./narrate";
import { agentSubject, agentUpdateActivity, manuscriptChange, manuscriptSubject, removedOf } from "./feedHouse";
import { commitNudge } from "./nudgeWrite";
import { undoNudge as undoNudgeWrite } from "./nudgeUndo";
import { resolveGenre, matchKey } from "./genres";
import { commitAgentEdits, AgentEditPatch, AgentExtraWrite, SaveAgentResult } from "./saveAgentEdits";
import { computeAgentDeadlineWrites } from "./computeAgentDeadlineWrites";
import { computeResponseDeadline } from "./responseDeadline";
/* ⚠️ THE SAME PREDICATE THE PAGE READS. `deleteVersion`'s last check and the material sheet's
   usage line must agree about "does a package hold this", so both go through one function rather
   than each filtering the three slot fields for itself. */
import { packagesUsingVersion, isPackageLocked, LOCKED_PACKAGE_FIELDS, LOCKED_NOTE, LOCKED_WHY, materialsLinkWrites } from "./packageMetrics";
import { contentsChanged } from "./packageEditions";
import { contentWriteAllowed, isVersionSent } from "./versionLock";
import { letterFixed } from "./compUsage";
import { writerExpectedWrite, WRITER_EXPECTED_FIELD, WRITER_EXPECTED_SET_AT_FIELD } from "./expectedDate";
import { withReminderStamp } from "./reminderStamp";
import { AGENT_REPLY_NESTED_TYPE, AGENT_REPLY_TYPE, LEGACY_HOLDING_NESTED_TYPE, readNestedReply, replyDayIso, buildAgentReplyWrites, entryDatesFor, latestFeedReplies, isAgentReplyFeed, REPLY_DATE_FIELD, REPLY_KIND_FIELD, type AgentReplyInput, type ReplyKind } from "./agentReply";
/* §1 (provenance pack) — the one-time move of the expected date into the field that names its owner. */
import { planExpectedDateMigration, type MigrationQuery } from "./expectedDate";
import { planSampleRetirement, retirementReport } from "./retireSamples";
import { nrmnFor, replyTask } from "./taskPrecedence";
import { expectedFor } from "./qcSummary";
/* §3 — the suggestion's wording and its suppression both need these: `scheduledReminder` is the
   same predicate the tracker's ghost rung uses, and `elapsedPhrase` is the app's one scaled figure. */
import { scheduledReminder } from "./nudgeState";
import { elapsedPhrase, daysBetween } from "./elapsed";
import { TaskFlagKey, taskFlagId, flagKeyForTask, flagMatchesTask, isFlagSuppressing, buildTaskFlagFromDismissed, oldMuteKeys, subjectChange, MUTED_UNTIL } from "./taskFlags";
import { homeCountrySeed } from "./territory";
import { queriesMissingMaterials, isBulkMaterialsGap, MATERIALS_BULK_RECORD_ID, materialsSetAside, bulkToPerQuery } from "./queryMaterialsGap";
import { agentPrimary } from "./agentDisplay";
import { contactPrefsOf } from "./contactPrefs";
import { agentTaskNeeds, taskSurvivesMute } from "./todoHousekeeping";
import { buildOfferDecisionWrites, OfferDecision } from "./offerDecision";
import { stageTasksFor } from "./stageTasks";
import { applyUserPaths, type UserPaths } from "./userPaths";
import { noteFirstWin } from "./firstWin";
import { activeManuscriptOf, eventPath, logEvent } from "./events";
import { manuscriptComps } from "./comps";
import { isFirstAgentWin, isFirstQueryWin, winCopy } from "./dashFirstVisit";
import { identifyForErrors } from "./sentry";
import { isNotInvited, NotInvitedError } from "./notInvited";
import { distinctOf, indexDistinct, indexQueries, twicePairs, type FeedRow } from "./requestPictures";
import { TWICE_TASK } from "./requestPicture";
import { TIDY_SUB, tidyTitle } from "./requestVoice";
import { HEAL_MARKER_PATH, HEAL_VERSION, healMarkerOf, runRequestHeal } from "./requestHeal";

// Connection validation test on boot as requested by skill
async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration; offline mode triggered.");
    }
  }
}
testConnection();

/**
 * DEV-ONLY REVIEW AID (overnight fixes v1, Part 2): `window.__SA_LF = { fail: ["queries"], mutate?: "emptyonerror" }`
 * makes a collection listener take its error path instead of subscribing, so the LF locks can show a failed read on
 * the emulator. `mutate: "emptyonerror"` is the lock's named mutation: the old behaviour, where an error drew an empty
 * list. Read at subscribe time, so "Try again" after the fault is lifted subscribes for real. Each caller gates on
 * `import.meta.env.MODE !== "production"` at the call site, so a production build never reaches this.
 */
type ForcedRead = "queries" | "agents" | "manuscripts";
function forcedReadFault(name: ForcedRead): null | { mutate: boolean } {
  if (typeof window === "undefined") return null;
  const aid = (window as unknown as { __SA_LF?: { fail?: readonly string[]; mutate?: string } }).__SA_LF;
  if (!aid?.fail?.includes(name)) return null;
  return { mutate: aid.mutate === "emptyonerror" };
}

/**
 * Single source of truth for the MATERIALS_SENT activity description. Used by both
 * updateQueryStatus (sequence skips + direct change) and recordMaterialsSent so the timeline
 * wording can never diverge. A resubmission reads "Revised manuscript (v2) resubmitted to …".
 */
function materialsSentDescription(
  targetStatus: QueryStatus,
  agent: { name?: string; agency?: string } | undefined,
  opts?: { resubmit?: boolean; round?: number }
): string {
  const name = agent?.name || "the agent";
  const agency = agent?.agency || "agency";
  if (opts?.resubmit) {
    return `Revised manuscript (v${opts.round ?? 2}) resubmitted to ${name} at ${agency}`;
  }
  if (targetStatus === QueryStatus.PARTIAL_SENT) {
    return `Partial manuscript sent to ${name} at ${agency}`;
  }
  return `Full manuscript sent to ${name} at ${agency}`;
}

/**
 * Human-readable note for a status-reconstruction log entry — used when seeding the per-query
 * log for an advanced-status import (addQuery) and when healing a query with an empty
 * authoritative log (backfill). The note is display text only; derivation reads the stamped
 * `resultingStatus`, never this string.
 */
function statusReconstructionNote(status: QueryStatus): string {
  switch (status) {
    case QueryStatus.PARTIAL_REQUESTED: return "Partial manuscript requested";
    case QueryStatus.PARTIAL_SENT:      return "Partial manuscript sent";
    case QueryStatus.FULL_REQUESTED:    return "Full manuscript requested";
    case QueryStatus.FULL_SENT:         return "Full manuscript sent";
    case QueryStatus.REVISE_RESUBMIT:   return "Revise & resubmit requested";
    case QueryStatus.OFFER:             return "Offer of representation received";
    case QueryStatus.REJECTED:          return "Rejection received";
    case QueryStatus.WITHDRAWN:         return "Query withdrawn";
    case QueryStatus.NO_RESPONSE:       return "Query closed — no response";
    default:                            return "Query sent";
  }
}

function formatHumanDate(dateInput: string | Date | undefined): string {
  if (!dateInput) return "unknown date";
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return "unknown date";
  
  const day = d.getDate();
  const months = MONTHS_SHORT;
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * What a caller is asking `dismissTask` to do.
 *
 * ⚠️ `"lift"` IS THE INVERSE, AND IT IS A MEMBER RATHER THAN A CONVENTION. Every dismiss and
 * snooze on the To-do surfaces flashes an Undo, and before this existed those undos passed
 * `("fixed snooze", 0)` — a nearest neighbour that resolved to "keep the existing snooze". A type
 * that cannot express a choice the UI offers is the wrong type; see `dismissTask` for the measure.
 */
/** To-do nudge or close v1 · Phase 4 — no "permanent": nothing mutes a task for ever */
export type DismissType = "fixed snooze" | "custom date" | "lift";

/** Query actions v1 — additive options for `addQuery`: the seed's event key and its details line. */
export interface AddQueryOpts {
  eventKey?: EventKey;
  details?: string;
  /**
   * Stamp the attached package's `firstSentAt` when it has none — the same lock `setQueryPackage`
   * sets for the pane (packages-journey §A2, 28 Sep). ⚠️ ONE-WAY UNDER TODAY'S PACKAGE RULES: an
   * undo of the log cannot lift it. Nick's ruling: stamp now; Part B, which owns package rules,
   * lets an undo lift a stamp no query still points at.
   */
  stampPackage?: boolean;
  /**
   * The query arrives by import (import fixes, 10 Oct). No sent date is defaulted to now and no
   * history is seeded here: the import writes the history itself, with the file's own dates. See
   * `addQueryShape.ts` for what the "now" steps did to an imported query.
   */
  imported?: boolean;
}

interface DbContextType {
  currentUser: User | null;
  smartImportUsage: SmartImportUsage | null;
  /** Plan rules v1 — what this account has: founding flag, then plan, then the 14-day trial (lib/entitlements). */
  entitlement: Entitlement;
  authReady: boolean;
  collectionsReady: boolean;
  /** ADDITIVE (To-do load v1, Phase B1): the To-do list's own "loaded" — true once the task list has been computed with
   *  every read it is computed from in hand (manuscripts, agents and queries — `collectionsReady` — plus the activity
   *  feed, the writer's own tasks and the task flags). `collectionsReady` can be true a render before the tasks exist
   *  (they are computed in an effect from those collections), and own tasks and flags were never part of it.
   *  Optional so test contexts need not carry it: absent, a page reads `collectionsReady` as before. */
  tasksReady?: boolean;
  /** ADDITIVE (To-do load v1): the own-tasks or task-flags listener errored (Firestore ends a listener on its error) */
  tasksReadFailed?: boolean;
  /** ADDITIVE (Contact list principles v1): how the agents listener stands — "failed" once it errored (the listener is
   *  dead: Firestore ends a listener on its error), "retrying" while `retryAgents` waits for its first loaded snapshot.
   *  Optional so the page sandboxes and test contexts need not carry it (absent reads as "ok"). */
  agentsRead?: "ok" | "failed" | "retrying";
  /** re-subscribe the agents listener after it failed (the Contact list's "Try again") */
  retryAgents?: () => void;
  /** ADDITIVE (overnight fixes v1, Part 2): the queries and manuscripts listeners, as `agentsRead` — a failed read never
   *  resolves to an empty list a page could take for a blank account. Absent reads as "ok". */
  queriesRead?: "ok" | "failed" | "retrying";
  manuscriptsRead?: "ok" | "failed" | "retrying";
  /** re-subscribe every collection listener that failed (the error's "Try again") */
  retryReads?: () => void;
  /** ADDITIVE (Query Centre v11): the global activity feed has delivered — or failed, or the net fired. */
  activitiesReady: boolean;
  /** ADDITIVE (Materials overview v3.1): every read the Materials overview is drawn from — manuscripts, agents,
   *  queries, versions, packages and the activity feed — has delivered a loaded snapshot, or errored. Unlike
   *  `collectionsReady`, the 6s safety net never sets it: the net's empty arrays drew Day one ("Example", "No queries
   *  yet", "None yet") over a real account whose reads were still in flight. Optional so test contexts need not carry
   *  it: absent, a page reads `collectionsReady`. */
  materialsReady?: boolean;
  manuscripts: Manuscript[];
  versions: ManuscriptVersion[];
  packages: SubmissionPackage[];
  agents: Agent[];
  communityAgents: CommunityAgent[];
  /** ADDITIVE (Discover v1): the community catalogue read has answered — with the catalogue, or with the local seed
   *  fallback. Optional so a page smoke's hand-made context need not state it; absent reads as answered. */
  communityAgentsReady?: boolean;
  queries: Query[];
  activities: Activity[];
  journalEntries: JournalEntry[];
  notes: Note[];
  dismissedTasks: DismissedTask[];
  // The user's stance on derived tasks (snooze/commit/skip/resolve). Absorbs dismissedTasks.
  taskFlags: TaskFlag[];
  upsertTaskFlag: (key: TaskFlagKey, patch: { snoozedUntil?: string | null; committedDate?: string | null; skippedAt?: string | null; resolvedAt?: string | null; bumpSnooze?: boolean; unbumpSnooze?: boolean }) => Promise<void>;
  snoozeTaskFlag: (key: TaskFlagKey, days: number) => Promise<void>;
  resolveTaskFlag: (key: TaskFlagKey) => Promise<void>;
  migrateDismissedTasks: () => Promise<number>;
  tasks: Task[];
  /** v5.1 §I.5 — `tasks` before the rule mutes (`mutedTaskRules`) are applied: what a switched-off rule would raise */
  tasksIgnoringMutes: Task[];
  /** To-do nudge or close v1 · Phase 6 — every derived task before the writer's stances (snoozed, set aside) and the rule
   *  mutes: a figure about QUERIES (Analytics' "past nudge date") reads this, so setting a task aside never changes it */
  tasksDerived: Task[];
  /** v5.1 §I.4 — a flag put back exactly as it was (whole, or absent) */
  restoreTaskFlag: (id: string, flag: TaskFlag | null) => Promise<void>;
  login: (email: string, password?: string) => Promise<boolean>;
  signup: (name: string, email: string, password?: string) => Promise<boolean>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  // ⚠️ NO upgradeToPro / downgradeToFree, DELIBERATELY. They wrote `plan` straight from the
  // browser, and `plan` is no longer in the rules' user-update allowlist — so re-adding them
  // would produce a silent permission denial rather than an upgrade. A plan change is a billing
  // event and needs a server with a payment processor behind it.

  // Manuscript Actions
  addManuscript: (m: Omit<Manuscript, "id" | "userId" | "statusChangedDate"> & { id?: string }, bypassLimits?: boolean) => Promise<{ success: boolean; error?: string; id?: string }>;
  updateManuscript: (id: string, fields: Partial<Manuscript>) => Promise<void>;
  /**
   * The same write with NO activity entry. `updateManuscript` appends a MANUSCRIPT_UPDATED
   * ("You updated a manuscript's details") on every call, which is right for a details edit and
   * wrong for field maintenance: inline plate editing and the pitch shelf would put three identical
   * entries in the global feed for one writer polishing a blurb three times. The feed records the
   * QUERY JOURNEY, not keystrokes. Precedent: `setActivePackage`, a few lines below.
   *
   * ⚠️ ADDITIVE — `updateManuscript` is untouched and still owns every edit that IS an event.
   */
  updateManuscriptQuiet: (id: string, fields: Partial<Manuscript>) => Promise<void>;
  deleteManuscript: (id: string) => Promise<void>;

  // Attachment Actions — the blob lives in Storage, the record in Firestore.
  /** The records, straight from the snapshot listener. A pending upload is NEVER in here. */
  attachments: Attachment[];
  /**
   * ⚠️ THESE TWO THROW. Every other write in this file swallows into `handleFirestoreError`, which
   * is right for a fire-and-forget field edit and WRONG here: the upload UI has to be able to tell
   * a file that landed from one that did not, and a swallowed rejection is indistinguishable from
   * success. That is the exact silent-discard the pitch field had for months.
   */
  addAttachment: (manuscriptId: string, file: File, onProgress?: (pct: number) => void) => Promise<Attachment>;
  deleteAttachment: (id: string) => Promise<void>;
  attachmentUrl: (a: Attachment) => Promise<string>;
  /** Shelve/reactivate — a reversible lifecycle overlay (hides from picker/suggestions; keeps everything). */
  setManuscriptShelved: (id: string, shelved: boolean) => Promise<void>;
  
  // Version Actions
  addVersion: (v: Omit<ManuscriptVersion, "id" | "userId" | "createdDate">) => Promise<string>;
  /** `unknown` values so a mode switch can pass `deleteField()` to UNSET rather than write a zero. */
  updateVersion: (id: string, fields: Partial<Record<"versionName" | "contentDraft" | "fileAttached" | "fileName" | "notes" | "contentType" | "contentLink" | "wordCount" | "compIds" | "changes" | "includes" | "letterFile" | "letterFileAt", unknown>>, opts?: { restoring?: boolean }) => Promise<string | null>;
  /**
   * Delete a material outright. Returns `false` WITHOUT writing when a package still holds it.
   *
   * ⚠️ THE CALLER DECIDES BETWEEN THIS AND `archiveVersion`, and it decides from `removalChoice`
   * (lib/packagesOverview.ts) — the same derivation the material's usage line prints. This guard is
   * a last check before an irreversible act, not the model: "refuse while any package references
   * it" is a predicate over a COLLECTION, and Firestore rules have no query capability, so it could
   * never be enforced anywhere but here. That is why archiving exists (broadsheet Ruling 2).
   */
  deleteVersion: (id: string) => Promise<boolean>;
  /**
   * Put a material away — one field on one document, which is a thing the rules CAN hold.
   *
   * ⚠️ IT STAYS RESOLVABLE BY EVERY PACKAGE THAT HOLDS IT. Archiving removes it from the working
   * list and changes nothing else; a package built with it still names it. See `RecordStatus`.
   *
   * ⚠️ THE INVERSE ARRIVED WITH ITS SURFACE (F-H, closed). This note used to say there was none,
   * because "a writer that no surface can reach is a claim that the feature exists". The shelf and
   * the packages grid now carry a `Show archived` toggle with Restore on each row, so the claim is
   * true and `restoreVersion` is written. The reasoning stands and is why it waited.
   */
  archiveVersion: (id: string) => Promise<void>;
  /** Bring an archived material back to the working list. One field, one document — the exact
   *  inverse of `archiveVersion`, and it changes nothing else. */
  restoreVersion: (id: string) => Promise<void>;

  // Package Actions
  addPackage: (p: Omit<SubmissionPackage, "id" | "userId" | "status" | "createdDate">) => Promise<{ success: boolean; error?: string; id?: string }>;
  /**
   * ⚠️ `otherMaterials` IS PASSED AS A PLAIN STRING AND UNSET BY THIS FUNCTION, not by the caller.
   * Blank means "the writer cleared it", which on Firestore is `deleteField()` and never `""` — a
   * stored empty string would be a claim that the question was answered. Keeping that conversion
   * here means the two callers cannot disagree about what empty means.
   */
  updatePackage: (id: string, fields: Partial<Pick<SubmissionPackage, "packageName" | "queryLetterVersionId" | "synopsisVersionId" | "samplePagesVersionId" | "otherMaterials" | "bookVersionId" | "note" | "noteEditedAt" | "icon" | "colour" | "extraIds">>) => Promise<string | null>;
  /* ⚠️ `markPackageSent` IS RETIRED — it never had a caller. It was written in anticipation of a
     stamping surface that turned out not to need it: both real paths stamp INSIDE their own atomic
     batch (`commitQueryEdits` for the drawer, `setQueryPackage` for the pane), because a stamp that
     is not in the same commit as the link can drift from it. A standalone stamp had nowhere safe to
     be called from, which is exactly why nothing called it. */
  /**
   * Point a query at a package — or at none — and stamp the package in the SAME write.
   *
   * ⚠️ WHICH PACKAGE A QUERY POINTS AT IS THAT QUERY'S OWN FIELD, and correcting it rewrites
   * nothing about the package's contents. That is why it stays editable while the contents do not.
   */
  setQueryPackage: (queryId: string, packageId: string) => Promise<string | null>;
  retirePackage: (id: string) => Promise<void>;
  /** Puts a package back exactly as it was before an edit that started an edition (the edit's undo). */
  revertPackageEdition: (prev: SubmissionPackage) => Promise<string | null>;
  /** Lifts the first-sent lock from each package no query points at, and restores it on one that is. */
  reconcileStamps: (pkgIds: string[]) => Promise<{ lifted: string[]; stamped: string[] }>;
  /** Bring an archived package back. Its scorecard and history were never touched. */
  restorePackage: (id: string) => Promise<void>;
  /**
   * Delete a package outright. Returns `false` WITHOUT writing when any query was sent with it.
   *
   * ⚠️ SAME SHAPE AS `deleteVersion`, SAME REASON (broadsheet Ruling 2). A sent package is the
   * record of what was in an envelope, and `Query.packageId` is a real reference the analytics read
   * through — deleting it would leave those queries pointing at nothing and lose the answer to
   * "what did I actually send them" for correspondence already out in the world. The protection is
   * `retirePackage`, a single-document field update, because a rule cannot ask "does any query
   * reference this": that is a predicate over a collection and rules have no query capability.
   */
  deletePackage: (id: string) => Promise<boolean>;
  // The user-chosen active package for a manuscript (single writer — one field, last write wins).
  // Pass "" to clear. Pre-fills packageId on newly logged queries; never auto-set by the app.
  setActivePackage: (manuscriptId: string, packageId: string) => Promise<void>;
  
  // Agent Actions
  addAgent: (a: Omit<Agent, "id" | "userId" | "dateAdded" | "lastCheckedDate"> & { id?: string }, bypassLimits?: boolean) => Promise<{ success: boolean; error?: string; id?: string }>;
  updateAgent: (id: string, fields: Partial<Agent>, opts?: { quiet?: boolean }) => Promise<void>;
  saveAgentEdits: (agentId: string, patch: AgentEditPatch, extraWrites?: AgentExtraWrite[]) => Promise<SaveAgentResult>;
  deleteAgent: (id: string) => Promise<void>;
  /** Set aside / bring back — reversible: drops from suggestions + idle bucket, keeps queries/history. */
  setAgentSetAside: (id: string, setAside: boolean) => Promise<void>;
  
  // Query Actions
  addQuery: (q: Omit<Query, "id" | "userId" | "status" | "dateSent" | "responseDeadline" | "nudgeDate"> & { status?: QueryStatus; dateSent?: string; id?: string }, bypassLimits?: boolean, opts?: AddQueryOpts) => Promise<{ success: boolean; error?: string; id?: string }>;
  updateQueryStatus: (id: string, newStatus: QueryStatus, systemNotes?: string) => Promise<void>;
  /**
   * Writer-side "I've sent the materials" action (Partial Sent / Full Sent). Distinct from
   * recording an agent response: it never stamps responseReceivedAt and never counts as a
   * response. One MATERIALS_SENT activity is appended, reusing the same descriptions as
   * updateQueryStatus. A Revise & Resubmit → Full Sent bumps the display-only revisionRound.
   */
  recordMaterialsSent: (args: {
    queryId: string;
    targetStatus: QueryStatus.PARTIAL_SENT | QueryStatus.FULL_SENT | QueryStatus.RESUBMITTED;
    sentDate: string; // ISO
    isResubmit?: boolean;
    writerExpectedDate?: string; // ISO — optional; §2: the writer stating when they expect a reply
    nudgeDate?: string; // ISO — optional, set when a nudge reminder is chosen
    /**
     * Which BOOK version this send carried (Part E, D6). Optional, and absent means NOT RECORDED.
     *
     * ⚠️ THE TWO-ACTIVITY-TYPE RULE IS ENFORCED BY `targetStatus`'S TYPE, not by a check. That
     * parameter is already `PARTIAL_SENT | FULL_SENT` and nothing else, so this seam cannot put a
     * version on any other kind of event — the strongest form the restriction can take, and it was
     * here before the feature was.
     *
     * ⚠️ AND IT IS PAYLOAD. `recomputeQuery` does not read it, so a version can never move a
     * status, a count or a date.
     */
    bookVersionId?: string;
  }) => Promise<void>;
  /** §3 (respond-nudge) — the SAME write, with the undo's receipt. `recordMaterialsSent` keeps its
   void signature for the To-do flows' handler table; this name is for callers that offer Undo. */
  markSentWithReceipt: (args: {
    queryId: string;
    targetStatus: QueryStatus.PARTIAL_SENT | QueryStatus.FULL_SENT | QueryStatus.RESUBMITTED;
    sentDate: string; // ISO
    isResubmit?: boolean;
    writerExpectedDate?: string; // ISO — optional; §2: the writer stating when they expect a reply
    nudgeDate?: string; // ISO — optional, set when a nudge reminder is chosen
    /**
     * Which BOOK version this send carried (Part E, D6). Optional, and absent means NOT RECORDED.
     *
     * ⚠️ THE TWO-ACTIVITY-TYPE RULE IS ENFORCED BY `targetStatus`'S TYPE, not by a check. That
     * parameter is already `PARTIAL_SENT | FULL_SENT` and nothing else, so this seam cannot put a
     * version on any other kind of event — the strongest form the restriction can take, and it was
     * here before the feature was.
     *
     * ⚠️ AND IT IS PAYLOAD. `recomputeQuery` does not read it, so a version can never move a
     * status, a count or a date.
     */
    note?: string;
    bookVersionId?: string;
  }) => Promise<{ activityId: string; prior: { writerExpectedDate?: string; writerExpectedSetAt?: string; nudgeDate?: string; nudgeSetAt?: string } } | void>;
  /** Controls: entry v1 — the agent's reply that moves nothing (a chaser, a holding reply, a note). See lib/agentReply.ts. */
  recordAgentReply: (
    queryId: string,
    input: AgentReplyInput,
  ) => Promise<{ success: boolean; error?: string; undo: () => Promise<void> }>;
  undoQueryStatus: (id: string, previousStatus: QueryStatus, newStatus: QueryStatus) => Promise<void>;
  updateQuery: (id: string, fields: Partial<Query>, opts?: { stampPackage?: string }) => Promise<void>;
  /**
   * Versions v2 — ONE batched write of a manuscript's version fields (lib/bookVersions' `VersionFields`), with any
   * package or query `bookVersionId`s the change carries (a delete clearing packages; the picker; Undo). `null` clears
   * a key. Atomic, so a first save, a delete and every Undo land whole or not at all. Quiet: no feed narration.
   */
  writeVersionChange: (
    msId: string,
    fields: { bookVersions?: BookVersion[] | null; inUseBookVersionId?: string | null; bookVersionSeq?: number | null } | null,
    extra?: { packages?: { id: string; bookVersionId: string | null }[]; queries?: { id: string; bookVersionId: string | null }[] },
  ) => Promise<boolean>;
  deleteQuery: (id: string) => Promise<void>;
  
  // Journal Actions
  addJournalEntry: (queryId: string, entryText: string) => Promise<void>;
  deleteJournalEntry: (id: string) => Promise<void>;
  updateJournalEntry: (id: string, entryText: string) => Promise<void>;
  /** §1c — pin/unpin one note. Its own writer: see the note on the implementation. */
  pinJournalEntry: (id: string, pinned: boolean) => Promise<void>;

  // Note Actions (user-authored desk notes / dated tasks)
  addNote: (fields: { text: string; colour?: Note["colour"]; dueDate?: string | null }) => Promise<void>;
  // Genre taxonomy (src/lib/genres.ts): resolve a typed genre to a stored id, creating a personal
  // genre (on the user doc) + a promotion-queue entry only when nothing canonical/personal matches.
  addPersonalGenre: (rawLabel: string) => Promise<{ ok: true; id: string; label: string } | { ok: false; reason: string }>;
  updateNote: (id: string, fields: Partial<Pick<Note, "text" | "colour" | "dueDate" | "done" | "doneAt">>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  // To-do page Notes stream — the only stored to-do records.
  // User tasks — the canonical stored to-do object (record-scoped; read by the To-do board + the
  // per-record "View tasks" popovers). Badge counts stay derived.
  userTasks: UserTask[];
  addUserTask: (fields: { id?: string; text?: string; detail?: string; queryId?: string; agentId?: string; manuscriptId?: string; dueDate?: string; surfaceOffset?: SurfaceOffset; tags?: string[]; createdAt?: string }) => Promise<string | undefined>;
  updateUserTask: (id: string, fields: Partial<Pick<UserTask, "text" | "done">> & { completedAt?: string | null; detail?: string | null; dueDate?: string | null; surfaceOffset?: SurfaceOffset | null; committedDate?: string | null; tags?: string[] | null; estimateMin?: number | null; steps?: TaskStep[] | null; pinned?: boolean | null; queryId?: string | null; agentId?: string | null; manuscriptId?: string | null }) => Promise<void>;
  deleteUserTask: (id: string) => Promise<void>;
  /** ⚠️ THE UNDO'S WRITE — the captured document, VERBATIM. A restore through addUserTask loses
   *  whatever that builder does not know about (it stamped createdAt once, then committedDate and
   *  estimateMin were silently dropped by the field list); this puts back exactly what was
   *  removed, byte for byte, and takes the caller's word that it held the document. */
  restoreUserTask: (task: UserTask) => Promise<void>;
  /* ⚠️ THE ONE WRITE ON THIS OBJECT THAT ANSWERS. Every other user-task write routes its error
     through handleFirestoreError and returns void, which is right for them and wrong for this:
     `colour` is not yet in the deployed rules allowlist, so the write CAN be denied, and a
     swatch that silently does nothing is worse than no swatch. It returns whether it landed. */
  setUserTaskColour: (id: string, colour: StoredNoteColour) => Promise<boolean>;

  // Activity Actions
  /** Feed live v1: LIVE by default (stamped `recordedAt` now); `{ historic: true }` for an import's rows. */
  addActivity: (act: ActivityInput, opts?: ActivityWriteOpts) => Promise<{ success: boolean; error?: string }>;
  deleteActivity: (id: string) => Promise<void>;
  /** Correction primitive: one query's raw activity documents, for previewing a move's other side. */
  readQueryActivity: (queryId: string) => Promise<{ id: string; data: Record<string, unknown> }[]>;
  /** Correction primitive: move one entry between queries atomically, with a reversal for both. */
  moveActivity: (
    activityId: string, fromQueryId: string, toQueryId: string, patch?: { note?: string },
  ) => Promise<{ success: boolean; error?: string; undo: () => Promise<void> }>;
  /** Correction primitive: remove entries and return the closure that puts them back. */
  deleteActivities: (ids: string[]) => Promise<() => Promise<void>>;
  /** Correction primitive: patch an entry in a query's activity log, then recompute its derived fields. */
  editActivity: (
    queryId: string,
    activityId: string,
    /**
     * ⚠️ `bookVersionId` TAKES `null` TO MEAN "CLEAR IT", not `""`.
     *
     * Checked rather than assumed (D1): `""` is a FORM-level value here — the modal's select uses it
     * for "none" and the write path turns it into an omitted key. Package SLOTS are the opposite,
     * because `isValidPackage` requires all three keys present, so `UNFILLED_SLOT` is a stored `""`.
     * Two conventions in one feature area, and copying the wrong one would store a version id of the
     * empty string that every reader would then have to special-case.
     */
    patch: Partial<Pick<Activity, "description" | "details" | "date" | "resultingStatus">>
      & { bookVersionId?: string | null }
      /** Controls: entry v1 — an agent-reply entry's kind, new date ("YYYY-MM-DD"; null clears) and words (null clears) */
      & { reply?: { kind?: ReplyKind; date?: string | null; words?: string | null } }
  ) => Promise<void>;

  // User Actions
  updateUserProfile: (fields: Partial<User>) => Promise<void>;
  /** Write LEAVES of the user doc by dotted path ("todoPrefs.types.send") — siblings untouched.
   *  `lib/userPaths` says why: a whole-map write of a shared map wipes the other owners. */
  updateUserPaths: (paths: UserPaths) => Promise<void>;
  
  // Task Actions
  dismissTask: (taskType: string, relatedRecordId: string, dismissType: DismissType, snoozeDays?: number) => Promise<void>;
  /**
   * Log a nudge: writes a non-status NUDGE_SENT activity, sets nudgeDate (+ lastNudgeSentDate),
   * and hides-and-resurfaces the nudge_overdue task on the chosen check-back date. Never touches
   * status or responseDeadline and never counts as a response. (Distinct from dismissTask.)
   */
  /* ⚠️ `checkBackDate` IS OPTIONAL — absent is "Don't ask again" (journey round, Phase 5): the nudge
     is recorded, no `nudgeDate` is written, and the dismissal is PERMANENT rather than dated. */
  logNudge: (queryId: string, args: { checkBackDate?: string; note?: string; eventDate?: string }) => Promise<{ success: boolean; error?: string; activityId?: string; prior?: { nudgeDate?: string; nudgeSetAt?: string; lastNudgeSentDate?: string } }>;
  /** Undo a nudge by the row id `logNudge` returned, putting the nudge fields back from `prior` — one batch, never through the feed (lib/nudgeUndo). Rejects if nothing changed. */
  undoNudge: (queryId: string, activityId: string, prior: { nudgeDate?: string; lastNudgeSentDate?: string }) => Promise<void>;
  recordOfferDecision: (queryId: string, decision: OfferDecision) => Promise<{ success: boolean; error?: string }>;

  // ⚠️ NO cleanDuplicates / wipeAndResetDatabase / seedUserDatabase. They backed two panels on the
  // /import page that were reachable by every signed-in user, with no plan, admin or DEV gate —
  // and /import is a direct onboarding exit. "Wipe & Recreate Data" deleted every document in nine
  // subcollections behind a single in-page toggle and replaced them with demo seed data; there was
  // no typed confirmation and no undo. A destructive account-wide operation needs a real guard
  // (ConfirmDestroy's manifest pattern) before it can exist again, not a red button.
}

/**
 * ⚠️ EXPORTED FOR THE DEV LABS ONLY, AND THE APP NEVER READS IT DIRECTLY. `DbProvider` is the one
 * writer in every shipped path; the export exists so a `#/…-lab` route can mount a REAL page
 * against a stub state instead of reconstructing that page's chrome. That distinction has cost
 * this repo whole sessions — a reconstruction agrees with itself while describing a page the app
 * never serves — and a first-run state is otherwise unreachable on any account that has data.
 * If you are reaching for this from `src/components/**` outside a lab, you want `useScriptAllyDb`.
 */
export const DbContext = createContext<DbContextType | undefined>(undefined);

export const DbProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  // Smart Import entitlement usage — read-only mirror of the admin-only subdoc
  // users/{uid}/private/entitlement (the client never writes it). null === not yet loaded / absent,
  // which the entitlement helper reads as "not used".
  const [smartImportUsage, setSmartImportUsage] = useState<SmartImportUsage | null>(null);
  /* Plan rules v1 — the entitlement's three facts. The private doc's first snapshot (present or absent) is what makes the
     founding answer known; until then the resolver says `pending`. The creation time is the sign-in account's own. */
  const [entitlementLoaded, setEntitlementLoaded] = useState(false);
  const [accountCreatedMs, setAccountCreatedMs] = useState<number | null>(null);
  const [entitlementNowMs, setEntitlementNowMs] = useState(() => Date.now());
  useEffect(() => {
    /* The trial ends while the app may be open: re-read the clock every ten minutes. */
    const t = setInterval(() => setEntitlementNowMs(Date.now()), 10 * 60 * 1000);
    return () => clearInterval(t);
  }, []);
  const entitlement = useMemo(() => {
    /* ⚠️ the review aid is gated HERE, at the call site, so a production build drops it (lib/railReviewAid) */
    const asFree = import.meta.env.MODE !== "production" && freeWriterAid();
    return resolveEntitlement({
      founding: !currentUser || !entitlementLoaded ? null : asFree ? false : smartImportUsage?.founding === true,
      plan: currentUser?.plan,
      createdMs: asFree ? 0 : accountCreatedMs,
      nowMs: entitlementNowMs,
    });
  }, [currentUser, entitlementLoaded, smartImportUsage, accountCreatedMs, entitlementNowMs]);

  const [manuscripts, setManuscripts] = useState<Manuscript[]>([]);
  const [versions, setVersions] = useState<ManuscriptVersion[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [packages, setPackages] = useState<SubmissionPackage[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [communityAgents, setCommunityAgents] = useState<CommunityAgent[]>([]);
  const [communityAgentsReady, setCommunityAgentsReady] = useState<boolean>(false);
  const [queries, setQueries] = useState<Query[]>([]);
  /* Asked again v1 — the surfaces that hold only a query's id read its open request off its stored fields
     (lib/requestPictures): the index is rebuilt here, in render, before any child reads it. No read, no listener. */
  useMemo(() => indexQueries(queries), [queries]);
  // Boot-state flags that drive the clean dashboard load:
  //  · authReady   — false until the first onAuthStateChanged resolves (and, for a signed-in user,
  //                  the user doc loads). While false the app shows a neutral splash, never the landing.
  //  · collectionsReady — false until the signed-in user's manuscripts, agents AND queries have each
  //                  delivered their first snapshot. Lets the dashboard tell "loading" from "empty".
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [collectionsReady, setCollectionsReady] = useState<boolean>(false);
  /* Asked again v1 — the one-time request heal (lib/requestHeal): once per account per HEAL_VERSION, after the first
     screen is ready, read each open query's history once (a get), run the same recompute, write only what differs, then
     set the marker. Silent: the untracked primitives (no "Saving…" whisper) and one commit for every patch. */
  const healQueries = useRef<Query[]>([]);
  healQueries.current = queries;
  const healRan = useRef<string | null>(null);
  const healUid = currentUser?.id ?? null;
  const healMarker = healMarkerOf(currentUser as never);
  useEffect(() => {
    if (!healUid || !collectionsReady || healMarker === HEAL_VERSION || healRan.current === healUid) return undefined;
    const timer = setTimeout(() => {
      healRan.current = healUid;
      runRequestHeal(healMarker, {
        queries: healQueries.current as never,
        readThread: async (id) => (await getDocs(collection(db, "users", healUid, "queries", id, "activity"))).docs.map((d) => ({ id: d.id, data: d.data() })),
        commit: async (patches) => {
          for (let i = 0; i < patches.length; i += 450) {
            const batch = _writeBatch(db);
            for (const { id, patch } of patches.slice(i, i + 450)) {
              batch.update(doc(db, "users", healUid, "queries", id), Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v == null ? deleteField() : v])));
            }
            await batch.commit();
          }
        },
        mark: () => _updateDoc(doc(db, "users", healUid), { [HEAL_MARKER_PATH]: HEAL_VERSION }),
      }).catch((e) => {
        /* the marker stays unset, so the next load runs it again */
        healRan.current = null;
        console.error("[request heal] stopped part-way; it runs again on the next load", e);
      });
    }, 2500);
    return () => clearTimeout(timer);
  }, [healUid, collectionsReady, healMarker]);
  /* To-do load v1 (B1): the two task reads `collectionsReady` never covered, and the computed list's own readiness */
  const [userTasksReady, setUserTasksReady] = useState<boolean>(false);
  const [taskFlagsReady, setTaskFlagsReady] = useState<boolean>(false);
  const [tasksReady, setTasksReady] = useState<boolean>(false);
  const [tasksReadFailed, setTasksReadFailed] = useState<boolean>(false);
  const [agentsRead, setAgentsRead] = useState<"ok" | "failed" | "retrying">("ok");
  /* the agents listener's own (re)subscribe, set by the auth effect for the signed-in user; null when signed out */
  const resubAgentsRef = useRef<(() => void) | null>(null);
  const retryAgents = useCallback(() => { resubAgentsRef.current?.(); }, []);
  /* overnight fixes v1, Part 2 — the same for queries and manuscripts */
  const [queriesRead, setQueriesRead] = useState<"ok" | "failed" | "retrying">("ok");
  const [manuscriptsRead, setManuscriptsRead] = useState<"ok" | "failed" | "retrying">("ok");
  const resubQueriesRef = useRef<(() => void) | null>(null);
  const resubManuscriptsRef = useRef<(() => void) | null>(null);
  const readStateRef = useRef({ agents: "ok", queries: "ok", manuscripts: "ok" } as Record<"agents" | "queries" | "manuscripts", string>);
  readStateRef.current = { agents: agentsRead, queries: queriesRead, manuscripts: manuscriptsRead };
  /* re-run each read that failed, and only those (a live listener is not torn down to retry a dead one) */
  const retryReads = useCallback(() => {
    const r = readStateRef.current;
    if (r.agents === "failed") resubAgentsRef.current?.();
    if (r.queries === "failed") resubQueriesRef.current?.();
    if (r.manuscripts === "failed") resubManuscriptsRef.current?.();
  }, []);
  /**
   * ⚠️ ADDITIVE, AND SEPARATE FROM `collectionsReady` ON PURPOSE (Query Centre v11, 19 Sep). That flag
   * is the dashboard's "loading or empty?" answer and must not start waiting on a fourth collection.
   * The Query Centre's gauges and calendar date every stage from the activity feed, so drawn before
   * the feed lands they would re-lay themselves out a moment later. This says the feed has delivered
   * a first snapshot — or errored, or the same 6s safety net fired: it can never hold a page for ever.
   */
  const [activitiesReady, setActivitiesReady] = useState<boolean>(false);
  /* Materials overview v3.1 — one bit per read the overview draws from, set by a loaded snapshot or an error and never
     by the safety net; `materialsReady` is all six. Bits: manuscripts 1, agents 2, queries 4, versions 8, packages 16,
     activities 32. */
  const [materialsReads, setMaterialsReads] = useState<number>(0);
  const matLoaded = (bit: number) => setMaterialsReads((x) => x | bit);
  /** Cleared with the listeners — see `readinessNet` below. */
  const readinessNetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [userTasks, setUserTasks] = useState<UserTask[]>([]);
  const [dismissedTasks, setDismissedTasks] = useState<DismissedTask[]>([]);
  const [taskFlags, setTaskFlags] = useState<TaskFlag[]>([]);
  /* Asked again v1 · Part 5 rule 2 — the "two different requests" answers, indexed in render (lib/requestPictures) */
  useMemo(() => indexDistinct(taskFlags), [taskFlags]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksIgnoringMutes, setTasksIgnoringMutes] = useState<Task[]>([]);
  const [tasksDerived, setTasksDerived] = useState<Task[]>([]);

  // Temporary buffer to retain signup pen names
  const signupTempNameRef = useRef<string | null>(null);

  // Synchronous database tracking in active real-time subscriber model
  useEffect(() => {
    let unsubUser: () => void = () => {};
    let unsubEntitlement: () => void = () => {};
    let unsubManuscripts: () => void = () => {};
    let unsubVersions: () => void = () => {};
    let unsubAttachments: () => void = () => {};
    let unsubPackages: () => void = () => {};
    let unsubAgents: () => void = () => {};
    let unsubQueries: () => void = () => {};
    let unsubActivities: () => void = () => {};
    let unsubJournal: () => void = () => {};
    let unsubNotes: () => void = () => {};
    let unsubUserTasks: () => void = () => {};
    let unsubDismissed: () => void = () => {};
    let unsubTaskFlags: () => void = () => {};
    /* Materials overview v4: the six confirmation listeners beside the materials readers (see MAT_SYNC below) */
    let matSync: (() => void)[] = [];
    const stopMatSync = () => { matSync.forEach((u) => u()); matSync = []; };

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      /* Crash reporting v1: error reports carry the uid and nothing else, and none once signed out */
      identifyForErrors(firebaseUser ? firebaseUser.uid : null);
      if (!firebaseUser) {
        // No authenticated user — show the Auth screen
        setCurrentUser(null);
        setSmartImportUsage(null);
        setEntitlementLoaded(false);
        setAccountCreatedMs(null);
        setAuthReady(true);          // auth resolved: definitively logged out
        setCollectionsReady(false);  // next sign-in starts in the loading state
        setUserTasksReady(false); setTaskFlagsReady(false); setTasksReady(false); setTasksReadFailed(false);
        setAgentsRead("ok");
        resubAgentsRef.current = null;
        setQueriesRead("ok"); setManuscriptsRead("ok");
        resubQueriesRef.current = null; resubManuscriptsRef.current = null;
        setActivitiesReady(false);
        setMaterialsReads(0);
        if (readinessNetRef.current) { clearTimeout(readinessNetRef.current); readinessNetRef.current = null; }
        try { localStorage.removeItem("scriptally_was_authed"); } catch {}

        // Clean up any active listeners
        unsubUser();
        unsubEntitlement();
        unsubManuscripts();
        unsubVersions();
      unsubAttachments();
        unsubAttachments();
        unsubPackages();
        unsubAgents();
        unsubQueries();
        unsubActivities();
        unsubJournal();
        unsubNotes();
        unsubDismissed();
        unsubTaskFlags();
        stopMatSync();
        return;
      }

      const uid = firebaseUser.uid;
      { const t = Date.parse(firebaseUser.metadata.creationTime ?? ""); setAccountCreatedMs(Number.isNaN(t) ? null : t); }

      // Track first-load of the collections the dashboard's empty-state depends on, so the UI can
      // tell "still loading" from "genuinely empty" (kills the empty-state flicker on boot).
      setCollectionsReady(false);
      setActivitiesReady(false);
      setMaterialsReads(0);
      setUserTasksReady(false); setTaskFlagsReady(false); setTasksReady(false); setTasksReadFailed(false);
      let mLoaded = false, aLoaded = false, qLoaded = false;

      const markCollectionsLoaded = () => {
        if (mLoaded && aLoaded && qLoaded) setCollectionsReady(true);
      };

      /**
       * ⚠️ AN EMPTY SNAPSHOT FROM CACHE IS NOT A LOADED COLLECTION. `onSnapshot` can raise a first
       * snapshot from the local cache before the server replies, and marking loaded on it makes
       * readiness true while the data is still in flight — a second way for a falsy array to mean
       * both "not loaded" and "loaded and empty", which is the fault this whole pack is about.
       *
       * ⚠️ A CACHED SNAPSHOT WITH DOCUMENTS *IS* LOADED, though. Cached data is real data; refusing
       * it would hold the skeleton over a page that has everything it needs to render.
       *
       * ⚠️ AND OFFLINE MUST STILL RESOLVE. With no connection every snapshot is `fromCache`, so a
       * strict rule would skeleton forever. The safety net below marks everything loaded after a
       * few seconds regardless: a stale-but-real answer beats a spinner that never ends.
       */
      const snapshotIsLoaded = (snap: { metadata?: { fromCache?: boolean }; size?: number }): boolean =>
        !snap.metadata?.fromCache || (snap.size ?? 0) > 0;

      /* the net itself — cleared on sign-out with the listeners, so it cannot fire into a torn-down
         session and declare a signed-out account ready. */
      const readinessNet = setTimeout(() => {
        mLoaded = aLoaded = qLoaded = true;
        markCollectionsLoaded();
        setActivitiesReady(true);
        setUserTasksReady(true); setTaskFlagsReady(true);
      }, 6000);
      readinessNetRef.current = readinessNet;

      // Seed community agents once after authenticated session is established. Writes are
      // admin-only (FINDING-1) — the helper no-ops for non-admin uids, so this only writes
      // when the admin signs in; everyone else just reads the already-populated pool.
      seedCommunityAgentsIfEmpty(uid).catch(err => {
        console.error("Error running community agents seeding check:", err);
      });

      try {
        const userDocRef = doc(db, "users", uid);
        let userDoc = await getDoc(userDocRef);

        if (!userDoc.exists()) {
          const emailPrefix = (firebaseUser.email || "").split("@")[0] || "Writer";
          const freshUser: User = {
            id: uid,
            name: signupTempNameRef.current || firebaseUser.displayName || emailPrefix,
            email: firebaseUser.email || "",
            plan: UserPlan.FREE,
            trialStartDate: new Date().toISOString(),
            subscriptionStatus: "trialing",
            onboardingComplete: false,
            // Silent home-market guess from the browser locale (never IP); omits the key when it can't
            // resolve so the stored value is never null/"" — getHomeCountry() covers absent at read time.
            ...homeCountrySeed(),
          };
          await setDoc(userDocRef, freshUser);
          signupTempNameRef.current = null;
        } else if (signupTempNameRef.current && userDoc.data()?.onboardingComplete === undefined) {
          await updateDoc(userDocRef, { onboardingComplete: false });
          signupTempNameRef.current = null;
        } else {
          signupTempNameRef.current = null;
        }

        // Active listener bindings for user document
        unsubUser = onSnapshot(userDocRef, (snap) => {
          if (snap.exists()) {
            const data = snap.data() as User;
            setCurrentUser(data);
            setAuthReady(true); // auth resolved AND user doc loaded — safe to leave the splash
            try { localStorage.setItem("scriptally_was_authed", "1"); } catch {}
          }
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${uid}`);
        });

        // Smart Import entitlement usage — read-only mirror of the admin-only subdoc. Absent doc
        // (never imported) → null, which reads as "not used". A read error must never hang anything;
        // the server gate is the real enforcement, so we just log and leave usage null.
        unsubEntitlement = onSnapshot(doc(db, "users", uid, "private", "entitlement"), (snap) => {
          setSmartImportUsage(snap.exists() ? (snap.data() as SmartImportUsage) : null);
          setEntitlementLoaded(true);
        }, (error) => {
          /* A read error leaves the founding answer unknown for good; resolve it as "not founding" rather than hang in
             `pending` (which opens everything). The server enforces its own gates either way. */
          setEntitlementLoaded(true);
          handleFirestoreError(error, OperationType.GET, `users/${uid}/private/entitlement`);
        });

        // Manuscripts reader snap — a function, so the error's "Try again" can re-subscribe it (overnight fixes v1, Part 2)
        const subManuscripts = () => {
          unsubManuscripts();
          const forced = import.meta.env.MODE !== "production" ? forcedReadFault("manuscripts") : null;
          if (forced) { unsubManuscripts = () => {}; setManuscripts([]); mLoaded = true; matLoaded(1); markCollectionsLoaded(); setManuscriptsRead(forced.mutate ? "ok" : "failed"); return; }
          unsubManuscripts = onSnapshot(collection(db, "users", uid, "manuscripts"), (snap) => {
            const arr: Manuscript[] = [];
            snap.forEach(d => arr.push(d.data() as Manuscript));
            setManuscripts(arr);
            if (snapshotIsLoaded(snap)) { mLoaded = true; markCollectionsLoaded(); setManuscriptsRead("ok"); }
            if (snapshotIsLoaded(snap)) matLoaded(1); /* v3.1: materialsReady */
          }, (error) => {
            mLoaded = true; matLoaded(1); markCollectionsLoaded(); // don't hang the loading state on a read error
            setManuscriptsRead("failed");
            handleFirestoreError(error, OperationType.GET, `users/${uid}/manuscripts`);
          });
        };
        setManuscriptsRead("ok");
        subManuscripts();
        resubManuscriptsRef.current = () => { setManuscriptsRead("retrying"); subManuscripts(); };

        // Versions snapshot reader
        unsubVersions = onSnapshot(collection(db, "users", uid, "versions"), (snap) => {
          const arr: ManuscriptVersion[] = [];
          snap.forEach(d => arr.push(d.data() as ManuscriptVersion));
          setVersions(arr);
          if (snapshotIsLoaded(snap)) matLoaded(8);
        }, (error) => {
          matLoaded(8);
          handleFirestoreError(error, OperationType.GET, `users/${uid}/versions`);
        });

        // Attachments snapshot reader
        //
        // ⚠️ THIS LISTENER IS THE ONLY SOURCE THE LIST RENDERS FROM, WHICH IS THE STRUCTURAL HALF OF
        // "a denied upload cannot render as success". A pending row is held in component state and
        // is never merged into this array, so a file appears in the list only once Firestore has
        // acknowledged its record. Optimism cannot leak in, because there is nowhere to put it.
        unsubAttachments = onSnapshot(collection(db, "users", uid, "attachments"), (snap) => {
          const arr: Attachment[] = [];
          snap.forEach(d => arr.push(d.data() as Attachment));
          setAttachments(arr);
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${uid}/attachments`);
        });

        // Packages snapshot reader
        unsubPackages = onSnapshot(collection(db, "users", uid, "packages"), (snap) => {
          const arr: SubmissionPackage[] = [];
          snap.forEach(d => arr.push(d.data() as SubmissionPackage));
          setPackages(arr);
          if (snapshotIsLoaded(snap)) matLoaded(16);
        }, (error) => {
          matLoaded(16);
          handleFirestoreError(error, OperationType.GET, `users/${uid}/packages`);
        });

        // Agents snapshot reader — a function, so the Contact list's "Try again" can re-subscribe it after an error
        // (Firestore ends a listener on its error; Contact list principles v1)
        const subAgents = () => {
          unsubAgents();
          const forced = import.meta.env.MODE !== "production" ? forcedReadFault("agents") : null;
          if (forced) { unsubAgents = () => {}; setAgents([]); aLoaded = true; matLoaded(2); markCollectionsLoaded(); setAgentsRead(forced.mutate ? "ok" : "failed"); return; }
          unsubAgents = onSnapshot(collection(db, "users", uid, "agents"), (snap) => {
            const arr: Agent[] = [];
            snap.forEach(d => arr.push(d.data() as Agent));
            setAgents(arr);
            if (snapshotIsLoaded(snap)) { aLoaded = true; markCollectionsLoaded(); setAgentsRead("ok"); }
            if (snapshotIsLoaded(snap)) matLoaded(2); /* v3.1: materialsReady */
          }, (error) => {
            aLoaded = true; matLoaded(2); markCollectionsLoaded();
            setAgentsRead("failed");
            handleFirestoreError(error, OperationType.GET, `users/${uid}/agents`);
          });
        };
        setAgentsRead("ok");
        subAgents();
        resubAgentsRef.current = () => { setAgentsRead("retrying"); subAgents(); };

        // Queries snapshot reader — a function, so the error's "Try again" can re-subscribe it (overnight fixes v1, Part 2)
        const subQueries = () => {
          unsubQueries();
          const forced = import.meta.env.MODE !== "production" ? forcedReadFault("queries") : null;
          if (forced) { unsubQueries = () => {}; setQueries([]); qLoaded = true; matLoaded(4); markCollectionsLoaded(); setQueriesRead(forced.mutate ? "ok" : "failed"); return; }
          unsubQueries = onSnapshot(collection(db, "users", uid, "queries"), (snap) => {
            const arr: Query[] = [];
            snap.forEach(d => arr.push(d.data() as Query));
            setQueries(arr);
            if (snapshotIsLoaded(snap)) { qLoaded = true; markCollectionsLoaded(); setQueriesRead("ok"); }
            if (snapshotIsLoaded(snap)) matLoaded(4); /* v3.1: materialsReady */
          }, (error) => {
            qLoaded = true; matLoaded(4); markCollectionsLoaded();
            setQueriesRead("failed");
            handleFirestoreError(error, OperationType.GET, `users/${uid}/queries`);
          });
        };
        setQueriesRead("ok");
        subQueries();
        resubQueriesRef.current = () => { setQueriesRead("retrying"); subQueries(); };

        // Activities snapshot reader
        unsubActivities = onSnapshot(collection(db, "users", uid, "activities"), (snap) => {
          const arr: Activity[] = [];
          snap.forEach(d => arr.push(d.data() as Activity));
          const migratedArr = arr.map(actDoc => {
            const seedMatch = seedActivities.find(sAct => sAct.id === actDoc.id);
            let cleanedDesc = actDoc.description || "";
            if (cleanedDesc && (cleanedDesc.toLowerCase().includes("initial query packet dispatched") || cleanedDesc.toLowerCase().includes("dispatched to"))) {
              cleanedDesc = cleanedDesc
                .replace(/Initial Query packet dispatched to /gi, "Query sent to ")
                .replace(/Initial Query packet sent to /gi, "Query sent to ")
                .replace(/dispatched to /gi, "sent to ");
            }
            if (seedMatch) {
              return {
                ...actDoc,
                description: seedMatch.description,
                details: seedMatch.details
              };
            }
            if (cleanedDesc !== actDoc.description) {
              return {
                ...actDoc,
                description: cleanedDesc
              };
            }
            return actDoc;
          });
          setActivities(migratedArr);
          if (snapshotIsLoaded(snap)) { setActivitiesReady(true); matLoaded(32); }
        }, (error) => {
          setActivitiesReady(true); matLoaded(32); /* a feed that failed must not hold the page; the stages read as undated */
          handleFirestoreError(error, OperationType.GET, `users/${uid}/activities`);
        });

        // JournalEntries snap
        unsubJournal = onSnapshot(collection(db, "users", uid, "journalEntries"), (snap) => {
          const arr: JournalEntry[] = [];
          snap.forEach(d => arr.push(d.data() as JournalEntry));
          setJournalEntries(arr);
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${uid}/journalEntries`);
        });

        // Notes snap (user-authored desk notes / dated tasks)
        unsubNotes = onSnapshot(collection(db, "users", uid, "notes"), (snap) => {
          const arr: Note[] = [];
          snap.forEach(d => arr.push(d.data() as Note));
          setNotes(arr);
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${uid}/notes`);
        });

        // User tasks snap (users/{uid}/tasks) — the canonical stored, user-authored to-do object
        // (interaction layer): the To-do board AND the per-record "View tasks" popovers read this
        // ONE store. Record scope (queryId/agentId/manuscriptId) is set at creation.
        unsubUserTasks = onSnapshot(collection(db, "users", uid, "tasks"), (snap) => {
          const arr: UserTask[] = [];
          snap.forEach(d => arr.push(d.data() as UserTask));
          setUserTasks(arr);
          if (snapshotIsLoaded(snap)) setUserTasksReady(true);
        }, (error) => {
          setUserTasksReady(true); setTasksReadFailed(true); /* To-do load v1: a dead listener is a failed load, never an empty list */
          handleFirestoreError(error, OperationType.GET, `users/${uid}/tasks`);
        });

        // Dismissed snap
        unsubDismissed = onSnapshot(collection(db, "users", uid, "dismissedTasks"), (snap) => {
          const arr: DismissedTask[] = [];
          snap.forEach(d => arr.push(d.data() as DismissedTask));
          setDismissedTasks(arr);
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${uid}/dismissedTasks`);
        });

        // Task-flags snap (the user's stance on derived tasks — absorbs dismissedTasks)
        unsubTaskFlags = onSnapshot(collection(db, "users", uid, "taskFlags"), (snap) => {
          const arr: TaskFlag[] = [];
          snap.forEach(d => arr.push(d.data() as TaskFlag));
          setTaskFlags(arr);
          if (snapshotIsLoaded(snap)) setTaskFlagsReady(true);
        }, (error) => {
          setTaskFlagsReady(true); setTasksReadFailed(true); /* To-do load v1 */
          handleFirestoreError(error, OperationType.GET, `users/${uid}/taskFlags`);
        });

        /**
         * ⚠️ AN EMPTY COLLECTION THE SERVER HAS CONFIRMED IS LOADED (Materials overview v4, 11 Dec).
         *
         * On a reload the persisted cache already holds a synced, empty result, so a reader's first snapshot is that
         * cached empty one — refused by `snapshotIsLoaded` below, rightly — and the server's confirmation changes metadata
         * only, which a listener without `includeMetadataChanges` is never told. `materialsReady` (which the safety net
         * never sets) then waited for ever on any account with an empty collection: a writer with no packages yet saw the
         * Materials overview's skeleton after every reload. Found measuring the Overview with no manuscript.
         *
         * Beside each of the six readers, a listener on the SAME collection hears only that confirmation, sets the read's
         * bit, and stops. Firestore serves identical queries from one watch target, so it costs no reads. The readers,
         * their arrays and `collectionsReady` are unchanged. Locked by materialsReadySync.test.ts.
         *
         * ⚠️ REGISTERED AFTER EVERY READER, so the order the app asks for its data is unchanged: first, they queued the
         * user document behind them on a slow network and held sign-in (found by MOV-HOLD). The order is locked.
         */
        stopMatSync();
        const MAT_SYNC: readonly [string, number][] = [["manuscripts", 1], ["agents", 2], ["queries", 4], ["versions", 8], ["packages", 16], ["activities", 32]];
        matSync = MAT_SYNC.map(([c, bit]) => {
          let stopped = false, off: () => void = () => {};
          const stop = () => { stopped = true; off(); };
          off = onSnapshot(collection(db, "users", uid, c), { includeMetadataChanges: true }, (snap) => {
            if (!snap.metadata.fromCache && !stopped) { matLoaded(bit); stop(); }
          }, () => stop());
          if (stopped) off();
          return stop;
        });

      } catch (err) {
        console.error("Bootstrapping/authentication loading failures:", err);
        setAuthReady(true);          // never strand the app on the boot splash
        setCollectionsReady(true);   // …or on the loading skeleton
        setMaterialsReads(63);
        setActivitiesReady(true);
      }
    });

    return () => {
      unsubAuth();
      unsubUser();
      unsubEntitlement();
      unsubManuscripts();
      unsubVersions();
      unsubAttachments();
      unsubPackages();
      unsubAgents();
      unsubQueries();
      unsubActivities();
      unsubJournal();
      unsubNotes();
      unsubUserTasks();
      unsubDismissed();
      unsubTaskFlags();
      stopMatSync();
    };
  }, []);

  // Load/fetch community agents from Firestore (fallback to local seeds on error / no user)
  useEffect(() => {
    if (!currentUser) {
      setCommunityAgents(localSeedCommunityAgents);
      setCommunityAgentsReady(true);
      return;
    }
    setCommunityAgentsReady(false);

    const fetchCommunityAgents = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "communityAgents"));
        const list: CommunityAgent[] = [];
        querySnapshot.forEach((docSnap) => {
          list.push(docSnap.data() as CommunityAgent);
        });
        setCommunityAgents(list);
      } catch (error) {
        console.error("[QueryHawk] Failed to fetch community agents from Firestore: ", error);
        // Fallback to local seeds
        setCommunityAgents(localSeedCommunityAgents);
      }
      setCommunityAgentsReady(true);
    };

    fetchCommunityAgents();
    /* ⚠️ KEYED ON THE ID, NOT THE OBJECT. Every user-doc snapshot (and every optimistic
       `setCurrentUser`) makes a new object, so `[currentUser]` re-read the whole communityAgents
       collection on every write to the user doc. The list does not depend on anything in the user
       doc, only on who is signed in, so it is read once per sign-in. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  // Compute Tasks periodically based on records
  useEffect(() => {
    if (!currentUser) return;

    const calculatedTasks: Task[] = [];

    /**

     * PHASE 5 — the newest holding reply per query, from the global feed.

     *

     * ⚠️ BUILT ONCE, NOT PER QUERY. A `.filter()` inside the loop below would walk the whole

     * activity feed for every query on the account, which is the shape that turns a hundred

     * queries into ten thousand passes.

     */

    const holdingReplyByQuery = new Map<string, number>();

    for (const a of activities) {

      if (!isAgentReplyFeed(a) || !a.queryId) continue;

      const t = new Date(a.date as string).getTime();

      if (Number.isNaN(t)) continue;

      const prev = holdingReplyByQuery.get(a.queryId);

      if (prev === undefined || t > prev) holdingReplyByQuery.set(a.queryId, t);

    }

    const lastHoldingReplyFor = (id: string): number | null => holdingReplyByQuery.get(id) ?? null;
    /* Controls: entry v1 — every query's latest reply entry, once, for the read-through below (lib/agentReply) */
    const latestReplies = latestFeedReplies(activities);
    const now = new Date();
    const todayISO = now.toISOString().slice(0, 10);

    queries.forEach(q => {
      const manuscript = manuscripts.find(m => m.id === q.manuscriptId);
      const agent = agents.find(a => a.id === q.agentId);
      if (!manuscript || !agent) return;

      const mTitle = manuscript.title;
      // THE CANONICAL DISPLAY FIELD, not the raw column (workspace P0B). Validity here is "name
      // OR agency", so an agency-only record has an EMPTY name — and every one of the titles
      // below interpolates this straight into a sentence, producing "Nudge due: " with nothing
      // after the colon. agentPrimary exists precisely to answer "what do I call this record",
      // falling back to the agency; the engine was the one derivation still going around it.
      const aName = agentPrimary(agent);
      /* Thread truth lock v1 — the stage tasks' conditions are lib/stageTasks', which the lock calls too */
      const stageTasks = stageTasksFor(q, activities);

      if (stageTasks.includes("offer_received")) {
        calculatedTasks.push({
          id: `task-offer-${q.id}`,
          priority: "urgent",
          title: `Offer received from ${aName}!`,
          description: `You have an active offer on '${mTitle}'. It's time to notify other agents.`,
          manuscriptTitle: mTitle,
          context: `With agent ${aName}`,
          relatedRecordId: q.id,
          taskType: "offer_received",
          actionLabel: "View Query",
          actionPath: "queries"
        });
      }

      /* ⚠️ QUERY ACTIONS v1 (K3) — FIVE TASKS DERIVED FROM THE DRAWER'S FLAT FIELDS, never stored.
         Change the field and the task changes with it; undo, edit and delete stay honest for free. */
      const offerRef = q.offerRefQueryId ? queries.find((x) => x.id === q.offerRefQueryId) : undefined;
      const liveOther = ![QueryStatus.REJECTED, QueryStatus.WITHDRAWN, QueryStatus.NO_RESPONSE, QueryStatus.SIGNED].includes(q.status);
      /* ⚠️ v152.2 §6.1 (Nick, 6 Nov) — ONE CARD PER OFFER replaces the per-agent "Tell {agent}" cards, and it appears only
         once the writer chose "Do it later" / "Do the rest later" (or accepted with the to-do ticked): the flag is
         `tellLater` on the offer's step. The count is never stored — the other queries marked with this offer and not
         yet told — and the card completes itself at 0. */
      if ((q.status === QueryStatus.OFFER || q.status === QueryStatus.SIGNED)
        && activities.some((a) => a.queryId === q.id && (a.resultingStatus === QueryStatus.OFFER) && (a as { tellLater?: unknown }).tellLater === true)) {
        const left = queries.filter((x) => x.offerRefQueryId === q.id && x.offerTold === false).length;
        if (left > 0) {
          const by = q.status === QueryStatus.OFFER && q.offerResponseDeadline ? new Date(String(q.offerResponseDeadline)) : null;
          const byWords = by && !Number.isNaN(by.getTime()) ? ` · answer by ${by.getDate()} ${MONTHS_SHORT[by.getMonth()]}` : "";
          calculatedTasks.push({
            id: `task-offer-tell-all-${q.id}`, priority: "urgent",
            title: q.status === QueryStatus.SIGNED ? `Tell ${left} ${left === 1 ? "agent" : "agents"} you’ve signed with ${aName}` : `Tell ${left} ${left === 1 ? "agent" : "agents"} about ${aName}’s offer${byWords}`,
            description: `You have an offer on '${mTitle}'.`,
            manuscriptTitle: mTitle, context: `With agent ${aName}`, relatedRecordId: q.id,
            taskType: "offer_tell_all", actionLabel: "Tell them", actionPath: "queries",
          });
        }
      }
      if (offerRef && q.offerReply === "full" && liveOther
        && [QueryStatus.QUERIED, QueryStatus.PARTIAL_REQUESTED, QueryStatus.PARTIAL_SENT, QueryStatus.FULL_REQUESTED].includes(q.status)) {
        calculatedTasks.push({
          id: `task-offer-full-${q.id}`, priority: "urgent",
          title: `${sendTheWords(null, "full")} to ${aName}`,
          description: `${aName} wants the full of '${mTitle}' before your offer deadline.`,
          manuscriptTitle: mTitle, context: `Request from ${aName}`, relatedRecordId: q.id,
          taskType: "offer_send_full", actionLabel: "Log it", actionPath: "queries",
        });
      }
      if (q.status === QueryStatus.WITHDRAWN && q.withdrawTold === false && (q.closingReason === "withdrew" || q.closingReason === "accepted_offer")) {
        const signed = q.closingReason === "accepted_offer";
        calculatedTasks.push({
          id: `task-${signed ? "signed" : "withdraw"}-tell-${q.id}`, priority: "suggested",
          title: signed ? `Tell ${aName} you've signed` : `Tell ${aName} you've withdrawn`,
          description: signed ? `You accepted an offer for '${mTitle}'. Let ${aName} know.` : `You withdrew '${mTitle}'. Let ${aName} know.`,
          manuscriptTitle: mTitle, context: `With agent ${aName}`, relatedRecordId: q.id,
          taskType: signed ? "signed_tell" : "withdraw_tell", actionLabel: "Mark as told", actionPath: "queries",
        });
      }
      if (q.agentRecheckOn && new Date(q.agentRecheckOn).getTime() <= Date.now()) {
        calculatedTasks.push({
          id: `task-recheck-${q.id}`, priority: "suggested",
          title: `Check on ${aName}`,
          description: `${aName} had stopped taking queries. See whether they've reopened, or where they've moved to.`,
          manuscriptTitle: mTitle, context: `With agent ${aName}`, relatedRecordId: q.id,
          taskType: "agent_recheck", actionLabel: "Open the agent", actionPath: "agents",
        });
      }

      if (stageTasks.includes("partial_requested")) {
        calculatedTasks.push({
          id: `task-partial-${q.id}`,
          priority: "urgent",
          title: `${aName} requested a partial manuscript`,
          description: `Outstanding partial draft request for '${mTitle}'. Send your sample chapters!`,
          manuscriptTitle: mTitle,
          context: `Request from ${aName}`,
          relatedRecordId: q.id,
          taskType: "partial_requested",
          actionLabel: "Submit Chapters",
          actionPath: "queries"
        });
      }

      if (stageTasks.includes("full_requested")) {
        calculatedTasks.push({
          id: `task-full-${q.id}`,
          priority: "urgent",
          title: `Full script requested by ${aName}! 🎉`,
          description: `An spectacular milestone! Transmit the master copy of '${mTitle}' immediately.`,
          manuscriptTitle: mTitle,
          context: `Request from ${aName}`,
          relatedRecordId: q.id,
          taskType: "full_requested",
          actionLabel: "Submit Details",
          actionPath: "queries"
        });
      }

      if (stageTasks.includes("revise_resubmit")) {
        calculatedTasks.push({
          id: `task-rr-${q.id}`,
          priority: "urgent",
          title: `R&R Invitation from ${aName}`,
          description: `${aName} has invited a Revise & Resubmit. Check notes for guidelines.`,
          manuscriptTitle: mTitle,
          context: `Revise and Resubmit with ${aName}`,
          relatedRecordId: q.id,
          taskType: "revise_resubmit",
          actionLabel: "Review Comments",
          actionPath: "queries"
        });
      }

      // Nudge/close precedence: one decision, one task (close SUCCEEDS nudge, never competes).
      // No reply window → neither fires (only a nudge the writer booked, Log a query v1.3); the data_quality_poor
      // "set a window" item does instead.
      /* Controls: entry v1 — the dates as the agent's latest reply entry moves them: the cards' own read-through */
      const entry = entryDatesFor(q, null, latestReplies.get(q.id) ?? null);
      const reply = replyTask({
        status: q.status,
        replyDateMs: entry.replyDateMs,
        /* Dashboard v1.1 — THE CARDS' REPLY-BY DATE (`expectedFor`, the Query Centre's and Expected back's): the nudge is
           due 14 days after it, whoever set it (the writer's own date needs no agency window), so a query leaves
           Expected back on the day it arrives here and is never in neither card */
        expectedMs: expectedFor(q, agent, latestReplies.get(q.id) ?? null).ms,
        dateSent: q.dateSent,
        responseDeadline: q.responseDeadline,
        responseTimeWeeks: agent.responseTimeWeeks,
        /* Query actions v1 — this query's own answer first, else the agent's guidelines. */
        noResponseMeansNo: nrmnFor(q, agent),
        lastNudgeSentDate: q.lastNudgeSentDate,
        closePlan: q.closePlan,
        /* the writer's own reminder date — raises the SAME nudge when it arrives (Phase 2) */
        writerNudgeDate: entry.reminderMs != null ? new Date(entry.reminderMs).toISOString() : q.nudgeDate,
        /* §3 — a nudge the writer has already scheduled supersedes both answers. The predicate is
           `scheduledReminder`'s, which is what the tracker's ghost rung draws from, so the feed and
           the timeline cannot disagree about whether a chase is booked. */
        reminderScheduled: !!scheduledReminder(userTasks, q.id, todayISO),
        /**
         * ⚠️ PHASE 5 (D6) · A HOLDING REPLY CLEARS THE CLOSE SUGGESTION. Read from the GLOBAL feed
         * rather than the per-query subcollection, because that is the store this generator has —
         * and the twin is written from the same build under the same id, so the two cannot disagree
         * about whether a reply exists. It does not clear the nudge: chasing an agent who
         * acknowledged you a month ago and then went quiet again is reasonable.
         */
        repliedSinceMs: lastHoldingReplyFor(q.id),
        now: now.getTime(),
      });
      if (reply === "close") {
        /**
         * ⚠️ §3 · "No response limit hit" WAS SYSTEM JARGON — a limit is a thing the app keeps, and
         * a writer reading their own to-do list has no limit in mind. The sentence now states the
         * fact and asks the question, with the elapsed figure from the app's one scaled formatter.
         *
         * ⚠️ MEASURED FROM THE SEND, NOT THE DEADLINE. "No response for two years" is a statement
         * about the silence, which began when the query went out; counting from the window's close
         * would state a smaller number for the same silence and call it the same thing.
         */
        const silentDays = q.dateSent ? daysBetween(new Date(q.dateSent).getTime(), now.getTime()) : null;
        calculatedTasks.push({
          id: `task-no-res-close-${q.id}`,
          priority: "suggested",
          title: silentDays != null
            ? `No response from ${aName} for ${elapsedPhrase(silentDays)}. Consider closing?`
            : `No response from ${aName}. Consider closing?`,
          description: `Their stated window has passed with no reply.`,
          manuscriptTitle: mTitle,
          context: `Archiving recommendation`,
          relatedRecordId: q.id,
          taskType: "no_response_close",
          /* the silence itself — see `TaskReason`. Stated even though this type has only one
             feeder, so a consumer reading `reason` never has to special-case which types set it. */
          reason: "no-reply" as const,
          actionLabel: "Close Query",
          actionPath: "queries"
        });
      } else if (reply === "nudge") {
        calculatedTasks.push({
          id: `task-nudge-${q.id}`,
          priority: "overdue",
          title: `Nudge due: ${aName}`,
          /* v1.1 — a writer-set date needs no agency window, so the weeks may be unknown */
          description: agent.responseTimeWeeks
            ? `It's been ${agent.responseTimeWeeks} weeks since submission. Time to send a polite nudge letter!`
            : `No reply two weeks after the reply date. Time to send a polite nudge letter!`,
          manuscriptTitle: mTitle,
          context: `Follow-up needed`,
          relatedRecordId: q.id,
          taskType: "nudge_overdue",
          /* ⚠️ THE TWO FEEDERS, SEPARATED HERE AND NOWHERE ELSE (QC-chassis round, Phase 2).
             `replyTask` answers "nudge" both for a first chase and for a check-in the writer booked
             on a query they have ALREADY nudged; the type cannot tell them apart, and the second is
             a silence rather than a nudge. `logNudge` always writes `lastNudgeSentDate` — that is
             what "the nudge did happen" means — while `nudgeDate` is absent where the writer
             declined a check-in, so it cannot serve. This derivation has the query in hand, so it
             answers once, here, instead of every surface reaching for the query to re-derive it. */
          reason: q.lastNudgeSentDate ? ("nudge-again" as const) : ("nudge-first" as const),
          actionLabel: "Log Nudge",
          actionPath: "queries"
        });
      }
    });

    /* ── SENDS THAT RECORDED NOTHING (missing-materials pack, Phase 4) ────────────────────────
       ⚠️ DERIVED AT READ TIME, LIKE EVERY OTHER TASK HERE — nothing is stored to make this bucket
       exist. The predicate lives in `queryMaterialsGap` so it stays pure and testable without
       firebase; this loop only turns each gap into the engine's own Task shape.

       ⚠️ IT IS NOT `dq_materials`. That rule asks whether an AGENT has stated what they want;
       this asks whether a SEND recorded what actually went. Two subjects, two fixes — see the
       reconciliation invariants in `queryMaterialsGap.test.ts`.

       ⚠️ AND THE SINGLES ARE SUPPRESSED AT OR ABOVE THE THRESHOLD. Above it the board shows ONE
       bulk task instead, so a gap is never both a row and a member of a group — the same
       double-count `boardColumns` guards for sweeps. */
    /* nudge or close v1 · Phase 5 — a query whose "what you sent" was set aside is out (its own flag), one at a time */
    const matAside = materialsSetAside(taskFlags, (f) => { const fl = taskFlags.find((x) => x.taskType === f.taskType && x.queryId === f.queryId); return !!fl && isFlagSuppressing(fl, now.getTime(), subjectChange(fl, activities)?.ms); });
    const materialsGaps = queriesMissingMaterials({
      queries, activities, agents, manuscripts, displayName: agentPrimary,
    }).filter((g) => !matAside.has(g.queryId));
    if (isBulkMaterialsGap(materialsGaps.length)) {
      calculatedTasks.push({
        id: "task-materials-bulk",
        priority: "suggested",
        title: `${materialsGaps.length} queries have no record of what you sent`,
        description: `Fill them in together — the oldest first, where the details are hardest to recover.`,
        manuscriptTitle: "",
        context: `Record gap`,
        relatedRecordId: MATERIALS_BULK_RECORD_ID,
        taskType: "materials_unrecorded_bulk",
        actionLabel: "Record materials",
        actionPath: "todo"
      });
    } else {
      materialsGaps.forEach(g => {
        calculatedTasks.push({
          id: `task-materials-${g.queryId}`,
          priority: "suggested",
          title: `No record of what you sent ${g.agentName}`,
          description: `The query on '${g.manuscriptTitle}' went out without its materials recorded.`,
          manuscriptTitle: g.manuscriptTitle,
          context: `Record gap`,
          relatedRecordId: g.queryId,
          taskType: "materials_unrecorded",
          actionLabel: "Record materials",
          actionPath: "todo"
        });
      });
    }

    manuscripts.forEach(m => {
      const qCount = queries.filter(q => q.manuscriptId === m.id).length;
      if (m.status === ManuscriptStatus.READY_TO_QUERY && qCount === 0) {
        calculatedTasks.push({
          id: `task-query-start-${m.id}`,
          priority: "overdue",
          title: `Start querying for '${m.title}'`,
          description: `Your manuscript status is 'Ready to Query' but you haven't sent any submissions yet.`,
          manuscriptTitle: m.title,
          context: `Manuscript prepared`,
          relatedRecordId: m.id,
          taskType: "querying_unstarted",
          actionLabel: "Find Agents",
          actionPath: "agents"
        });
      }
    });

    /* To-do nudge or close v1 · Phase 5 — the gaps the writer answered "I don't know", one at a time (contactPrefs) */
    const hkSettled = contactPrefsOf(currentUser, now).settled;
    agents.forEach(a => {
      // Dream-agent nudge: 5★, stated open (the line says "is open to subs"), and not set aside.
      if (a.starRating === 5 && a.submissionStatus === SubmissionStatus.OPEN && !a.setAside) {
        const hasQuery = queries.some(q => q.agentId === a.id);
        if (!hasQuery) {
          calculatedTasks.push({
            id: `task-dream-agent-${a.id}`,
            priority: "suggested",
            title: `Query Dream Agent: ${agentPrimary(a)}`,
            description: `${agentPrimary(a)} is a 5★ fit for your catalog and is open to subs. Build a pitch!`,
            manuscriptTitle: manuscripts[0]?.title || "Your manuscript",
            context: `High-value match`,
            relatedRecordId: a.id,
            taskType: "dream_agent_unqueried",
            actionLabel: "Send Query",
            actionPath: "queries"
          });
        }
      }

      // Shared predicate — the SAME per-field list drives the drawer's needs-highlight + clearing.
      if (agentTaskNeeds(a, queries, hkSettled).length > 0) {
        calculatedTasks.push({
          id: `task-dq-${a.id}`,
          priority: "suggested",
          title: `Complete MSWL details for ${agentPrimary(a)}`,
          description: `Keep submission rules clean. Add guidelines or MSWL cues to secure your pitch.`,
          manuscriptTitle: "",
          context: `Research clean-up`,
          relatedRecordId: a.id,
          taskType: "data_quality_poor",
          actionLabel: "Edit Agent",
          actionPath: "agents"
        });
      }
    });

    /* Asked again v1 · Part 5 rule 2 — a request recorded twice: "Tidy {Agent}'s history", from the feed already held (no
       read). "They were two different requests" answers it for good (lib/requestPictures distinctOf), so no flag of its
       own is consulted below: the picture simply stops finding the pair. */
    for (const [qid, pair] of twicePairs(activities as unknown as FeedRow[], distinctOf(taskFlags))) {
      const q = queries.find((x) => x.id === qid);
      if (!q) continue;
      const ag = agents.find((x) => x.id === q.agentId);
      calculatedTasks.push({
        id: `task-twice-${qid}`,
        priority: "suggested",
        title: tidyTitle(ag ? agentPrimary(ag) : "the agent"),
        description: TIDY_SUB,
        manuscriptTitle: manuscripts.find((m) => m.id === q.manuscriptId)?.title || "",
        context: `Housekeeping · ${pair.kind}`,
        relatedRecordId: qid,
        taskType: TWICE_TASK,
        actionLabel: "Tidy",
        actionPath: "queries",
      });
    }

    // Suppression is now taskFlags-based (dismissedTasks absorbed): a derived task is hidden while a
    // matching flag is snoozed into the future (a far-future snooze reads as an indefinite mute).
    const nowMs = now.getTime();
    const mutedRules = currentUser?.mutedTaskRules ?? [];
    /* v5.1 §I.5 — the same list with the writer's STANCES applied but not the rule MUTES: what each switched-off rule
       would raise if it were back on ("Would raise · n tasks"), derived here because this is where tasks are made */
    const stanceKept = (t: Task) => {
      const flag = taskFlags.find(f => flagMatchesTask(f, t.taskType, t.relatedRecordId));
      /* nudge or close v1 · Phase 5 — the bulk card's own flag is not honoured: its gaps are each their own record */
      return !(flag && isFlagSuppressing(flag, nowMs, subjectChange(flag, activities)?.ms) && t.taskType !== "offer_received" && t.taskType !== "materials_unrecorded_bulk");
    };
    setTasksIgnoringMutes(calculatedTasks.filter(stanceKept));
    setTasksDerived(calculatedTasks);
    const activeTasks = calculatedTasks.filter(t => {
      const flag = taskFlags.find(f => flagMatchesTask(f, t.taskType, t.relatedRecordId));
      // Offers are EXEMPT from snooze-HIDING (journey-logic P4): "I need time" renders the card
      // QUIETER, never hidden — the flag survives to the board, which derives quiet/wake.
      /* v5.1 §I.2 — a dismissal holds only while nothing newer is stored on its query (`subjectChange`) */
      if (flag && isFlagSuppressing(flag, nowMs, subjectChange(flag, activities)?.ms) && t.taskType !== "offer_received" && t.taskType !== "materials_unrecorded_bulk") return false;
      // Rule-scope mute ("Stop asking → All of them"): silence the reminder everywhere from this one
      // point. data_quality_poor dies only when ALL its remaining gaps are muted (todoHousekeeping).
      const ag = t.taskType === "data_quality_poor" ? agents.find(a => a.id === t.relatedRecordId) : undefined;
      return taskSurvivesMute(t.taskType, ag, mutedRules, queries, hkSettled);
    });

    setTasks(activeTasks);
    /* To-do load v1 (B1) — ⚠️ SET HERE, IN THE SAME EFFECT AS `setTasks`, so the two commit together: "ready" can never
       be true over a list computed without every read it needs, nor a render before the list exists. */
    setTasksReady(collectionsReady && activitiesReady && userTasksReady && taskFlagsReady);
    /* ⚠️ `userTasks` IS A DEPENDENCY SINCE §3 — the close suggestion is suppressed by a scheduled
       reminder, so completing or deleting that reminder has to re-run this. Without it the
       suggestion would reappear only on the next unrelated change, which is the shape of a bug
       nobody can reproduce. */
  }, [queries, manuscripts, agents, taskFlags, activities, currentUser, userTasks, collectionsReady, activitiesReady, userTasksReady, taskFlagsReady]);

  /**
   * ══ §1 (provenance pack) · THE ONE-TIME EXPECTED-DATE MIGRATION ═════════════════════════════
   *
   * ⚠️ IT MOVES A FACT OUT OF THE WRONG FIELD, ONCE. Every stored `responseDeadline` is either the
   * AGENCY's window written down at create time — derivable now, so it goes — or something the
   * agency's window cannot explain, which as far as anything can tell is the writer's date and is
   * copied into the field that says so.
   *
   * ⚠️ THE PLAN IS LOGGED WHETHER OR NOT THE WRITES LAND, because until the rules carrying
   * `writerExpectedDate` are deployed every adopt is silently denied — and a migration that cannot
   * report what it intended is a migration nobody can check.
   *
   * ⚠️ SAFE TO RUN TWICE. A query that already carries a writer's date is only ever dropped, never
   * re-adopted, so a second pass cannot overwrite the first.
   *
   * ⚠️ AND IT NEEDS BOTH STORES LOADED. Running with `agents` empty would derive no window for any
   * query and adopt the entire database into the writer's field — the exact wrong attribution this
   * section exists to avoid, applied to everything at once.
   */
  const migratedExpected = useRef(false);
  useEffect(() => {
    if (!currentUser || migratedExpected.current) return;
    if (queries.length === 0 || agents.length === 0) return;
    migratedExpected.current = true;

    const plan = planExpectedDateMigration(
      queries as unknown as MigrationQuery[],
      (agentId) => agents.find((a) => a.id === agentId)?.responseTimeWeeks,
    );
    console.log(
      `[QueryHawk] expected-date migration — ${plan.drop.length} agency-derived date${plan.drop.length === 1 ? "" : "s"} dropped, `
      + `${plan.adopt.length} adopted as the writer's, of which ${plan.unresolvable.length} `
      + `unresolvable (agent states no window now, so the stored date is either the writer's or debris from a cleared one)`,
    );

    void (async () => {
      for (const id of plan.drop) {
        try {
          await updateDoc(doc(db, "users", currentUser.id, "queries", id), { responseDeadline: deleteField() });
        } catch (e) { handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/queries/${id}`); }
      }
      for (const { id, iso } of plan.adopt) {
        try {
          await updateDoc(doc(db, "users", currentUser.id, "queries", id), { writerExpectedDate: iso, responseDeadline: deleteField() });
        } catch (e) { handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/queries/${id}`); }
      }
      console.log("[QueryHawk] expected-date migration — writes attempted");
    })();
  }, [currentUser, queries, agents]);

  /**
   * ⚠️ SAMPLE PAGES IS RETIRED AS A MATERIAL TYPE (D9) — the materials are ARCHIVED, never deleted.
   *
   * The writer wrote that text. Archiving puts it in the shelf's archive drawer where they can
   * still read it and restore it; deleting it would take a piece of their own writing away to tidy
   * a model. Nothing else about it moves — the stored `bookVersionId` on an archived sample stays
   * exactly where it is (F-BH), because a migration that rewrites archived data is a worse thing
   * than a field nobody reads.
   *
   * ⚠️ AND NO PACKAGE DOCUMENT IS TOUCHED. `planSampleRetirement` reports which packages hold a
   * sample slot so the count can be checked against the recon, and writes none of them: the rules
   * freeze a sent package's slots so it keeps reporting what the agent actually received, and
   * dropping a slot from one would change that record. The slot simply stops being read.
   *
   * ⚠️ SAFE TO RUN TWICE — it only ever selects samples that are not already `Retired`.
   *
   * ⚠️ AND IT NEEDS THE STORES LOADED. Running with `versions` empty would plan nothing and report
   * zero, which reads exactly like "there were none" — so it waits, the same guard the
   * expected-date migration needs for the same reason.
   */
  const retiredSamples = useRef(false);
  useEffect(() => {
    if (!currentUser || retiredSamples.current) return;
    if (versions.length === 0) return;
    retiredSamples.current = true;

    const plan = planSampleRetirement(versions, packages);
    console.log(retirementReport(plan));
    if (plan.archive.length === 0) return;

    void (async () => {
      for (const id of plan.archive) {
        try {
          await updateDoc(doc(db, "users", currentUser.id, "versions", id), { status: "Retired" });
        } catch (e) { handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/versions/${id}`); }
      }
      console.log(`[QueryHawk] sample-pages retirement — ${plan.archive.length} archive write${plan.archive.length === 1 ? "" : "s"} attempted`);
    })();
  }, [currentUser, versions, packages]);

  /* ⚠️ THE RUNTIME REPAIR THAT LIVED HERE IS DELETED (clean-up pass, 28 Sep; Nick: "nothing is written
     behind the writer's back after every change"). It re-ran 1.5s after ANY change to agents,
     activities, manuscripts or queries, read every closed query's log each time, and wrote three
     things: an "Added" row for an agent matched by NAME (so a renamed agent got a second one), an
     "Added" row for a manuscript, and a status step for any query whose log had none — which
     re-created steps the writer had just deleted.
     - New records carry their own history: adding an agent writes `act-added-agent-<id>`, adding a
       manuscript writes its row with the manuscript's id, and imports seed their starting status.
     - The historical gaps are closed ONCE, by tests/e2e/migrateRecordCleanup.mts (reversible,
       counted): a starting step flagged `reconstructed` for an empty log, and "Added" rows by id.
     - Nothing remains to run "once per session": any backfill that ran on a reload would bring back
       an "Added" row the writer deleted, which the ruling forbids. */

  // The timer-based "cleanupCorruptedData" self-healing script that used to live here is
  // retired. Status, the pipeline dates, revisionRound, and hasAgentResponded are now DERIVED
  // from the activity log by recomputeQuery — the only writer of those fields — so the
  // status-vs-log desyncs it patched (leftover dates after undo, duplicate timeline rows,
  // contradictory entries) are structurally impossible rather than reactively repaired.

  // Translate raw Firebase auth error codes into clear, actionable messages.
  const friendlyAuthError = (code?: string): string => {
    switch (code) {
      case "auth/invalid-email":
        return "That email address doesn't look valid. Please check and try again.";
      case "auth/invalid-credential":
      case "auth/wrong-password":
        return "Incorrect email or password. Try again, or reset your password using “Forgot secret?”.";
      case "auth/user-not-found":
        return "No account found with that email. Switch to “Sign up” to create one.";
      case "auth/email-already-in-use":
        return "An account with this email already exists. Try logging in instead.";
      case "auth/missing-password":
        return "Please enter your password.";
      case "auth/weak-password":
        return "Please choose a password of at least 6 characters.";
      case "auth/too-many-requests":
        return "Too many attempts. Please wait a moment and try again.";
      case "auth/network-request-failed":
        return "Network error. Check your connection and try again.";
      default:
        return "Something went wrong while signing you in. Please try again.";
    }
  };

  const login = async (email: string, password?: string): Promise<boolean> => {
    const pass = password || "";
    try {
      await signInWithEmailAndPassword(auth, email, pass);
      return true;
    } catch (error: any) {
      // A failed sign-in is just a failed sign-in — surface a clear message and create nothing.
      // (Account creation lives only in signup().)
      console.error("Authentication login failures:", error);
      throw new Error(friendlyAuthError(error?.code));
    }
  };

  const resetPassword = async (email: string): Promise<void> => {
    if (!email) {
      throw new Error("Enter your email address first, then tap “Forgot secret?”.");
    }
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error: any) {
      throw new Error(friendlyAuthError(error?.code));
    }
  };

  const signup = async (name: string, email: string, password?: string): Promise<boolean> => {
    try {
      signupTempNameRef.current = name;
      sessionStorage.setItem("scriptally_new_signup", "true");
      const pass = password || "";
      await createUserWithEmailAndPassword(auth, email, pass);
      return true;
    } catch (error: any) {
      console.error("Sign up failure:", error);
      if (isNotInvited(error)) throw new NotInvitedError();
      throw new Error(friendlyAuthError(error?.code));
    }
  };

  /**
   * ⚠️ SIGNING OUT LANDS ON THE LANDING PAGE, NOT THE SIGN-IN FORM. Clearing the session alone left
   * the writer on `<Auth/>` — the app's answer to "who are you", offered to someone who had just
   * said they were leaving. `/` is a real page now (About, Pricing, Contact, the features), so the
   * way out ends somewhere you can read rather than at a form you just declined.
   *
   * ⚠️ IT IS A HARD NAVIGATION BECAUSE THE ROUTER IS NOT AVAILABLE HERE, and that is structural
   * rather than a preference: `DbProvider` is mounted ABOVE `BrowserRouter` in App.tsx, so this
   * function has no router context to navigate with. The reload is a fair price — it guarantees no
   * in-memory state outlives the account it belonged to, which is exactly the guarantee wanted at
   * this moment. `localStorage` survives it, so interface preferences (`sa.*`) are kept; the auth
   * listener has already dropped `scriptally_was_authed` and torn down every collection listener.
   *
   * ⚠️ ONE IMPLEMENTATION, EVERY ENTRY POINT. The account menu, the settings row and the mobile
   * "you" menu all call this — so where sign-out leaves you cannot differ by the door you used.
   */
  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Sign out process error:", e);
    } finally {
      // `finally`, not the try: a failed signOut still means the writer asked to leave, and
      // stranding them on a page for an account they believe they have left is the worse outcome.
      window.location.assign("/");
    }
  };


  // Add Manuscript Action with limits checks
  const addManuscript = async (
    m: Omit<Manuscript, "id" | "userId" | "statusChangedDate"> & { id?: string },
    bypassLimits: boolean = false
  ): Promise<{ success: boolean; error?: string; id?: string }> => {
    if (!currentUser) return { success: false, error: "Authentication status required." };

    const limitErr = bypassLimits ? null : manuscriptLimitError(entitlement.pro, manuscripts.length);
    if (limitErr) return { success: false, error: limitErr };

    /* ⚠️ SUCCESS IS THE MANUSCRIPT WRITE ALONE (timeline writer fix v1) — lib/manuscriptWrite.ts.
       The feed entry is narration: a failed one no longer reports a landed save as a failure, so the
       form's retry can no longer make a second manuscript. */
    return createManuscript(
      db, currentUser.id, m,
      (newMs) => addActivity({
        activityType: ActivityType.MANUSCRIPT_ADDED,
        description: `You added a new title ${newMs.title} to your manuscripts`,
        manuscriptId: newMs.id,
        ...manuscriptSubject(newMs),
        queryId: "",
        date: new Date().toISOString(),
        details: ""
      }),
      (e, op, path) => handleFirestoreError(e, op === "write" ? OperationType.WRITE : OperationType.UPDATE, path),
    );
  };

  const updateManuscript = async (id: string, fields: Partial<Manuscript>) => {
    if (!currentUser) return;
    const existingMs = manuscripts.find(m => m.id === id);
    if (!existingMs) return;
    const msTitle = existingMs.title;

    const hasStatusChanged = fields.status && fields.status !== existingMs?.status;
    const msChange = manuscriptChange(existingMs, fields as Record<string, unknown>);
    const updates = {
      ...fields,
      ...(hasStatusChanged ? { statusChangedDate: new Date().toISOString() } : {})
    };
    /* ⚠️ THE UPDATE DECIDES, THE FEED NARRATES (timeline writer fix v1) — lib/manuscriptWrite.ts.
       A comps-only write is list maintenance and narrates nothing — lib/manuscriptFeed.ts. */
    const landed = await updateManuscriptFields(
      db, currentUser.id, id, updates,
      /* Feed wording v1: what the save changed (title, status, else details); a save that changed nothing narrates nothing */
      narratesManuscriptWrite(fields) && msChange.changed.length > 0
        ? () => addActivity({
            activityType: ActivityType.MANUSCRIPT_UPDATED,
            description: "You updated a manuscript's details",
            manuscriptId: id,
            ...manuscriptSubject({ title: typeof fields.title === "string" ? fields.title : msTitle }),
            changed: msChange.changed,
            ...(msChange.previousName ? { previousName: msChange.previousName } : {}),
            ...(msChange.changedTo ? { changedTo: msChange.changedTo } : {}),
            queryId: "",
            date: new Date().toISOString(),
            details: ""
          })
        : null,
      (e, op, path) => handleFirestoreError(e, op === "write" ? OperationType.WRITE : OperationType.UPDATE, path),
    );
    /* first visit v2 (Part I): the writer's first comparable title, on any manuscript */
    if (landed && Array.isArray(fields.comps) && fields.comps.length > 0 && manuscripts.every((m) => manuscriptComps(m).length === 0)) {
      logEvent(currentUser.id, "first_comp", eventPath(currentUser, existingMs));
    }
  };

  /**
   * A manuscript write that does NOT narrate itself into the activity feed. See the interface note.
   *
   * ⚠️ IT STILL STAMPS `statusChangedDate` when the status moves, because that stamp is DATA the
   * plate and the tiles read — not narration. Dropping it here would make a quiet status change
   * produce a manuscript whose stamp disagrees with its status.
   */
  const updateManuscriptQuiet = async (id: string, fields: Partial<Manuscript>) => {
    if (!currentUser) return;
    const existingMs = manuscripts.find(m => m.id === id);
    if (!existingMs) return;
    try {
      const hasStatusChanged = fields.status && fields.status !== existingMs.status;
      await updateDoc(doc(db, "users", currentUser.id, "manuscripts", id), {
        ...fields,
        ...(hasStatusChanged ? { statusChangedDate: new Date().toISOString() } : {}),
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/manuscripts/${id}`);
    }
  };

  // Set (or clear, with "") the manuscript's chosen active package. Direct write — no MANUSCRIPT_UPDATED
  // activity (this is a quiet preference, not an edit). One field = inherently single-writer.
  const setActivePackage = async (manuscriptId: string, packageId: string) => {
    if (!currentUser) return;
    try {
      /* "" means NONE, and none is the key's absence (packages v2): a stored "" would be a second way of
         saying it, and `resolveActivePackage` would have to know both */
      await updateDoc(doc(db, "users", currentUser.id, "manuscripts", manuscriptId), { activePackageId: packageId || deleteField() });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/manuscripts/${manuscriptId}`);
    }
  };

  // Delete a list of doc refs, batched (Firestore caps a batch at 500 writes, so larger cascades
  // split). Callers order the PARENT ref LAST so a mid-way failure leaves the parent — and a clean
  // retry — intact rather than half-deleting it (D2: no un-batched sequential half-deletes).
  const commitDeletesInBatches = async (refs: DocumentReference[]) => {
    for (const chunk of chunkArray(refs, 450)) {
      const batch = writeBatch(db);
      for (const ref of chunk) batch.delete(ref);
      await batch.commit();
    }
  };

  const deleteManuscript = async (id: string) => {
    if (!currentUser) return;
    const uid = currentUser.id;
    // Capture title + query count BEFORE the cascade removes them — for the durable delete record.
    const msTitle = manuscripts.find(m => m.id === id)?.title || "a manuscript";
    const msSubject = manuscriptSubject(manuscripts.find(m => m.id === id));
    // The ordered plan (cascade.ts, unit-locked): versions + packages → queries (each preceded by its
    // live-fetched activity subcollection) → global-feed projections → taskFlag stances (6A: stances
    // die with their records) → THE MANUSCRIPT LAST, so a mid-way failure leaves it (and a retry)
    // intact — children can be stranded but never orphaned.
    const plan = cascadePlan("manuscript", id, { queries, activities, taskFlags, versions, packages, attachments });
    const qIds = plan.queryIds;
    /**
     * ⚠️ THE BLOBS GO BEFORE THE BATCH THAT REMOVES THEIR RECORDS, which is the ruled order stated
     * concretely: object first, then its Firestore record, the manuscript last. A failure here
     * strands a RECORD — visible in the list, retryable, cheap. The reverse strands a BLOB:
     * invisible and billed. Always fail toward the thing you can see.
     *
     * ⚠️ AND A FAILED BLOB DOES NOT STOP THE DELETE. Refusing to remove a manuscript because one
     * object is stuck is worse than the orphan — the writer is left unable to finish an action they
     * confirmed, with no way to correct it.
     */
    const orphanedBlobs: string[] = [];
    for (const a of attachments.filter((x) => x.manuscriptId === id)) {
      try {
        await deleteObject(storageRef(getStorage(app), a.storagePath));
      } catch (e) {
        orphanedBlobs.push(a.storagePath);
        console.error(`[attachments] blob delete failed during cascade: ${a.storagePath}`, e);
      }
    }

    try {
      const refs: DocumentReference[] = [];
      // The manuscripts/{id}/notes subcollection is RETIRED (rules default-deny it — Tier 2 ·
      // Phase 6), so the cascade no longer collects it. Legacy note docs stay put, orphaned by
      // design: unreadable, unwritable, and undeleted.
      for (const d of plan.docs) {
        if (d.col === "queries") {
          const actSnap = await getDocs(collection(db, "users", uid, "queries", d.id, "activity"));
          actSnap.forEach(a => refs.push(a.ref));
        }
        refs.push(doc(db, "users", uid, d.col, d.id));
      }
      await commitDeletesInBatches(refs);

      // Durable record of the permanent delete (parity with deleteAgent): global activities feed with
      // NO queryId, so the cascade can't purge it and it outlives the manuscript + its queries.
      // Best-effort — a failed log must never surface as a failed delete (the delete already committed).
      const qn = qIds.length;
      const detail = qn > 0 ? ` (and ${qn} quer${qn > 1 ? "ies" : "y"} removed)` : "";
      /**
       * ⚠️ THE ORPHANS RIDE THE DURABLE RECORD, so "log and continue" is retrievable in the app
       * rather than only in a console nobody has open. `details` is already allowlisted, so this
       * needs no rules change — the alternative was a diagnostics collection, which is a new
       * collection, a new match block and a deploy, for a case that should be rare.
       */
      const orphanNote = orphanedBlobs.length
        ? `${orphanedBlobs.length} file${orphanedBlobs.length > 1 ? "s" : ""} could not be removed from storage: ${orphanedBlobs.join(", ")}`
        : "";
      const deleteRecord = await addActivity({
        activityType: ActivityType.MANUSCRIPT_DELETED,
        description: `You deleted “${msTitle}”${detail}`,
        manuscriptId: "",
        ...msSubject,
        ...removedOf(qn),
        queryId: "",
        date: new Date().toISOString(),
        details: orphanNote,
      });
      /* ⚠️ LOGGED, NOT SWALLOWED. The delete itself still stands; but this record is the only durable
         trace of an orphaned blob, so a failure to write it is said out loud. addActivity RESOLVES
         `{ success: false }` rather than rejecting (timeline writer fix v1), so this checks the result —
         a `.catch` here would never run. */
      if (!deleteRecord.success) {
        console.error(
          `[attachments] the delete record could not be written; ` +
          (orphanedBlobs.length
            ? `THE ONLY REMAINING TRACE OF ${orphanedBlobs.length} ORPHANED BLOB(S) IS THIS LINE: ${orphanedBlobs.join(", ")}`
            : "no orphans to report"),
          deleteRecord.error,
        );
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `users/${uid}/manuscripts/${id}`);
    }
  };

  /* ── Attachments ─────────────────────────────────────────────────────────────────────────────
   *
   * ⚠️ THESE THROW RATHER THAN SWALLOW, DELIBERATELY, AND IT IS THE ONE PLACE IN THIS FILE THAT
   * DOES. `handleFirestoreError` is right for a field edit nobody is watching; here the caller has
   * to be able to tell a file that landed from one that did not. A swallowed rejection returns
   * successfully, and the UI then shows a file the writer does not have.
   */

  /**
   * Blob first, then the record — the same order the deletion cascade uses, for the same reason.
   *
   * ⚠️ AND THE RECORD'S FAILURE UNDOES THE BLOB, BEST-EFFORT. A record write can be denied while the
   * upload succeeded (a rules drift, a malformed field), which would leave a file nothing points at:
   * invisible, billed, and undiscoverable. So a failed record deletes the object it was going to
   * describe. If THAT fails too the orphan is real, and it is logged with its full path rather than
   * swallowed — an orphan you can find is a different problem from one you cannot.
   */
  const addAttachment = async (manuscriptId: string, file: File, onProgress?: (pct: number) => void): Promise<Attachment> => {
    if (!currentUser) throw new Error("Not signed in.");
    const uid = currentUser.id;
    const id = newAttachmentId();
    const path = attachmentStoragePath(uid, manuscriptId, id);
    const objectRef = storageRef(getStorage(app), path);

    /* ⚠️ RESUMABLE FOR THE PROGRESS EVENTS ONLY — `uploadBytes` resolves with no intermediate
       state, and a 25 MB file over a slow line with no feedback reads as a hang. The task is still
       awaited to completion; nothing here resumes anything across a reload. */
    const task = uploadBytesResumable(objectRef, file, { contentType: file.type });
    if (onProgress) {
      task.on("state_changed", (snap) => {
        onProgress(snap.totalBytes ? Math.round((snap.bytesTransferred / snap.totalBytes) * 100) : 0);
      });
    }
    await task;

    const record: Attachment = {
      id, userId: uid, manuscriptId,
      fileName: file.name,
      size: file.size,
      contentType: file.type,
      storagePath: path,
      uploadedAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, "users", uid, "attachments", id), record);
    } catch (e) {
      await deleteObject(objectRef).catch((cleanupError) => {
        console.error(
          `[attachments] ORPHANED BLOB — the record write failed and the object could not be removed. ` +
          `Path: ${path}`, cleanupError,
        );
      });
      throw e;
    }
    return record;
  };

  /**
   * ⚠️ BLOB FIRST, THEN THE RECORD, AND A FAILED BLOB DOES NOT STOP THE RECORD GOING. Deleting the
   * object first means a failure strands a RECORD — visible in the list, retryable, cheap. The
   * reverse strands a BLOB: invisible and billed. Always fail toward the thing you can see.
   *
   * ⚠️ AND THE FAILURE IS LOGGED WITH ITS PATH, NEVER JUST `.catch(() => {})`. A dropped failure is
   * indistinguishable from no failure, which is the same problem as a silent orphan one level up.
   */
  const deleteAttachment = async (id: string): Promise<void> => {
    if (!currentUser) throw new Error("Not signed in.");
    const uid = currentUser.id;
    const record = attachments.find((a) => a.id === id);
    if (record) {
      await deleteObject(storageRef(getStorage(app), record.storagePath)).catch((e) => {
        console.error(
          `[attachments] blob delete failed; removing the record anyway and leaving an orphan. ` +
          `Path: ${record.storagePath}`, e,
        );
      });
    }
    await deleteDoc(doc(db, "users", uid, "attachments", id));
  };

  /** A short-lived download URL. Throws, so a broken link surfaces rather than rendering as href="". */
  const attachmentUrl = async (a: Attachment): Promise<string> =>
    getDownloadURL(storageRef(getStorage(app), a.storagePath));

  // Shelve / reactivate — writes the single `shelved` overlay flag (reversible). No cascade, no
  // activity-log noise: queries, stats, and history are all kept; only the picker/suggestions hide it.
  const setManuscriptShelved = async (id: string, shelved: boolean) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, "users", currentUser.id, "manuscripts", id), { shelved });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/manuscripts/${id}`);
    }
  };

  // Version Actions
  const addVersion = async (v: Omit<ManuscriptVersion, "id" | "userId" | "createdDate">): Promise<string> => {
    if (!currentUser) return "";
    const id = "ver-" + Math.random().toString(36).substr(2, 9);
    const newVer: ManuscriptVersion = {
      ...v,
      id,
      userId: currentUser.id,
      createdDate: new Date().toISOString()
    };
    try {
      await setDoc(doc(db, "users", currentUser.id, "versions", id), newVer);
      /* first visit v2 (Part I): the writer's first query letter */
      if (v.componentType === ComponentType.QUERY_LETTER && !versions.some((x) => x.componentType === ComponentType.QUERY_LETTER)) {
        logEvent(currentUser.id, "first_letter", eventPath(currentUser, manuscripts.find((m) => m.id === v.manuscriptId)));
      }
      return id; // returned so a build-slot "+ New …" can auto-select the freshly created version
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}/versions/${id}`);
      return "";
    }
  };

  /**
   * ⚠️ THE IMPLEMENTATION'S FIELD SET WAS NARROWER THAN THE INTERFACE ALREADY DECLARED — it accepted
   * four keys where the context type promised seven. Widened to match, additively, plus the flow
   * pack's `wordCount`. Nothing that compiled before stops compiling; callers simply get the fields
   * the type has been advertising all along.
   *
   * ⚠️ AND IT TAKES `FieldValue`, SO A MODE SWITCH CAN **UNSET** RATHER THAN ZERO. Turning a pasted
   * material into a name-only one has to clear the body and its word count, and writing `0` there
   * would state that the document contains no words rather than that we have not read it. The rules'
   * `wordCount is int` check rejects a literal null, so `deleteField()` is the only honest way to say
   * "not applicable" — the same absent-means-absent idiom as `starRating` and `responseTimeWeeks`.
   */
  const updateVersion = async (
    id: string,
    fields: Partial<Record<
      "versionName" | "contentDraft" | "fileAttached" | "fileName" | "notes" | "contentType" | "contentLink" | "wordCount" | "compIds" | "changes"
      | "includes" | "letterFile" | "letterFileAt",
      unknown
    >>,
    opts?: { restoring?: boolean },
  ): Promise<string | null> => {
    if (!currentUser) return "Authentication required.";
    /* ⚠️ A SENT VERSION'S CONTENT NEVER CHANGES (Part B §B2). An edit makes the next version — the
       caller's job, through `addVersion`; this refusal is the backstop that says so rather than
       rewriting what an agent received. A rename and the writer's note are labels, not content. */
    const content = (["contentDraft", "fileAttached", "fileName", "contentType", "contentLink", "wordCount"] as const).some((k) => k in fields);
    /* Query letters v2.1: ONE exception, `contentWriteAllowed` — a sent version whose saved text is empty may have its text
       added once (and that add undone); once it has text it is fixed like any other. */
    if (content && isVersionSent(id, queries, packages) && !contentWriteAllowed({
      sent: true, savedText: versions.find((v) => v.id === id)?.contentDraft,
      hasIncomingText: "contentDraft" in fields, incomingText: fields.contentDraft, restoring: opts?.restoring,
    })) {
      return "This version has been sent, so its content stays as it went. Edit it to make the next version.";
    }
    /* ⚠️ A SENT LETTER'S RECORDED COMPS ARE FIXED (comps v25, Part A). A change is a new version of the
       letter. A sent letter with nothing recorded accepts one save. `restoring` is the Undo of that
       one save, which puts the record back as it was; the rules cannot enforce any of this. */
    if ("compIds" in fields && !opts?.restoring) {
      const letter = versions.find((v) => v.id === id);
      if (letter && letterFixed(letter, queries, versions, packages)) {
        return "This letter has gone out, so its comps are fixed. Make a new version of the letter to change them.";
      }
    }
    try {
      await updateDoc(doc(db, "users", currentUser.id, "versions", id), fields);
      return null;
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/versions/${id}`);
      return "Couldn't save that change.";
    }
  };

  const deleteVersion = async (id: string): Promise<boolean> => {
    if (!currentUser) return false;
    /* ⚠️ NO `alert()` HERE ANY MORE, and the alert was the struck D9 model wearing a browser dialog:
       "this version is locked in one of your packages — modify or retire the package before
       deleting" told the writer to go and dismantle something in order to tidy something else.
       Ruling 2 replaced that with archiving, so the refusal is now a RESULT the caller acts on
       rather than a dead end. Nothing called this function at the time it was rewritten — the three
       `onDeleteVersion` chains are all fed by PkgLab's local state — so a stale guard was free to
       sit here contradicting the live model until someone wired it up and was surprised. */
    const held = packagesUsingVersion(id, packages).length > 0;
    if (held) return false;
    try {
      await deleteDoc(doc(db, "users", currentUser.id, "versions", id));
      return true;
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `users/${currentUser.id}/versions/${id}`);
      return false;
    }
  };

  const archiveVersion = async (id: string) => {
    if (!currentUser) return;
    try {
      /* One field, one document. `status` is in the versions update allowlist — it had to ride the
         same commit as the field itself, or hasOnly would deny every archive silently (the F7
         shape, one collection along). */
      await updateDoc(doc(db, "users", currentUser.id, "versions", id), { status: "Retired" });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/versions/${id}`);
    }
  };

  /**
   * ⚠️ `"Active"`, NOT `deleteField()`. Absent also means active (see `RecordStatus`), so removing
   * the key would work — but it would make a restored record indistinguishable from one that was
   * never archived, and the two are different histories. Writing the value states what happened.
   */
  const restoreVersion = async (id: string) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, "users", currentUser.id, "versions", id), { status: "Active" });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/versions/${id}`);
    }
  };

  // Package Action with Pro checking
  const addPackage = async (p: Omit<SubmissionPackage, "id" | "userId" | "status" | "createdDate">): Promise<{ success: boolean; error?: string; id?: string }> => {
    if (!currentUser) return { success: false, error: "Authentication required." };

    /* plan rules v1: the one resolver (lib/entitlements.ts) — founding, Pro or trial. Materials shelves v1 (Nick's
       correction 2): while MATERIALS_ALL_OPEN is on, every account may save one (lib/materialsOpen `packageWriteOpen`
       with the resolver's "no"); off, this is today's refusal. The resolver itself is unchanged. */
    if (!packagesUnlocked(entitlement)) {
      if (!packageWriteOpen(false)) {
        return {
          success: false,
          error: "Submission packages are part of Pro. On Free, the packages you made stay readable."
        };
      }
    }

    const id = "pkg-" + Math.random().toString(36).substr(2, 9);
    /* ⚠️ A BLANK `otherMaterials` IS OMITTED, NOT WRITTEN. Firestore rejects `undefined` outright,
       and a stored `""` would be indistinguishable from a writer who typed nothing on purpose —
       `isValidPackage` therefore gates the key with `hasAny`, and absence is the honest encoding. */
    const other = p.otherMaterials?.trim();
    const newPkg: SubmissionPackage = {
      ...p,
      ...(other ? { otherMaterials: other } : {}),
      id,
      userId: currentUser.id,
      status: "Active",
      createdDate: new Date().toISOString(),
      /* Every package starts at its 1st edition. The list itself is written at the first bump —
         until then `editionsOf` synthesises it from the live slots, which an unsent draft may still
         change without starting anything. */
      edition: 1,
    };
    if (!other) delete (newPkg as { otherMaterials?: string }).otherMaterials;

    try {
      await setDoc(doc(db, "users", currentUser.id, "packages", id), newPkg);
      return { success: true, id };
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}/packages/${id}`);
      return { success: false, error: "Database transaction error." };
    }
  };

  /**
   * ⚠️ THE LOCK IS CHECKED HERE AND IN THE RULES, and neither is redundant. The rule is the
   * guarantee — it cannot be talked out of by a bug in this file. This check is the EXPLANATION:
   * without it a refused write comes back from three layers away as "Database transaction error",
   * which is what made the reported fault read as silence rather than as a rule.
   *
   * ⚠️ IT RETURNS THE REASON RATHER THAN THROWING OR SHRUGGING. A caller that cannot tell a refusal
   * from a success closes its form on a write it never made — the silent-denial family this page has
   * already been bitten by twice.
   */
  const updatePackage = async (
    id: string,
    fields: Partial<Pick<SubmissionPackage, "packageName" | "queryLetterVersionId" | "synopsisVersionId" | "samplePagesVersionId" | "otherMaterials" | "bookVersionId" | "note" | "noteEditedAt" | "icon" | "colour" | "extraIds">>,
  ): Promise<string | null> => {
    if (!currentUser) return "Authentication required.";
    const live = packages.find((p) => p.id === id);
    /* ⚠️ SUBMISSION PACKAGES v40: A PACKAGE THAT HAS GONE OUT IS LOCKED, AND NOTHING STARTS AN EDITION ANY MORE.
       Its letter, synopsis, pages and extras never change again; a change is a new package made from it
       ("New package from this"). The name, the note and the icon are filing, outside the lock. The rules say the same
       thing; this says it in words, so a refusal never reaches the writer as "Database transaction error".
       The one exception is the other-materials migration: a package written before named extras gains `extraIds`
       ONCE, naming what its `otherMaterials` text already says — what went does not change. */
    if (live && isPackageLocked(live)) {
      const contents = ["queryLetterVersionId", "synopsisVersionId", "samplePagesVersionId", "bookVersionId", "otherMaterials", "extraIds"] as const;
      const migration = Object.keys(fields).length === 1 && "extraIds" in fields && live.extraIds === undefined;
      const changes = contents.some((k) => k in fields && JSON.stringify(fields[k] ?? "") !== JSON.stringify(live[k] ?? ""));
      if (changes && !migration) return `${LOCKED_NOTE}. ${LOCKED_WHY}`;
    }
    /* ⚠️ CLEARING A FREE-TEXT FIELD IS AN UNSET, NOT AN EMPTY STRING. The caller sends what the
       input holds; the conversion lives here so no caller can drift. The three version slots use
       `""` as their sentinel and `deleteField()` on one of THOSE would fail `isValidPackage`,
       which requires the key present — so the unsettable set is named rather than assumed.

       ⚠️ AND `note` TAKES `noteEditedAt` WITH IT. A stamp surviving a cleared note would have the
       drawer's footer state when a note that no longer exists last changed. */
    const payload: Record<string, unknown> = { ...fields };
    for (const k of ["otherMaterials", "note"] as const) {
      if (!(k in fields)) continue;
      const t = (fields[k] as string | undefined)?.trim();
      payload[k] = t ? t : deleteField();
      if (k === "note" && !t) payload.noteEditedAt = deleteField();
    }
    if (live && !isPackageLocked(live) && live.editions?.length && contentsChanged(live, { ...live, ...fields })) {
      /* an unsent draft changed: a stored 1st edition would now describe contents nobody received */
      payload.editions = deleteField();
    }
    try {
      await updateDoc(doc(db, "users", currentUser.id, "packages", id), payload);
      return null;
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/packages/${id}`);
      return "Couldn't save that change.";
    }
  };


  /**
   * ⚠️ THE LINK AND THE STAMP IN ONE COMMIT. `updateQuery` is a single `updateDoc`, so calling it and
   * then stamping would leave a window where a query renders a package's LIVE contents while that
   * package can still change under it. A `writeBatch` across the two documents closes it — the same
   * shape `commitQueryEdits` already uses for the drawer's path.
   *
   * ⚠️ AND `materialsLinkWrites` DECIDES BOTH FIELDS, never this function. A query holds a package
   * OR its own materials; the one derivation that enforces that is the one that writes it, so the
   * pane and the drawer cannot come to disagree about what "attached" means.
   *
   * ⚠️ THE STAMP IS ASKED FOR ONLY WHEN THE PACKAGE IS UNSTAMPED. Re-stamping is DENIED by the rule
   * and a denied write fails the WHOLE batch — which would refuse the writer's correction too.
   */
  const setQueryPackage = async (queryId: string, packageId: string): Promise<string | null> => {
    if (!currentUser) return "Authentication required.";
    const patch = materialsLinkWrites({ packageId, materials: [] });
    const target = packageId ? packages.find((p) => p.id === packageId) ?? null : null;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, "users", currentUser.id, "queries", queryId), patch);
      if (target && !isPackageLocked(target)) {
        batch.update(doc(db, "users", currentUser.id, "packages", target.id),
          { firstSentAt: new Date().toISOString() });
      }
      await batch.commit();
      return null;
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/queries/${queryId}`);
      return "Couldn't change the package.";
    }
  };

  const deletePackage = async (id: string): Promise<boolean> => {
    if (!currentUser) return false;
    /* A last check before an irreversible act — not the model. See the interface note above. */
    if (queries.some((q) => q.packageId === id)) return false;
    try {
      await deleteDoc(doc(db, "users", currentUser.id, "packages", id));
      return true;
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `users/${currentUser.id}/packages/${id}`);
      return false;
    }
  };

  /** The inverse of `retirePackage` — same shape, same reasoning as `restoreVersion`. */
  const restorePackage = async (id: string) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, "users", currentUser.id, "packages", id), { status: "Active", retiredAt: deleteField() });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/packages/${id}`);
    }
  };

  /**
   * THE UNDO OF AN EDIT THAT STARTED AN EDITION. Writing the old slots back through `updatePackage`
   * would be another contents change and start a THIRD edition; this puts the package back exactly —
   * slots, number and list — so the edition the undo removes never existed. Refused once any query has
   * gone out with that edition, because then it did exist.
   */
  const revertPackageEdition = async (prev: SubmissionPackage): Promise<string | null> => {
    if (!currentUser) return "Authentication required.";
    const live = packages.find((p) => p.id === prev.id);
    const liveEd = typeof live?.edition === "number" ? live.edition : 1;
    if (queries.some((q) => (q.sentPackageId || q.packageId) === prev.id && (q.sentPackageEdition ?? 1) === liveEd && liveEd > (prev.edition ?? 1))) {
      return `A query has already gone out with this edition, so it stays.`;
    }
    const payload: Record<string, unknown> = {
      packageName: prev.packageName,
      queryLetterVersionId: prev.queryLetterVersionId,
      synopsisVersionId: prev.synopsisVersionId,
      bookVersionId: prev.bookVersionId || deleteField(),
      otherMaterials: prev.otherMaterials?.trim() || deleteField(),
      note: prev.note?.trim() || deleteField(),
      noteEditedAt: prev.noteEditedAt || deleteField(),
      edition: prev.edition ?? deleteField(),
      editions: prev.editions?.length ? prev.editions : deleteField(),
    };
    try {
      await updateDoc(doc(db, "users", currentUser.id, "packages", prev.id), payload);
      return null;
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/packages/${prev.id}`);
      return "Couldn't undo that change.";
    }
  };

  /** Retire instead of Delete (Part B §B3): the queries sent with it go on pointing here. */
  const retirePackage = async (id: string) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, "users", currentUser.id, "packages", id), { status: "Retired", retiredAt: new Date().toISOString() });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/packages/${id}`);
    }
  };

  /**
   * THE STALE-STAMP RULE (Nick, 28 Sep). A package's first-sent lock is a fact about a query that
   * went out with it; when undo or a correction leaves NO query pointing at it — `packageId` or
   * `sentPackageId` — the lock is lifted. Read from the SERVER, never local state, which may not yet
   * hold the undo that made it stale. A based-on query never sent the package and does not hold it.
   *
   * ⚠️ AND THE OTHER DIRECTION TOO: undoing a correction puts a query back on a package whose stamp
   * the correction lifted, so a package that IS pointed at and is unstamped is stamped again. One
   * reconciliation, both ways, so no undo can leave a sent package editable. Returns what moved.
   */
  const reconcileStamps = async (pkgIds: string[]): Promise<{ lifted: string[]; stamped: string[] }> => {
    if (!currentUser) return { lifted: [], stamped: [] };
    const lifted: string[] = [];
    const stamped: string[] = [];
    for (const id of [...new Set(pkgIds.filter(Boolean))]) {
      try {
        const snap = await getDoc(doc(db, "users", currentUser.id, "packages", id));
        if (!snap.exists()) continue;
        const stampedNow = !!(snap.data() as SubmissionPackage).firstSentAt;
        const col = collection(db, "users", currentUser.id, "queries");
        const [a, b] = await Promise.all([
          getDocs(fsQuery(col, where("packageId", "==", id))),
          getDocs(fsQuery(col, where("sentPackageId", "==", id))),
        ]);
        const held = !a.empty || !b.empty;
        if (stampedNow && !held) {
          await updateDoc(doc(db, "users", currentUser.id, "packages", id), { firstSentAt: deleteField() });
          lifted.push(id);
        } else if (!stampedNow && held) {
          await updateDoc(doc(db, "users", currentUser.id, "packages", id), { firstSentAt: new Date().toISOString() });
          stamped.push(id);
        }
      } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/packages/${id}`);
      }
    }
    return { lifted, stamped };
  };

  // Agent Actions (no plan limit)
  const addAgent = async (
    a: Omit<Agent, "id" | "userId" | "dateAdded" | "lastCheckedDate"> & { id?: string },
    bypassLimits: boolean = false
  ): Promise<{ success: boolean; error?: string; id?: string }> => {
    if (!currentUser) return { success: false, error: "Not logged in." };

    /* ⚠️ v152.2 §1.7 (Nick, 6 Nov) — A NAME THAT MATCHES AN EXISTING AGENT, IGNORING CASE AND SPACES, MERGES INTO IT rather
       than making a second record (a "PRIYA RAMAN" with no agency beside Priya Raman of Raman & Rowe). The import paths'
       own rule, `sameAgent`: the same name, and the same agency or either side giving none. An explicit id (an import
       that has already decided) is written as asked. */
    if (!a.id && (a.name ?? "").trim()) {
      const twin = findExistingAgent(agents, { name: a.name, agency: a.agency });
      if (twin) return { success: true, id: twin.id };
    }

    /* ⚠️ PLAN RULES v1.1 (13 Nov, Nick) — THERE IS NO AGENT LIMIT on any plan; the plan table says "Unlimited" on both.
       `bypassLimits` is kept for the callers that pass it and limits nothing here. planLimits.test.ts fails on a cap. */
    void bypassLimits;

    const id = a.id || "agent-" + Math.random().toString(36).substr(2, 9);
    const rawAg: Agent = {
      ...a,
      id,
      userId: currentUser.id,
      dateAdded: new Date().toISOString(),
      lastCheckedDate: new Date().toISOString()
    } as any;

    // Sanitize the object to remove any 'undefined' properties before writing to Firestore
    const newAg: any = {};
    Object.keys(rawAg).forEach(k => {
      if ((rawAg as any)[k] !== undefined) {
        newAg[k] = (rawAg as any)[k];
      }
    });

    let writeSuccess = false;
    try {
      await setDoc(doc(db, "users", currentUser.id, "agents", id), newAg);
      writeSuccess = true;
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}/agents/${id}`);
      return { success: false, error: "Database storage failed." };
    }

    if (writeSuccess) {
      /* ⚠️ KEYED BY THE AGENT'S ID (clean-up pass, 28 Sep): the row is found by id, never by the name
         in its sentence, so renaming the agent can never make it look missing and grow a second. */
      /* ⚠️ NARRATION (timeline writer fix v1): the agent already landed; a missing entry cannot fail the add. */
      await narrate(() => addActivity({
        id: `act-added-agent-${id}`,
        activityType: ActivityType.AGENT_ADDED,
        description: newAg.name?.trim()
          ? `Added ${newAg.name} at ${newAg.agency}`
          : `Added ${newAg.agency}`,
        manuscriptId: "",
        ...agentSubject(newAg),
        queryId: "",
        date: new Date().toISOString(),
        details: ""
      }), `agent ${id} added`);
      /* Dashboard first visit v1 (Part B): the writer's first agent is the dashboard's first-win stamp */
      if (isFirstAgentWin(agents.length)) {
        noteFirstWin({ kind: "agent", uid: currentUser.id, msId: null, ...winCopy.agent(newAg.name ?? "", newAg.agency ?? "") });
        /* first visit v2 (Part I) */
        logEvent(currentUser.id, "first_agent", eventPath(currentUser, activeManuscriptOf(manuscripts)));
      }
      return { success: true, id };
    }
    return { success: false, error: "Operation failed." };
  };

  // Deliberately NO lastCheckedDate stamp anywhere in this function: the field means "last
  // VERIFIED", and an edit is not a verification (see the Agent type + saveAgentEdits, which
  // states the same rule). Creation stamps it (addAgent); a future explicit "mark as checked"
  // action is the only other legitimate writer. Comment kept ABOVE the function so the artefact
  // lock (agentLastChecked.test.ts) can assert the body never mentions the field.
  const updateAgent = async (id: string, fields: Partial<Agent>, opts: { quiet?: boolean } = {}) => {
    if (!currentUser) return;
    const existingAgent = agents.find(a => a.id === id);
    if (!existingAgent) return;

    let writeSuccess = false;
    try {
      await updateDoc(doc(db, "users", currentUser.id, "agents", id), { ...fields });
      writeSuccess = true;
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/agents/${id}`);
    }

    /* Feed wording v1 — ONE row per save, saying which groups changed (lib/feedHouse `agentUpdateActivity`); a save
       that changed nothing, or only notes, writes none. `quiet`: a sweep writes its own one row for the lot.
       ⚠️ NARRATION (timeline writer fix v1): the update already landed; a missing entry cannot fail it. */
    if (writeSuccess && !opts.quiet) {
      const act = agentUpdateActivity(existingAgent, fields as Record<string, unknown>, new Date().toISOString());
      if (act) await narrate(() => addActivity(act), `agent ${id} updated`);
    }
  };

  // The Edit Agent panel's write path (Prompt 2 UI calls this via useScriptAllyDb). Sanitises the
  // patch (strips undefined, "Not set" → deleteField, guards the rule-enforced fields) and commits
  // via writeBatch, leaving the `extraWrites` seam for the Prompt-3 deadline fan-out. Distinct from
  // `updateAgent` (left untouched for its existing callers); returns a typed { ok } result.
  const saveAgentEdits = (
    agentId: string,
    patch: AgentEditPatch,
    extraWrites: AgentExtraWrite[] = []
  ): Promise<SaveAgentResult> => {
    if (!currentUser) return Promise.resolve({ ok: false, error: "Not signed in." });

    // responseTimeWeeks deadline fan-out (Prompt 3): a NUMERIC turnaround change recomputes the
    // denormalised responseDeadline on this agent's QUERIED queries that already carry one, in the
    // SAME atomic batch as the agent write. Computed in this funnel (not the drawer) so Firestore
    // stays out of the component — the ref factory and the agent's live queries only exist here.
    // "Not set" (null) and a no-op (same number) produce no query writes; computeAgentDeadlineWrites
    // owns the QUERIED ∩ has-deadline filter.
    let allExtra = extraWrites;
    const prevWeeks = agents.find(a => a.id === agentId)?.responseTimeWeeks;
    if (typeof patch.responseTimeWeeks === "number" && patch.responseTimeWeeks !== prevWeeks) {
      const fanOut = computeAgentDeadlineWrites(
        queries.filter(q => q.agentId === agentId),
        patch.responseTimeWeeks,
        (queryId) => doc(db, "users", currentUser.id, "queries", queryId),
      );
      allExtra = extraWrites.concat(fanOut);
    }

    const stored = agents.find(a => a.id === agentId);
    return commitAgentEdits(db, currentUser.id, agentId, patch, allExtra).then(async (res) => {
      /* Feed wording v1: the same one row as every agent save; narration never fails the save */
      const act = "error" in res || !stored ? null : agentUpdateActivity(stored, patch as Record<string, unknown>, new Date().toISOString());
      if (act) await narrate(() => addActivity(act), `agent ${agentId} updated`);
      return res;
    });
  };

  const deleteAgent = async (id: string) => {
    if (!currentUser) return;
    const uid = currentUser.id;
    // Capture name + query count BEFORE the cascade removes them — for the durable delete record.
    /* Feed wording v1: a nameless agent is recorded by its agency, never "an agent" */
    const gone = agents.find(a => a.id === id);
    const agentName = gone?.name?.trim() || gone?.agency?.trim() || "an agent";
    const goneSubject = agentSubject(gone);
    // The ordered plan (cascade.ts, unit-locked): queries (each preceded by its live-fetched activity
    // subcollection) → global-feed projections → taskFlag stances (query-keyed AND the agent's own
    // dq stance — 6A) → the agent's own stored tasks (Agent card v1, ruling 4: a reopen reminder
    // about an agent who is gone is a To-do about nobody) → THE AGENT LAST, so a mid-way failure
    // leaves it (and a retry) intact.
    const plan = cascadePlan("agent", id, { queries, activities, taskFlags, userTasks });
    const qIds = plan.queryIds;
    try {
      const refs: DocumentReference[] = [];
      // Agent notes subcollection.
      try {
        const notesSnap = await getDocs(collection(db, "users", uid, "agents", id, "notes"));
        notesSnap.forEach(n => refs.push(n.ref));
      } catch {
        // Best-effort: an unreadable notes subcollection must not block the delete.
      }
      for (const d of plan.docs) {
        if (d.col === "queries") {
          const actSnap = await getDocs(collection(db, "users", uid, "queries", d.id, "activity"));
          actSnap.forEach(a => refs.push(a.ref));
        }
        refs.push(doc(db, "users", uid, d.col, d.id));
      }
      await commitDeletesInBatches(refs);

      // Durable record of the permanent delete: lives in the global activities feed with NO queryId,
      // so the cascade above can never purge it and it outlives the agent + its queries. Best-effort —
      // a failed log must never surface as a failed delete (the delete already committed).
      const qn = qIds.length;
      const detail = qn > 0 ? ` (and ${qn} quer${qn > 1 ? "ies" : "y"} removed)` : "";
      await narrate(() => addActivity({
        activityType: ActivityType.AGENT_DELETED,
        description: `You deleted ${agentName}${detail}`,
        manuscriptId: "",
        ...goneSubject,
        ...removedOf(qn),
        queryId: "",
        date: new Date().toISOString(),
        details: "",
      }), `agent ${id} deleted`); // the delete itself succeeded
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `users/${uid}/agents/${id}`);
    }
  };

  // 5e — permanently delete ONE query + its whole tracking history (the per-query activity
  // subcollection AND the global-feed twins). Models deleteAgent's cascade so no docs are orphaned;
  // no recompute needed (the query is gone → response stats simply re-derive over what remains). No
  // undo (a cascade restore isn't offered — the counted confirm is the safety, mirroring deleteAgent).
  const deleteQuery = async (queryId: string) => {
    if (!currentUser) return;
    const uid = currentUser.id;
    if (!queries.find(q => q.id === queryId)) return;
    try {
      const refs: DocumentReference[] = [];
      const actSnap = await getDocs(collection(db, "users", uid, "queries", queryId, "activity"));
      actSnap.forEach(a => refs.push(a.ref));
      for (const aid of activityIdsForQueries(activities, [queryId])) refs.push(doc(db, "users", uid, "activities", aid));
      // 6A: the query's taskFlag stances die with it (same principle as the big cascades).
      for (const fid of flagIdsForCascade(taskFlags, { queryIds: [queryId] })) refs.push(doc(db, "users", uid, "taskFlags", fid));
      // The query doc last, so a mid-way failure leaves it (and a retry) intact.
      refs.push(doc(db, "users", uid, "queries", queryId));
      await commitDeletesInBatches(refs);
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `users/${uid}/queries/${queryId}`);
    }
  };

  // Set aside / bring back — writes the single `setAside` overlay flag (reversible). Queries + history
  // kept; the agent just drops out of "who to query next" and the idle bucket / Agents stat card.
  const setAgentSetAside = async (id: string, setAside: boolean) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, "users", currentUser.id, "agents", id), { setAside });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/agents/${id}`);
    }
  };

  // Query Actions with Free limits
  const addQuery = async (
    q: Omit<Query, "id" | "userId" | "status" | "dateSent" | "responseDeadline" | "nudgeDate"> & { status?: QueryStatus; dateSent?: string; id?: string },
    bypassLimits: boolean = false,
    opts?: AddQueryOpts,
  ): Promise<{ success: boolean; error?: string; id?: string }> => {
    if (!currentUser) return { success: false, error: "Session required." };

    /**
     * ⚠️ §1 (provenance pack) · THE CREATE-TIME SEED IS GONE, and it was a derived-over-stored
     * violation that caused a real bug. Writing the AGENT's window onto the query froze a fact that
     * belongs to the agent record: clearing their stated weeks left every query carrying a date
     * derived from a window that no longer existed, and nothing could tell that debris from a date
     * the writer had set. The agency's window is derived at read time now, so it moves and vanishes
     * with them, and `responseDeadline` is no longer written on this path at all.
     *
     * ⚠️ AND IT WAS A LATENT THROW (§3). `computeResponseDeadline(now, undefined)` does
     * `setDate(NaN)` and then `toISOString()` on an invalid date, which raises a RangeError — so
     * this line would have killed `addQuery` for any agent with no stated weeks. The guard §3 adds
     * stays regardless; this path simply no longer reaches it.
     */
    const agent = agents.find(a => a.id === q.agentId);
    const dead: string | undefined = undefined;

    const id = q.id || "q-" + Math.random().toString(36).substr(2, 9);
    const newQ: any = {
      ...q,
      id,
      userId: currentUser.id,
      status: q.status || QueryStatus.QUERIED,
      dateSent: importedSentDate(q.dateSent, opts, () => new Date().toISOString()),
      responseDeadline: q.status === QueryStatus.QUERIED ? (q as any).responseDeadline || dead : undefined
    };
    /* ⚠️ VERSIONS v2 (D3a, R6) — EVERY LOGGED QUERY RECORDS THE BOOK VERSION IT WENT WITH: its package's version,
       else the manuscript's in-use one. This is the one chokepoint every log path goes through (the drawer, the
       Query Centre's create mode). An IMPORT is skipped (D7): what went with an imported query is not known, so it
       stays unrecorded and the Versions page's banner asks. A caller that already names a version keeps it. */
    if (!newQ.bookVersionId && !opts?.imported) {
      const msRec = manuscripts.find((m) => m.id === q.manuscriptId) ?? null;
      const pkgRec = q.packageId ? packages.find((p) => p.id === q.packageId) : (q as Query).sentPackageId ? packages.find((p) => p.id === (q as Query).sentPackageId) : undefined;
      const stamp = versionAtLogging(msRec, pkgRec, packages, versions);
      if (stamp) newQ.bookVersionId = stamp;
    }
    // Firestore (no ignoreUndefinedProperties) rejects undefined fields. An advanced-status
    // import sets responseDeadline: undefined above; strip every undefined so the write — and
    // therefore the per-query log seed below — actually lands.
    for (const k of Object.keys(newQ)) {
      if (newQ[k] === undefined) delete newQ[k];
    }

    // Query-sent log entry, always present. When the query is created at an ADVANCED status
    // (CSV import can pass one), append a second entry stamped with that status so derivation
    // reproduces the seeded status immediately — without depending on the backfill timer.
    const nowMs = Date.now();
    const seedActivities = (): Activity[] => {
      /* Feed live v1: an import seeds nothing here (HISTORIC), so every seed below is the writer's own act — LIVE */
      if (!seedsOwnHistory(opts)) return [];
      const logged = recordedNow();
      /* Query real dates v1: the Queried entry sits on the picked send day (noon of an earlier day; the logging moment
         for today), so the log, the Tracking card and every later step's clamp read the real day. `logged` keeps when. */
      const sentAtMs = seedSentAtMs(newQ.dateSent, nowMs);
      const out: Activity[] = [
        {
          id: "act-" + Math.random().toString(36).substr(2, 9),
          userId: currentUser.id,
          queryId: id,
          manuscriptId: q.manuscriptId,
          activityType: ActivityType.QUERY_SENT,
          description: `Query sent to ${agent?.name || "agent"} at ${agent?.agency || "agency"}`,
          date: new Date(sentAtMs).toISOString(),
          details: opts?.details ?? `Sent via ${q.sendMethod || agent?.submissionMethod || "Email"}`,
          resultingStatus: QueryStatus.QUERIED,
          ...(opts?.eventKey ? { eventKey: opts.eventKey } : {}),
          ...logged,
        },
      ];
      if (newQ.status && newQ.status !== QueryStatus.QUERIED) {
        out.push({
          id: "act-" + Math.random().toString(36).substr(2, 9),
          userId: currentUser.id,
          queryId: id,
          manuscriptId: q.manuscriptId,
          activityType: ActivityType.STATUS_CHANGED,
          description: statusReconstructionNote(newQ.status),
          // 1ms after the query-sent entry so it derives as the latest status.
          date: new Date(nowMs + 1).toISOString(),
          details: "",
          resultingStatus: newQ.status,
          ...logged,
        });
      }
      return out;
    };

    try {
      const seeded = seedActivities();
      const manuscriptTitle = manuscripts.find(m => m.id === q.manuscriptId)?.title || "";
      /**
       * ⚠️ BOTH STORES, FOR EVERY SEEDED ENTRY (chase round, Phase 2). The global feed is a
       * PROJECTION; `users/{uid}/queries/{id}/activity` is the authoritative log, and it is what
       * the task pane's story column reads. This loop wrote every entry to the feed and only the
       * ADVANCED one to the log — so `QUERY_SENT` reached the projection and never the record.
       *
       * ⚠️ THE TWO SHAPES ARE NOT THE SAME DOCUMENT, which is why this is a builder rather than a
       * second write of `act`. The log keys on `type`/`createdAt`/`note`; the feed keeps the
       * `Activity` shape. Writing one into the other's collection would produce a row that parses
       * and renders as nothing.
       */
      const logDoc = (act: Activity) => ({
        type: act.resultingStatus,
        resultingStatus: act.resultingStatus,
        createdAt: Timestamp.fromDate(new Date(act.date)),
        note: act.description,
        queryId: id,
        agentName: agent?.name || "The agent",
        manuscriptTitle,
        ...(act.eventKey ? { eventKey: act.eventKey } : {}),
      });
      /**
       * ⚠️ ONE BATCH: THE QUERY, EVERY SEEDED ROW IN BOTH STORES, AND THE PACKAGE STAMP — ALL OR
       * NOTHING (packages-journey Part B, Nick's ruling 28 Sep). These were separate writes, so a
       * failure after the query landed left a query with no activity and no Undo: the drawer said
       * "Couldn't save" about a save that had half happened. Now a refusal anywhere writes nothing,
       * and "Try again" writes the same id from scratch.
       *
       * The stamp rides the same batch (the packageLock law): a package is never locked with nothing
       * sent. Asked for only when unstamped — a re-stamp is denied by the rules, and a denial fails
       * the whole batch, the query with it.
       */
      const batch = writeBatch(db);
      batch.set(doc(db, "users", currentUser.id, "queries", id), withReminderStamp(newQ as unknown as Record<string, unknown>, null));
      for (const act of seeded) {
        batch.set(doc(db, "users", currentUser.id, "activities", act.id), act);
        batch.set(doc(db, "users", currentUser.id, "queries", id, "activity", act.id), logDoc(act));
      }
      const stampTarget = opts?.stampPackage && q.packageId ? packages.find((p) => p.id === q.packageId) : undefined;
      if (stampTarget && !isPackageLocked(stampTarget)) {
        batch.update(doc(db, "users", currentUser.id, "packages", stampTarget.id), { firstSentAt: new Date().toISOString() });
      }
      /* A DEV-ONLY way to make the batch fail PARTWAY — after the query and its rows are queued — so
         the all-or-nothing lock can be proved on a rendered page. The hook is read only outside
         production builds, so a production bundle carries no way to reach it. */
      if (import.meta.env.MODE !== "production" && (window as unknown as { __SA_FAIL_NEXT_SAVE?: boolean }).__SA_FAIL_NEXT_SAVE) {
        (window as unknown as { __SA_FAIL_NEXT_SAVE?: boolean }).__SA_FAIL_NEXT_SAVE = false;
        batch.set(doc(db, "users", currentUser.id, "no-such-collection", "refused"), { refused: true });
      }
      await batch.commit();

      /* the derived status still follows an advanced seed, and only an advanced seed — a query born
         at Queried is already at its derived status and has nothing to recompute towards */
      if (seeded.some(a => a.resultingStatus && a.resultingStatus !== QueryStatus.QUERIED)) {
        await recomputeQueryOnline(currentUser.id, id);
      }
      /* Dashboard first visit v1 (Part B): the first query LOGGED on a manuscript is the dashboard's first-win stamp.
         An imported query never is — the import records its own stamp, once, for the whole file. */
      /* first visit v2 (Part I): the writer's first logged query on any manuscript (an import records import_finished) */
      if (!opts?.imported && queries.length === 0) logEvent(currentUser.id, "first_query", eventPath(currentUser, manuscripts.find((m) => m.id === q.manuscriptId)));
      if (isFirstQueryWin(queries, q.manuscriptId, !!opts?.imported)) {
        noteFirstWin({ kind: "query", uid: currentUser.id, msId: q.manuscriptId, ...winCopy.query(agent ? agentPrimary(agent) : "", agent?.agency ?? "", newQ.dateSent) });
      }
      return { success: true, id };
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}/queries/${id}`);
      return { success: false, error: "Failed to dispatch Query." };
    }
  };

  // ── Derived status: the ONLY writer of status / pipeline dates / revisionRound /
  //    hasAgentResponded. Every mutation appends to the activity log, then recomputes. ──

  /** Change the activity log first, then call this to derive the query's fields from it. */
  const recompute = async (queryId: string) => {
    if (!currentUser) return;
    await recomputeQueryOnline(currentUser.id, queryId);
  };

  // Status logs with multiple events mapping
  const updateQueryStatus = async (queryId: string, newStatus: QueryStatus, systemNotes?: string) => {
    if (!currentUser) return;
    const targetQ = queries.find(q => q.id === queryId);
    if (!targetQ) return;

    const oldStatus = targetQ.status;
    if (oldStatus === newStatus) return;

    const agent = agents.find(a => a.id === targetQ.agentId);
    const agentFirstName = agent?.name ? agent.name.split(" ")[0] : "the agent";
    const calcDeadline = () => {
      if (agent) {
        const d = new Date();
        d.setDate(d.getDate() + (agent.responseTimeWeeks * 7));
        return d.toISOString();
      }
      return new Date(Date.now() + 6 * 7 * 24 * 60 * 60 * 1000).toISOString();
    };
    const formattedDeadStr = formatHumanDate(calcDeadline());

    const missedActivities: Omit<Activity, "id">[] = [];
    const dateStr = new Date().toISOString();

    const sequence: QueryStatus[] = [
      QueryStatus.QUERIED,
      QueryStatus.PARTIAL_REQUESTED,
      QueryStatus.PARTIAL_SENT,
      QueryStatus.FULL_REQUESTED,
      QueryStatus.FULL_SENT
    ];

    const startIndex = sequence.indexOf(oldStatus);
    const endIndex = sequence.indexOf(newStatus);

    if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
      for (let i = startIndex + 1; i <= endIndex; i++) {
        const skippedState = sequence[i];

        if (skippedState === QueryStatus.PARTIAL_REQUESTED) {
          missedActivities.push({
            userId: currentUser.id,
            queryId,
            manuscriptId: targetQ.manuscriptId,
            activityType: ActivityType.STATUS_CHANGED,
            description: `${agent?.name || "The agent"} at ${agent?.agency || "agency"} requested a partial manuscript`,
            date: dateStr,
            details: `Respond by ${formattedDeadStr}`,
            resultingStatus: QueryStatus.PARTIAL_REQUESTED
          });
        } else if (skippedState === QueryStatus.PARTIAL_SENT) {
          missedActivities.push({
            userId: currentUser.id,
            queryId,
            manuscriptId: targetQ.manuscriptId,
            activityType: ActivityType.MATERIALS_SENT,
            description: materialsSentDescription(QueryStatus.PARTIAL_SENT, agent),
            date: dateStr,
            details: `Expected a response by ${formattedDeadStr}`,
            resultingStatus: QueryStatus.PARTIAL_SENT
          });
        } else if (skippedState === QueryStatus.FULL_REQUESTED) {
          missedActivities.push({
            userId: currentUser.id,
            queryId,
            manuscriptId: targetQ.manuscriptId,
            activityType: ActivityType.STATUS_CHANGED,
            description: `${agent?.name || "The agent"} at ${agent?.agency || "agency"} requested a full manuscript`,
            date: dateStr,
            details: `Respond by ${formattedDeadStr}`,
            resultingStatus: QueryStatus.FULL_REQUESTED
          });
        } else if (skippedState === QueryStatus.FULL_SENT) {
          missedActivities.push({
            userId: currentUser.id,
            queryId,
            manuscriptId: targetQ.manuscriptId,
            activityType: ActivityType.MATERIALS_SENT,
            description: materialsSentDescription(QueryStatus.FULL_SENT, agent),
            date: dateStr,
            details: `Expected a response by ${formattedDeadStr}`,
            resultingStatus: QueryStatus.FULL_SENT
          });
        }
      }
    } else {
      let activityType = ActivityType.STATUS_CHANGED;
      let desc = `Status updated to ${newStatus}`;
      let detailsLine = systemNotes || "";

      if (newStatus === QueryStatus.QUERIED) {
        desc = `Query sent to ${agent?.name || "agent"} at ${agent?.agency || "agency"}`;
        detailsLine = `Sent via ${targetQ.sendMethod || agent?.submissionMethod || "Email"}`;
      } else if (newStatus === QueryStatus.PARTIAL_REQUESTED) {
        desc = `${agent?.name || "The agent"} at ${agent?.agency || "agency"} requested a partial manuscript`;
        detailsLine = `Respond by ${formattedDeadStr}`;
      } else if (newStatus === QueryStatus.PARTIAL_SENT) {
        activityType = ActivityType.MATERIALS_SENT;
        desc = materialsSentDescription(QueryStatus.PARTIAL_SENT, agent);
        detailsLine = `Expected a response by ${formattedDeadStr}`;
      } else if (newStatus === QueryStatus.FULL_REQUESTED) {
        desc = `${agent?.name || "The agent"} at ${agent?.agency || "agency"} requested a full manuscript`;
        detailsLine = `Respond by ${formattedDeadStr}`;
      } else if (newStatus === QueryStatus.FULL_SENT) {
        activityType = ActivityType.MATERIALS_SENT;
        desc = materialsSentDescription(QueryStatus.FULL_SENT, agent);
        detailsLine = `Expected a response by ${formattedDeadStr}`;
      } else if (newStatus === QueryStatus.REVISE_RESUBMIT) {
        desc = `Revise & Resubmit request received from ${agent?.name || "the agent"} at ${agent?.agency || "agency"}`;
        detailsLine = `Respond by ${formattedDeadStr}`;
      } else if (newStatus === QueryStatus.OFFER) {
        desc = `Congratulations! You've received an offer of representation from ${agent?.name || "the agent"} at ${agent?.agency || "agency"}!`;
        detailsLine = `Respond by ${formattedDeadStr}`;
      } else if (newStatus === QueryStatus.REJECTED) {
        desc = `Rejection received from ${agent?.name || "the agent"} at ${agent?.agency || "agency"}`;
        detailsLine = "Query closed. Don't worry - it's all part of the journey.";
      } else if (newStatus === QueryStatus.WITHDRAWN) {
        desc = `Withdrew query from ${agent?.name || "the agent"} at ${agent?.agency || "agency"}.`;
        detailsLine = "Query closed";
      } else if (newStatus === QueryStatus.NO_RESPONSE) {
        desc = `No response received from ${agent?.name || "the agent"} at ${agent?.agency || "agency"}`;
        detailsLine = "This query reached its active tracking deadline and has been closed";
      }

      missedActivities.push({
        userId: currentUser.id,
        queryId,
        manuscriptId: targetQ.manuscriptId,
        activityType,
        description: desc,
        date: dateStr,
        details: detailsLine,
        resultingStatus: newStatus
      });
    }

    // Stagger same-batch timestamps by 1ms so the derived "latest" entry is the last in the
    // sequence deterministically, not whichever random id happens to tiebreak highest.
    const baseTime = new Date(dateStr).getTime();
    missedActivities.forEach((act, i) => {
      act.date = new Date(baseTime + i).toISOString();
    });

    // Status / pipeline dates are NOT written here — the log changes, then recompute derives them.
    try {
      const manuscriptTitle = manuscripts.find(m => m.id === targetQ.manuscriptId)?.title || "";
      /* Feed live v1: a status change is the writer's act (LIVE) — one stamp for the batch, at create */
      const logged = recordedNow();
      for (const act of missedActivities) {
         const actId = "act-" + Math.random().toString(36).substr(2, 9);
         await setDoc(doc(db, "users", currentUser.id, "activities", actId), {
           ...act,
           ...logged,
           id: actId
         });
         // Authoritative per-query log entry — this is what recompute derives from (and what
         // the reading-pane timeline renders). The global feed write above is its projection.
         await setDoc(doc(db, "users", currentUser.id, "queries", queryId, "activity", actId), {
           type: act.resultingStatus,
           resultingStatus: act.resultingStatus,
           createdAt: Timestamp.fromDate(new Date(act.date)),
           note: act.description,
           queryId,
           agentName: agent?.name || "The agent",
           manuscriptTitle
         });
      }
      await recompute(queryId);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/queries/${queryId}`);
    }
  };

  // Writer marks materials as sent (Partial/Full Sent). One atomic-ish write: status + the
  // matching *SentDate + optional writerExpectedDate/nudgeDate + one MATERIALS_SENT activity.
  // NOT a response: never touches responseReceivedAt and never increments the response count.
  const recordMaterialsSent = async (args: {
    queryId: string;
    targetStatus: QueryStatus.PARTIAL_SENT | QueryStatus.FULL_SENT | QueryStatus.RESUBMITTED;
    sentDate: string;
    isResubmit?: boolean;
    /* ⚠️ §2 · NAMED FOR THE FIELD IT WRITES. It was `responseDeadline`, which meant a caller said
       one thing and a different column was written — the same ambiguity at the parameter that §2
       closed at the seam. */
    writerExpectedDate?: string;
    nudgeDate?: string;
    /**
     * ⚠️ THE WRITER'S OWN WORDS ABOUT THIS SEND (write round, Phase 1). The send form's "Anything
     * else? — further details you want to keep on file" had no destination at all: it never entered
     * the prefill, so it never reached a payload, so it was discarded on commit. It belongs on the
     * ACTIVITY's `details`, beside the expectation phrase already written there — that is the field
     * the timeline reads, and "on file" is what the label promised.
     */
    note?: string;
      /** Part E, D6 — see the interface above. Absent means not recorded. */
    bookVersionId?: string;
    /** Query actions v1 (K5) — stamped on both stores' rows. Absent for every older caller. */
    eventKey?: EventKey;
  }) => {
    if (!currentUser) return;
    const { queryId, targetStatus, sentDate, isResubmit, writerExpectedDate, nudgeDate, note, bookVersionId, eventKey } = args;
    const targetQ = queries.find(q => q.id === queryId);
    if (!targetQ) return;

    const agent = agents.find(a => a.id === targetQ.agentId);
    // Chosen date, clamped monotonic with the log: a date-only pick lands at midnight, which
    // would sort BEFORE a same-day "requested" entry — and under derivation, ordering IS status.
    const desiredMillis = new Date(sentDate).getTime();
    const eventMillis = await monotonicEventTime(currentUser.id, queryId, desiredMillis);
    const sentISO = new Date(eventMillis).toISOString();

    // Round used only for the description text ("Revised manuscript (v2) resubmitted…").
    // The STORED revisionRound is derived from the log by recompute, never written here.
    const descriptionRound = isResubmit ? (targetQ.revisionRound ?? 1) + 1 : undefined;

    // Only the writer-supplied inputs are written directly; status/dates/round are derived.
    const qUpdates: Record<string, any> = {};
    /**
     * ⚠️ §2 · THE WRITER'S FIELD, NOT `responseDeadline`. This control asks the writer when they
     * expect to hear back and used to store the answer in the field `addQuery` also seeded from the
     * AGENCY's window — so one column held two people's claims and neither could be told from the
     * other. It is the writer setting a date, so it is writer-attributed, and it carries the §1
     * stamp because `writerExpectedWrite` is the only way either column is written.
     */
    if (writerExpectedDate) Object.assign(qUpdates, writerExpectedWrite(new Date(writerExpectedDate).toISOString()));
    if (nudgeDate) qUpdates.nudgeDate = new Date(nudgeDate).toISOString();

    const description = materialsSentDescription(targetStatus, agent, {
      resubmit: isResubmit,
      round: descriptionRound,
    });
    /* ⚠️ THE WRITER'S NOTE COMES FIRST, the derived phrase second. The note is what a person chose
       to say; the expectation is the app restating a field. Joined only where both exist, so a send
       with neither still writes an empty string rather than a stray separator. */
    const details = [
      (note ?? "").trim() || null,
      writerExpectedDate ? `Expected a response by ${formatHumanDate(writerExpectedDate)}` : null,
    ].filter(Boolean).join(" · ");

    const activity: Omit<Activity, "id"> = {
      userId: currentUser.id,
      queryId,
      manuscriptId: targetQ.manuscriptId,
      activityType: ActivityType.MATERIALS_SENT,
      description,
      date: sentISO,
      details,
      resultingStatus: targetStatus,
      /**
       * ⚠️ THE KEY IS OMITTED WHEN NOTHING WAS CHOSEN (D7). `NOT RECORDED` is the ordinary case —
       * no send predating this feature carries a version, and the sample may carry none either — so
       * an unrecorded default must never become a recorded value on save. A stored `""` would be
       * exactly that: a value the writer never chose, indistinguishable from one they did.
       */
      ...(bookVersionId ? { bookVersionId } : {}),
      ...(eventKey ? { eventKey } : {}),
    };

    try {
      if (Object.keys(qUpdates).length > 0) {
        await updateDoc(doc(db, "users", currentUser.id, "queries", queryId), withReminderStamp(qUpdates as Record<string, unknown>, targetQ));
      }
      // Two stores, two surfaces (same split recordQueryResponse uses):
      //  - the per-query `activity` subcollection is the AUTHORITATIVE log — recompute derives
      //    from it, and the reading-pane timeline renders it.
      //  - the global `activities` feed is its projection for the Dashboard.
      const manuscriptTitle = manuscripts.find(m => m.id === targetQ.manuscriptId)?.title || "";
      /**
       * ⚠️ ONE ID FOR BOTH STORES, AND THIS WRITER IS WHY EVERY DELETE PRIMITIVE HAD A HOLE (26 Aug).
       *
       * It used to mint an AUTO-GENERATED id here and a separate `act-<random>` for the feed, so the
       * same event lived under two different ids and nothing could pair them by id. That is the root
       * of all three faults found last night: `undoQueryStatus` matching the projection heuristically
       * against React state, `deleteActivity` swallowing a same-id miss on the AUTHORITATIVE store,
       * and `editActivity` patching one store and calling the divergence cosmetic. Every other
       * writer in this file already paired them; this one did not, and no test could see it because
       * both writes succeed.
       *
       * ⚠️ HISTORICAL ROWS STAY DIVERGENT, which is why `removeActivityEverywhere` still carries its
       * (query, status, nearest time) fallback. This stops the divergence being CREATED; it does not
       * retro-pair what is already on the account.
       */
      /* §3 (respond-nudge) — the undo's raw material, captured BEFORE any write: the receipt
         returns the activity id and the fields this save may replace, so the caller's Undo can
         delete the rung and put the prior expectation back. ADDITIVE — every existing caller
         ignores the return and is byte-identical. */
      const prior = {
        ...(typeof (targetQ as unknown as Record<string, unknown>).writerExpectedDate === "string" ? { writerExpectedDate: (targetQ as unknown as Record<string, string>).writerExpectedDate } : {}),
        ...(typeof (targetQ as unknown as Record<string, unknown>).writerExpectedSetAt === "string" ? { writerExpectedSetAt: (targetQ as unknown as Record<string, string>).writerExpectedSetAt } : {}),
        ...(typeof (targetQ as unknown as Record<string, unknown>).nudgeDate === "string" ? { nudgeDate: (targetQ as unknown as Record<string, string>).nudgeDate } : {}),
        /* follow-up 2 — and when it was set, so an Undo puts the pair back exactly */
        ...(typeof (targetQ as unknown as Record<string, unknown>).nudgeSetAt === "string" ? { nudgeSetAt: (targetQ as unknown as Record<string, string>).nudgeSetAt } : {}),
      };
      const actId = "act-" + Math.random().toString(36).substr(2, 9);
      const subRef = doc(db, "users", currentUser.id, "queries", queryId, "activity", actId);
      await setDoc(subRef, {
        type: targetStatus,
        resultingStatus: targetStatus,
        createdAt: Timestamp.fromDate(new Date(sentISO)),
        note: description,
        queryId,
        agentName: agent?.name || "The agent",
        manuscriptTitle,
        ...(eventKey ? { eventKey } : {}),
      });
      /* Feed live v1: materials sent is the writer's act (LIVE) */
      await setDoc(doc(db, "users", currentUser.id, "activities", actId), { ...activity, ...recordedNow(), id: actId });
      await recompute(queryId);
      return { activityId: actId, prior };
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/queries/${queryId}`);
    }
  };

  // Auto-close: when the writer chose "Mark as no response automatically" at log time, close the
  // query once its response deadline has passed with no reply. Reuses updateQueryStatus for the
  // status change + "No response received…" timeline activity; the recompute inside it derives
  // EVERY audit/date field from the log — lastStatusChange (the latest rung, ≈ the close time,
  // which is what dates the close for Fortnight), responseReceivedAt (absent: a no-response
  // close is not an agent response) and rejectedDate (absent). No close path stamps anything any
  // more, so the paths cannot disagree — the close-path TODO this block carried is CLOSED
  // (Tier 3 · Phase 4). Idempotent — once a query leaves QUERIED it no longer matches.
  useEffect(() => {
    if (!currentUser || queries.length === 0) return;
    const timer = setTimeout(() => {
      const now = Date.now();
      const toClose = queries.filter(q =>
        q.status === QueryStatus.QUERIED &&
        q.ifNoResponse === "Mark as no response automatically" &&
        q.responseDeadline &&
        new Date(q.responseDeadline).getTime() < now
      );
      toClose.forEach(async (q) => {
        try {
          await updateQueryStatus(
            q.id,
            QueryStatus.NO_RESPONSE,
            "Automatically closed — no response by the deadline you set."
          );
        } catch (err) {
          console.error("[QueryHawk] Auto-close failed:", err);
        }
      });
    }, 2500);
    return () => clearTimeout(timer);
  }, [currentUser, queries]);

  /**
   * Undo a status change: delete the most recent status-bearing activity from the log, then
   * recompute — the status, dates, round, and response flag all follow from the trimmed log.
   * Replaces the old 60-second-window heuristic and the manual fieldsToClear table, both of
   * which recompute supersedes. `previousStatus` is unused (derivation produces it);
   * `newStatus` is used only to prefer deleting the exact entry the undone change created.
   */
  /**
   * ⚠️ THE ONE WAY AN ACTIVITY LEAVES — BOTH STORES, OR NEITHER (26 Aug).
   *
   * An event lives twice: as a document in the query's own `activity` subcollection, which is
   * AUTHORITATIVE (`recomputeQuery` derives from it and the reading pane renders it), and as a row
   * in the global `activities` feed, which is its PROJECTION. Three primitives removed or patched
   * them one at a time and each swallowed the failure of the second — `undoQueryStatus` matched the
   * projection heuristically against React state and called it "best-effort", while `deleteActivity`
   * and `editActivity` tried the same id and caught the miss with a comment saying an independent
   * id was cosmetic.
   *
   * ⚠️ IT IS NOT COSMETIC IN EITHER DIRECTION, AND ONE IS MUCH WORSE. A surviving PROJECTION shows a
   * close on a query that re-derived to Queried — the timeline and the status disagreeing, which is
   * what was found on the harness account. A surviving SUBCOLLECTION doc is worse: the writer deletes
   * a rejection from the timeline and `recomputeQuery` goes on deriving Rejected from the copy
   * nobody can see.
   *
   * ⚠️ AND THE IDS DIVERGE, WHICH IS THE ROOT OF ALL THREE. `recordMaterialsSent` minted an
   * auto-generated id for the subcollection and a separate `act-<random>` for the feed, so no
   * delete-by-id could ever pair them — which is precisely why each caller had grown a heuristic.
   * That writer is fixed in this commit; this function still pairs historical rows by
   * (queryId, resultingStatus, nearest time) so the data written before it can be cleaned up.
   *
   * ⚠️ ATOMIC BY BATCH. A `writeBatch` commits all of its deletes or none, so a failure cannot leave
   * the pair half-removed — the state every caller used to be able to produce.
   *
   * Returns the ids it removed, so a caller can say what it did.
   */
  const removeActivityEverywhere = async (
    queryId: string,
    /** may name EITHER store — the two are paired by every writer but one, and resolved below */
    id: string,
  ): Promise<{ sub: string | null; feed: string | null }> => {
    if (!currentUser) return { sub: null, feed: null };
    const uid = currentUser.id;

    /**
     * ⚠️ IT ACCEPTS EITHER ID, AND THE FIRST VERSION OF THIS DID NOT — which would have been a
     * REGRESSION rather than a fix. `deleteActivity`'s caller holds a FEED id; `undoQueryStatus`
     * holds a SUBCOLLECTION one. A primitive taking only the latter would have found nothing for
     * the former on exactly the divergent-id rows it exists to clean up, and deleted neither.
     */
    const subRef = doc(db, "users", uid, "queries", queryId, "activity", id);
    const feedRefById = doc(db, "users", uid, "activities", id);
    const [subSnap, feedSnap] = await Promise.all([getDoc(subRef), getDoc(feedRefById)]);

    let subId: string | null = subSnap.exists() ? id : null;
    let feedId: string | null = feedSnap.exists() ? id : null;

    /**
     * ⚠️ THE HISTORICAL FALLBACK, AND IT IS DELIBERATELY NARROW. Same query, same resulting status,
     * closest timestamp. Anything looser deletes a DIFFERENT event that happens to share a status,
     * which on a query with two rejections is a real possibility. A row carrying no status at all
     * is left alone rather than guessed at.
     */
    const near = <T,>(xs: { id: string; t: number }[], at: number): string | null =>
      xs.length ? xs.map((x) => ({ id: x.id, d: Math.abs(x.t - at) })).sort((a, b) => a.d - b.d)[0].id : null;

    if (subId && !feedId) {
      const d = subSnap.data() as Record<string, unknown>;
      const want = d.resultingStatus ?? d.type ?? null;
      const raw = (d.createdAt as { toDate?: () => Date })?.toDate?.().toISOString() ?? (d.createdAt as unknown as string);
      if (want !== null) {
        feedId = near(activities.filter((a) => a.queryId === queryId && a.resultingStatus === want)
          .map((a) => ({ id: a.id, t: getActivityTime(a.date) })), getActivityTime(raw));
      }
    } else if (feedId && !subId) {
      const f = activities.find((a) => a.id === id);
      const want = f?.resultingStatus ?? null;
      if (want !== null) {
        const all = await getDocs(collection(db, "users", uid, "queries", queryId, "activity"));
        const cands = all.docs
          .filter((x) => { const v = x.data() as Record<string, unknown>; return (v.resultingStatus ?? v.type) === want; })
          .map((x) => {
            const v = x.data() as Record<string, unknown>;
            const raw = (v.createdAt as { toDate?: () => Date })?.toDate?.().toISOString() ?? (v.createdAt as unknown as string);
            return { id: x.id, t: getActivityTime(raw) };
          });
        subId = near(cands, getActivityTime(f?.date));
      }
    }

    if (!subId && !feedId) return { sub: null, feed: null };
    /* ⚠️ ATOMIC. A batch commits all of its deletes or none, so a failure cannot leave the pair
       half-removed — the state every caller used to be able to produce. */
    const batch = writeBatch(db);
    if (subId) batch.delete(doc(db, "users", uid, "queries", queryId, "activity", subId));
    if (feedId) batch.delete(doc(db, "users", uid, "activities", feedId));
    await batch.commit();
    return { sub: subId, feed: feedId };
  };

  const undoQueryStatus = async (queryId: string, _previousStatus: QueryStatus, newStatus: QueryStatus) => {
    if (!currentUser) return;

    try {
      // Authoritative log: the per-query subcollection.
      const snap = await getDocs(collection(db, "users", currentUser.id, "queries", queryId, "activity"));
      const docs = snap.docs
        .map(d => ({ ref: d.ref, derivable: subcollectionDocToDerivable(d.id, d.data()) }))
        .filter(d => d.derivable.resultingStatus !== null && d.derivable.resultingStatus !== undefined)
        .sort((a, b) => getActivityTime(a.derivable.date) - getActivityTime(b.derivable.date));
      const target =
        latestStepOf(docs, d => d.derivable.resultingStatus === newStatus) ??
        docs[docs.length - 1];

      if (target) {
        /* ⚠️ ONE PRIMITIVE, BOTH STORES, ATOMICALLY (26 Aug). This deleted the authoritative doc and
           then made a BEST-EFFORT attempt at the projection, matched heuristically against React
           state and logged on failure. Measured on the harness account: the subcollection doc went,
           the feed row stayed, and the query read Queried while its timeline still showed a close.
           `removeActivityEverywhere` pairs them — by id, or by (query, status, nearest time) for the
           rows one writer minted with divergent ids — and commits both in one batch. */
        await removeActivityEverywhere(queryId, target.ref.id);
      }

      await recompute(queryId);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/queries/${queryId}`);
    }
  };

  // Journal entry logger
  const addJournalEntry = async (queryId: string, entryText: string) => {
    if (!currentUser) return;
    const id = "j-" + Math.random().toString(36).substr(2, 9);
    const newEntry: JournalEntry = {
      id,
      userId: currentUser.id,
      queryId,
      entryText,
      createdAt: new Date().toISOString()
    };
    try {
      await setDoc(doc(db, "users", currentUser.id, "journalEntries", id), newEntry);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}/journalEntries/${id}`);
    }
  };

  const deleteJournalEntry = async (id: string) => {
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, "users", currentUser.id, "journalEntries", id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `users/${currentUser.id}/journalEntries/${id}`);
    }
  };

  /**
   * §1c — pin state, per note.
   *
   * ⚠️ ITS OWN WRITER RATHER THAN A WIDENED `updateJournalEntry`, because they carry different
   * risks: one rewrites the writer's prose and one flips a boolean, and a single function taking
   * `Partial<JournalEntry>` is how a pin toggle comes to clear an entry's text. Both keys are in
   * the update allowlist; `pinned` is optional, so an unpinned note simply does not carry it.
   */
  const pinJournalEntry = async (id: string, pinned: boolean) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, "users", currentUser.id, "journalEntries", id), { pinned });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/journalEntries/${id}`);
    }
  };

  const updateJournalEntry = async (id: string, entryText: string) => {
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, "users", currentUser.id, "journalEntries", id), { entryText });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/journalEntries/${id}`);
    }
  };

  // Notes — user-authored desk notes / dated tasks. Owner-scoped subcollection; isolated path,
  // never denormalised onto query/agent records. Dates are ISO strings (dueDate date-only).
  const addNote = async (fields: { text: string; colour?: Note["colour"]; dueDate?: string | null }) => {
    if (!currentUser) return;
    const id = "note-" + Math.random().toString(36).substr(2, 9);
    const now = new Date().toISOString();
    /* ⚠️ THE CALLER MAY SUPPLY `createdAt`, AND ONE UNDO DEPENDS ON IT. The Noteboard is ordered
       `createdAt` descending with no stored position, so a removal's inverse that let this default
       to `now` would return the note to the TOP of the board instead of to its slot — present, in
       the wrong place, reading as a bug in the board rather than in the undo. */
    const newNote: Note = {
      id,
      userId: currentUser.id,
      text: fields.text,
      colour: fields.colour ?? "pink",
      dueDate: fields.dueDate ?? null,
      done: false,
      doneAt: null,
      createdAt: now,
      updatedAt: now
    };
    try {
      await setDoc(doc(db, "users", currentUser.id, "notes", id), newNote);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}/notes/${id}`);
    }
  };

  /**
   * Resolve a typed genre to a stored id (taxonomy guardrails, Stage 3b). Canonical / existing
   * personal → return that id, no write. A genuinely new label → append it to the user's
   * personalGenres (the user doc — no new read) AND write an idempotent genreSuggestions entry
   * (the promotion signal). Junk / at-the-cap → { ok:false, reason } for the picker to surface.
   */
  const addPersonalGenre = async (
    rawLabel: string
  ): Promise<{ ok: true; id: string; label: string } | { ok: false; reason: string }> => {
    if (!currentUser) return { ok: false, reason: "You need to be signed in." };
    const personal = currentUser.personalGenres ?? [];
    const r = resolveGenre(rawLabel, currentUser.id, personal);
    if (r.status === "rejected" || r.status === "at-limit") return { ok: false, reason: r.reason };
    if (r.status === "canonical" || r.status === "personal") return { ok: true, id: r.id, label: r.label };

    // new-personal: persist on the user doc + record the promotion signal.
    const next = [...personal, { id: r.id, label: r.label }];
    await updateUserProfile({ personalGenres: next });
    try {
      const key = matchKey(rawLabel);
      const suggId = `${currentUser.id}__${key.replace(/\s+/g, "-")}`;
      await setDoc(doc(db, "genreSuggestions", suggId), {
        id: suggId,
        normalisedLabel: key,
        label: r.label,
        userId: currentUser.id,
        createdAt: new Date().toISOString(),
      });
    } catch {
      // The suggestion is a nice-to-have signal, not load-bearing — never block the genre add on it.
    }
    return { ok: true, id: r.id, label: r.label };
  };

  const updateNote = async (
    id: string,
    fields: Partial<Pick<Note, "text" | "colour" | "dueDate" | "done" | "doneAt">>
  ) => {
    if (!currentUser) return;
    try {
      // updatedAt is always bumped; completion stamps doneAt at the call site (updateNote(id, { done:true, doneAt: now })).
      await updateDoc(doc(db, "users", currentUser.id, "notes", id), {
        ...fields,
        updatedAt: new Date().toISOString()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/notes/${id}`);
    }
  };

  const deleteNote = async (id: string) => {
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, "users", currentUser.id, "notes", id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `users/${currentUser.id}/notes/${id}`);
    }
  };


  // ── User tasks (users/{uid}/tasks) — the canonical stored to-do object. Record scope is INPUT
  //    (queryId/agentId/manuscriptId), not derived state; omitted when absent (Firestore rejects
  //    undefined). The "N tasks" badge count stays DERIVED — nothing counts is cached here. ──
  const addUserTask = async (fields: { id?: string; text?: string; detail?: string; queryId?: string; agentId?: string; manuscriptId?: string; dueDate?: string; surfaceOffset?: SurfaceOffset; tags?: string[]; createdAt?: string }): Promise<string | undefined> => {
    if (!currentUser) return undefined;
    const text = (fields.text ?? "").trim();
    if (!text) return undefined; // never create an empty task
    // The caller may supply the id (the composer needs to know it BEFORE the optimistic insert so
    // it can hide the in-flight doc until the write resolves); otherwise generate one.
    const id = fields.id ?? "task-" + Math.random().toString(36).substr(2, 9);
    const now = new Date().toISOString();
    const newTask: UserTask = {
      id, userId: currentUser.id, text, done: false, createdAt: fields.createdAt ?? now, updatedAt: now,
      ...(fields.detail && fields.detail.trim() ? { detail: fields.detail.trim() } : {}),
      ...(fields.queryId ? { queryId: fields.queryId } : {}),
      ...(fields.agentId ? { agentId: fields.agentId } : {}),
      ...(fields.manuscriptId ? { manuscriptId: fields.manuscriptId } : {}),
      ...(fields.dueDate ? { dueDate: fields.dueDate } : {}),
      // surfaceOffset only rides a DATED task; the "on-day" default is omitted (leanest write).
      ...(fields.dueDate && fields.surfaceOffset && fields.surfaceOffset !== "on-day" ? { surfaceOffset: fields.surfaceOffset } : {}),
      ...(fields.tags && fields.tags.length ? { tags: fields.tags } : {}),
    };
    try {
      await setDoc(doc(db, "users", currentUser.id, "tasks", id), newTask);
      return id;
    } catch (e) {
      // The save state machine needs the CODE (permission vs network); handleFirestoreError throws
      // a message-only Error that discards it. Log without PII (its format), then throw the typed
      // error so the composer can classify. (setDoc rejects on server denial — the optimistic local
      // write is rolled back by the onSnapshot listener regardless.)
      console.error(`Firestore error [WRITE] users/${currentUser.id}/tasks/${id}: ${e instanceof Error ? e.message : String(e)}`);
      throw new TodoWriteError(classifyWriteError(e), "user task write failed");
    }
  };

  const updateUserTask = async (
    id: string,
    fields: Partial<Pick<UserTask, "text" | "done">> & {
      completedAt?: string | null;
      detail?: string | null; dueDate?: string | null; surfaceOffset?: SurfaceOffset | null;
      committedDate?: string | null; tags?: string[] | null; estimateMin?: number | null;
      steps?: TaskStep[] | null; queryId?: string | null; agentId?: string | null;
      /* Corkboard v2: pin to top (false or null clears the field), and a note's manuscript link — null clears it. */
      pinned?: boolean | null; manuscriptId?: string | null;
    },
  ) => {
    if (!currentUser) return;
    const { committedDate, completedAt, detail, dueDate, surfaceOffset, tags, estimateMin, steps, queryId, agentId, pinned, manuscriptId, ...rest } = fields;
    const patch: Record<string, unknown> = { ...rest, updatedAt: new Date().toISOString() };
    /* To-do list v50: the checklist is written whole; null (or an emptied list) takes the field off the document.
       The links follow the same null-clears convention: "Unlink" is a deleteField, never a stored empty string. */
    if (steps !== undefined) patch.steps = steps === null || steps.length === 0 ? deleteField() : steps.map((x) => ({ text: x.text, done: !!x.done }));
    if (queryId !== undefined) patch.queryId = queryId === null ? deleteField() : queryId;
    if (agentId !== undefined) patch.agentId = agentId === null ? deleteField() : agentId;
    // `null` clears the Today's-list commitment (uncommit); a string sets it.
    if (committedDate !== undefined) patch.committedDate = committedDate === null ? deleteField() : committedDate;
    /* board fixes II P1 — the ⋯ Edit needs to CLEAR fields (a task losing its date becomes a
       note, per the two-natures law), so the committedDate null-convention now covers the three
       optional fields too. `undefined` still means "leave it alone" — never sent. */
    if (detail !== undefined) patch.detail = detail === null ? deleteField() : detail;
    if (dueDate !== undefined) patch.dueDate = dueDate === null ? deleteField() : dueDate;
    if (surfaceOffset !== undefined) patch.surfaceOffset = surfaceOffset === null ? deleteField() : surfaceOffset;
    // tasks-pages P5: null (or an emptied list) detaches every tag — the field leaves the doc.
    if (tags !== undefined) patch.tags = tags === null || tags.length === 0 ? deleteField() : tags;
    // board-optimise P7: null is the ladder's "none" rung — the field leaves the doc
    if (estimateMin !== undefined) patch.estimateMin = estimateMin === null ? deleteField() : estimateMin;
    /* ⚠️ `null` CLEARS THE COMPLETION STAMP, and un-ticking must use it. A task that is not done
       has no time at which it was done: leaving `completedAt` behind is an INCOHERENT RECORD, and
       the trap is that it reads perfectly, because it is the field that records when a thing was
       completed (the since-deleted weekly review counted cleared tasks by it). Guarding a
       consumer on `done` would paper over the incoherence and leave it
       for the next reader who reasonably trusts the stamp. Found by the harness's first
       stored-field Undo assertion (completion-paths). */
    if (completedAt !== undefined) patch.completedAt = completedAt === null ? deleteField() : completedAt;
    /* Corkboard v2 — an unpinned note carries no `pinned` at all (absence is "not pinned") */
    if (pinned !== undefined) patch.pinned = pinned ? true : deleteField();
    /* Corkboard v2 — a note's link can change after it is made (agent and query above); null removes the field */
    if (manuscriptId !== undefined) patch.manuscriptId = manuscriptId === null ? deleteField() : manuscriptId;
    try {
      await updateDoc(doc(db, "users", currentUser.id, "tasks", id), patch);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/tasks/${id}`);
    }
  };

  const deleteUserTask = async (id: string) => {
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, "users", currentUser.id, "tasks", id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `users/${currentUser.id}/tasks/${id}`);
    }
  };

  /**
   * The undo's inverse of deleteUserTask — the captured document written back VERBATIM.
   *
   * ⚠️ NOTHING IS RESTAMPED, and that is the whole point. `createdAt` decides where the note lands
   * on a board sorted by it; `updatedAt`, `committedDate`, `estimateMin`, `tags` and `colour` are
   * facts the writer held before the removal, and a restore that regenerates any of them returns
   * a DIFFERENT note wearing the same words. setDoc rather than update, because the document no
   * longer exists — and the whole map is allowlisted (isValidUserTask hasOnly, `colour` included
   * since the 22 Aug dev rules deploy), so the create validates exactly as the original did.
   */
  const restoreUserTask = async (task: UserTask): Promise<void> => {
    if (!currentUser) return;
    try {
      await setDoc(doc(db, "users", currentUser.id, "tasks", task.id), task);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}/tasks/${task.id}`);
    }
  };

  /**
   * The Noteboard's paper colour — its own write, deliberately.
   *
   * ⚠️ IT IS NEVER PART OF A CREATE. `isValidUserTask` validates with `keys().hasOnly([...])`, so
   * one unlisted key does not cost the key, it denies the whole document. Carried on create, a
   * pink note would not be a yellow note — it would be no note. The note is created plain and the
   * colour follows here, so a denial costs the colour and never the writing.
   *
   * ⚠️ AND IT RETURNS AN ANSWER RATHER THAN SWALLOWING ONE. `colour` is in firestore.rules but the
   * rules have not been deployed, so until they are this is denied and the caller must be able to
   * say so. `false` means "the colour did not land"; the note still reads yellow, which is what
   * `noteColour` returns for a note that has none.
   */
  const setUserTaskColour = async (id: string, colour: StoredNoteColour): Promise<boolean> => {
    if (!currentUser) return false;
    try {
      await updateDoc(doc(db, "users", currentUser.id, "tasks", id), {
        colour, updatedAt: new Date().toISOString(),
      });
      return true;
    } catch (e) {
      console.error(`Firestore error [UPDATE] users/${currentUser.id}/tasks/${id} (colour): ${e instanceof Error ? e.message : String(e)}`);
      return false;
    }
  };

  const updateQuery = async (queryId: string, fields: Partial<Query>, opts?: { stampPackage?: string }) => {
    if (!currentUser) return;
    const targetQ = queries.find(q => q.id === queryId);
    if (!targetQ) return;
    /* Controls: entry v1 · follow-up 2 — a reminder set or changed here carries when (lib/reminderStamp) */
    fields = withReminderStamp(fields as Record<string, unknown>, targetQ) as Partial<Query>;

    try {
      /* A correction onto a never-sent package stamps its first-sent lock in the SAME batch as the
         query update — the packageLock law, as logging does (Nick, 28 Sep). */
      const stampTarget = opts?.stampPackage ? packages.find((p) => p.id === opts.stampPackage) : undefined;
      if (stampTarget && !isPackageLocked(stampTarget)) {
        const batch = writeBatch(db);
        batch.update(doc(db, "users", currentUser.id, "queries", queryId), fields);
        batch.update(doc(db, "users", currentUser.id, "packages", stampTarget.id), { firstSentAt: new Date().toISOString() });
        await batch.commit();
      } else {
        await updateDoc(doc(db, "users", currentUser.id, "queries", queryId), fields);
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/queries/${queryId}`);
    }
  };

  const writeVersionChange: DbContextType["writeVersionChange"] = async (msId, fields, extra) => {
    if (!currentUser) return false;
    const orDelete = <T,>(v: T | null | undefined) => (v === null ? deleteField() : v);
    try {
      const batch = writeBatch(db);
      if (fields) {
        const up: Record<string, unknown> = {};
        if (fields.bookVersions !== undefined) up.bookVersions = orDelete(fields.bookVersions);
        if (fields.inUseBookVersionId !== undefined) up.inUseBookVersionId = orDelete(fields.inUseBookVersionId);
        if (fields.bookVersionSeq !== undefined) up.bookVersionSeq = orDelete(fields.bookVersionSeq);
        batch.update(doc(db, "users", currentUser.id, "manuscripts", msId), up);
      }
      for (const p of extra?.packages ?? []) batch.update(doc(db, "users", currentUser.id, "packages", p.id), { bookVersionId: orDelete(p.bookVersionId) });
      for (const q of extra?.queries ?? []) batch.update(doc(db, "users", currentUser.id, "queries", q.id), { bookVersionId: orDelete(q.bookVersionId) });
      await batch.commit();
      return true;
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/manuscripts/${msId}`);
      return false;
    }
  };

  // General add activity logger.
  // ⚠️ IT NEVER THROWS (timeline writer fix v1): a failure is logged and returned as
  // `{ success: false, error }` — see lib/activityWrite.ts. A caller whose entry IS the record checks
  // `success`; every narration caller carries on, because its own action already landed.
  const addActivity = async (act: ActivityInput, opts?: ActivityWriteOpts): Promise<{ success: boolean; error?: string }> => {
    if (!currentUser) return { success: false, error: "Session required." };
    const r = await writeActivity(db, currentUser.id, act, opts);
    return r.success ? { success: true } : { success: false, error: r.error };
  };

  /**
   * Correction primitive: delete an activity, then recompute — the query's status, dates,
   * round, and response flag follow the corrected log. Online it also removes the same-id
   * per-query log entry when one exists (updateQueryStatus and the backfill write the two
   * stores under one id; response/mark-sent projections have independent ids and are cosmetic).
   */
  /**
   * ⚠️ REMOVAL WITH AN INVERSE — the correction sheet promises an undo, so one has to exist.
   *
   * `deleteActivity` has no counterpart, and the first wiring of the correction sheet handed its
   * toast an empty restore: the writer would have been offered "Undo", pressed it, and been told
   * the entries were back while nothing moved. That is worse than offering no undo at all, because
   * it converts a recoverable mistake into one the writer believes they already fixed.
   *
   * ⚠️ THE DOCUMENTS ARE READ BEFORE THEY ARE DELETED, and the closure holds them. Restoring "by id"
   * is only possible if something kept the contents, and after the delete there is nowhere left to
   * read them from — so the capture happens first or not at all.
   *
   * ⚠️ AND BOTH STORES TRAVEL TOGETHER. An entry is a projection in the global feed and a document
   * in the query's own log; restoring one would leave the timeline and the feed disagreeing about
   * what happened, which is the exact divergence the two-store arrangement is written to avoid.
   */
  const deleteActivities = async (ids: string[]): Promise<() => Promise<void>> => {
    if (!currentUser) return async () => {};
    const uid = currentUser.id;
    const captured: { id: string; queryId?: string; feed?: any; log?: any }[] = [];

    for (const id of ids) {
      const queryId = activities.find((a) => a.id === id)?.queryId;
      const feedRef = doc(db, "users", uid, "activities", id);
      const feedSnap = await getDoc(feedRef);
      let log: any;
      if (queryId) {
        const logSnap = await getDoc(doc(db, "users", uid, "queries", queryId, "activity", id));
        if (logSnap.exists()) log = logSnap.data();
      }
      captured.push({ id, queryId, feed: feedSnap.exists() ? feedSnap.data() : undefined, log });
    }

    for (const id of ids) await deleteActivity(id);

    return async () => {
      for (const c of captured) {
        if (c.feed) await setDoc(doc(db, "users", uid, "activities", c.id), c.feed);
        if (c.log && c.queryId) await setDoc(doc(db, "users", uid, "queries", c.queryId, "activity", c.id), c.log);
      }
      /* ⚠️ RECOMPUTE ONCE PER QUERY, AFTER EVERY DOCUMENT IS BACK — a recompute run between two
         restores would derive from a log that is momentarily half-restored, and write a status the
         writer never had. */
      const qids = Array.from(new Set(captured.map((c) => c.queryId).filter(Boolean) as string[]));
      for (const qid of qids) await recompute(qid);
    };
  };

  /**
   * Read one query's authoritative activity log. The preview needs the TARGET's log to derive what
   * the target becomes, and the page only ever subscribes to the selected query's.
   *
   * ⚠️ IT RETURNS THE RAW DOCUMENTS, not a rendered shape — `previewCorrection` and
   * `buildTimelineRows` both take raw docs, and handing them anything pre-digested here would put a
   * second reading of the log between the engine and the truth.
   */
  const readQueryActivity = async (queryId: string): Promise<{ id: string; data: Record<string, unknown> }[]> => {
    if (!currentUser) return [];
    const snap = await getDocs(collection(db, "users", currentUser.id, "queries", queryId, "activity"));
    return snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
  };

  /**
   * ⚠️ MOVE AN ENTRY BETWEEN TWO QUERIES — THE RISKIEST WRITE IN THE CORRECTION FEATURE, because
   * two logs change and one reversal has to undo both.
   *
   * ⚠️ IT IS ONE BATCH, SO THERE IS NO HALF-MOVE TO FIND. Written as four sequential writes, a
   * failure between the target's set and the source's delete leaves the entry in BOTH histories, and
   * a failure the other way leaves it in NEITHER — the second being unrecoverable, because after the
   * delete nothing holds the contents. A `writeBatch` commits all four or none, which removes that
   * class of outcome rather than handling it.
   *
   * ⚠️ WHAT IS *NOT* IN THE BATCH IS THE TWO RECOMPUTES, and that is the honest residue. Firestore
   * batches document writes, not derivations, so a failure after the commit leaves both logs correct
   * and one or both queries' DERIVED fields stale. That is the recoverable direction — the log is
   * the fact, derived fields are rebuilt from it by the next write to either query — and it is
   * reported rather than hidden. A stale derived field shows as a status that has not caught up; a
   * lost log entry could not be shown at all.
   *
   * ⚠️ AND THE CAPTURE HAPPENS BEFORE THE BATCH, never after. Same rule as `deleteActivities`: the
   * closure that reverses this is built from documents read while they still exist.
   */
  const moveActivity = async (
    activityId: string,
    fromQueryId: string,
    toQueryId: string,
    patch?: { note?: string },
  ): Promise<{ success: boolean; error?: string; undo: () => Promise<void> }> => {
    const noop = async () => {};
    if (!currentUser) return { success: false, error: "Session required.", undo: noop };
    const uid = currentUser.id;

    const logRef = doc(db, "users", uid, "queries", fromQueryId, "activity", activityId);
    /**
     * ⚠️ THE FEED TWIN IS RESOLVED, NOT ASSUMED (26 Aug). This took the same id in both stores; where
     * `recordMaterialsSent` minted divergent ones the lookup missed, `feedAfter` fell to null, and
     * the move left the projection still naming the OLD query — the same hole as the three delete
     * primitives, in the one operation whose entire purpose is to change which query an event
     * belongs to. Same narrow fallback: same query, same status, nearest time.
     */
    let feedRef = doc(db, "users", uid, "activities", activityId);
    let [logSnap, feedSnap] = await Promise.all([getDoc(logRef), getDoc(feedRef)]);
    if (logSnap.exists() && !feedSnap.exists()) {
      const d = logSnap.data() as Record<string, unknown>;
      const want = d.resultingStatus ?? d.type ?? null;
      if (want !== null) {
        const raw = (d.createdAt as { toDate?: () => Date })?.toDate?.().toISOString() ?? (d.createdAt as unknown as string);
        const at = getActivityTime(raw);
        const cands = activities.filter((a) => a.queryId === fromQueryId && a.resultingStatus === want);
        if (cands.length) {
          const best = cands.map((a) => ({ id: a.id, d: Math.abs(getActivityTime(a.date) - at) }))
            .sort((x, y) => x.d - y.d)[0].id;
          feedRef = doc(db, "users", uid, "activities", best);
          feedSnap = await getDoc(feedRef);
        }
      }
    }
    if (!logSnap.exists()) return { success: false, error: "That entry is no longer on this query.", undo: noop };

    const logBefore = logSnap.data() as Record<string, unknown>;
    const feedBefore = feedSnap.exists() ? (feedSnap.data() as Record<string, unknown>) : null;
    const target = queries.find((q) => q.id === toQueryId);

    /* ⚠️ THE FEED TWIN'S `queryId` AND `manuscriptId` BOTH MOVE. Leaving the manuscript behind would
       file the event under the destination query while the global feed still counted it against the
       old book — the two-store divergence, one field deep. */
    const logAfter = patch?.note !== undefined ? { ...logBefore, note: patch.note } : logBefore;
    const feedAfter = feedBefore ? {
      ...feedBefore,
      queryId: toQueryId,
      manuscriptId: target?.manuscriptId ?? feedBefore.manuscriptId,
      ...(patch?.note !== undefined ? { details: patch.note } : {}),
    } : null;

    try {
      const batch = writeBatch(db);
      batch.delete(logRef);
      batch.set(doc(db, "users", uid, "queries", toQueryId, "activity", activityId), logAfter);
      if (feedAfter) batch.set(feedRef, feedAfter);
      await batch.commit();
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${uid}/queries/${toQueryId}/activity/${activityId}`);
      /* ⚠️ THE BATCH IS ALL-OR-NOTHING, so a failure here means NOTHING moved — the message can say
         so plainly rather than hedging about what state the record might be in. */
      return { success: false, error: "Couldn't move that entry — nothing was changed.", undo: noop };
    }

    /* ⚠️ PAST THIS POINT THE LOGS ARE CORRECT AND ONLY DERIVED FIELDS CAN LAG (see the note above).
       Each recompute is independent: if the first throws, the second must still run, or a failure on
       the source would leave the TARGET stale as well for no reason. */
    const stale: string[] = [];
    for (const qid of [fromQueryId, toQueryId]) {
      try { await recompute(qid); } catch { stale.push(qid); }
    }
    if (stale.length) console.warn(`[move] entry moved; derived fields stale on ${stale.join(", ")} until the next write`);

    return {
      success: true,
      /* ⚠️ ONE CLOSURE, BOTH QUERIES, ONE BATCH — never a reversal per side. Two undos for one act
         would leave the writer choosing which half of a move to keep. */
      undo: async () => {
        const batch = writeBatch(db);
        batch.delete(doc(db, "users", uid, "queries", toQueryId, "activity", activityId));
        batch.set(logRef, logBefore);
        if (feedBefore) batch.set(feedRef, feedBefore);
        await batch.commit();
        await recompute(toQueryId);
        await recompute(fromQueryId);
      },
    };
  };

  const deleteActivity = async (id: string) => {
    if (!currentUser) return;
    const target = activities.find(act => act.id === id);

    try {
      /* ⚠️ AN ACTIVITY WITH NO QUERY IS FEED-ONLY, and dropping it here would have been a second
         regression of my own making: the old code deleted the feed row OUTSIDE this branch, so a
         "Added new title" row would have stopped being deletable at all. */
      if (!target?.queryId) {
        await deleteDoc(doc(db, "users", currentUser.id, "activities", id));
      } else {
        /**
         * ⚠️ THE AUTHORITATIVE DOC FIRST, AND BOTH IN ONE BATCH (26 Aug). This deleted the FEED row
         * and then tried the subcollection twin by the same id inside a swallowing catch — whose
         * comment read "No same-id twin in the authoritative log — nothing status-bearing to
         * remove". That is exactly backwards where the ids diverge: the twin exists, the delete
         * misses it, and the writer removes a rejection from the timeline while `recomputeQuery`
         * goes on deriving Rejected from the copy nobody can see. Of the three primitives that
         * carried this hole it was the dangerous one, because it left the AUTHORITATIVE store dirty.
         */
        await removeActivityEverywhere(target.queryId, id);
        await recompute(target.queryId);
        // A deleted NUDGE must FULLY undo (the delete-desync fix): recompute derives status/dates but
        // never touches nudgeDate/lastNudgeSentDate, which grace + tasks read. Re-derive that snapshot
        // from the REMAINING nudge activities (or clear it), and release the snoozed reminder flag when
        // none remain — so the query drops out of grace and behaves as never-nudged.
        if (target.activityType === ActivityType.NUDGE_SENT) {
          try {
            const snap = await getDocs(collection(db, "users", currentUser.id, "queries", target.queryId, "activity"));
            const remaining = snap.docs.map((d) => d.data()).filter((d) => (d as any).type === NUDGE_NESTED_TYPE) as StoredNudge[];
            const rec = reconcileNudge(remaining);
            await updateDoc(doc(db, "users", currentUser.id, "queries", target.queryId), {
              nudgeDate: rec.nudgeDate ?? (deleteField() as unknown as string),
              /* follow-up 2 — the check-in that comes back was set when its nudge was logged */
              nudgeSetAt: rec.nudgeDate && rec.lastNudgeSentDate ? rec.lastNudgeSentDate : (deleteField() as unknown as string),
              lastNudgeSentDate: rec.lastNudgeSentDate ?? (deleteField() as unknown as string),
            });
            if (!rec.hasNudges) await resolveTaskFlag(flagKeyForTask("nudge_overdue", target.queryId));
          } catch {
            // Best-effort: the activity delete already committed; a failed reconcile must not surface.
          }
        }
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `users/${currentUser.id}/activities/${id}`);
    }
  };

  /**
   * Correction primitive: patch one entry in a query's AUTHORITATIVE activity log (the per-query
   * subcollection), then recompute. Fixing a mis-recorded event — its date, wording, or the
   * status it produced — mutates the log and the derived fields follow. The correction UI (next
   * task) calls this.
   */
  const editActivity = async (
    queryId: string,
    activityId: string,
    /**
     * ⚠️ `bookVersionId` TAKES `null` TO MEAN "CLEAR IT", not `""`.
     *
     * Checked rather than assumed (D1): `""` is a FORM-level value here — the modal's select uses it
     * for "none" and the write path turns it into an omitted key. Package SLOTS are the opposite,
     * because `isValidPackage` requires all three keys present, so `UNFILLED_SLOT` is a stored `""`.
     * Two conventions in one feature area, and copying the wrong one would store a version id of the
     * empty string that every reader would then have to special-case.
     */
    patch: Partial<Pick<Activity, "description" | "details" | "date" | "resultingStatus">>
      & { bookVersionId?: string | null }
      /** Controls: entry v1 — an agent-reply entry's kind, new date ("YYYY-MM-DD"; null clears) and words (null clears) */
      & { reply?: { kind?: ReplyKind; date?: string | null; words?: string | null } }
  ) => {
    if (!currentUser) return;

    try {
      // Map the Activity-shaped patch onto the subcollection doc's field names.
      const subPatch: Record<string, any> = {};
      if (patch.description !== undefined) subPatch.note = patch.description;
      /**
       * ⚠️ `details` WAS ACCEPTED AND NEVER MAPPED — a silent divergence between the two stores.
       * The patch type has always listed it, and this block handled description, date and
       * resultingStatus only, so a details edit reached the GLOBAL projection while the
       * AUTHORITATIVE log kept the old value. Nothing caught it because the one caller
       * (`TimelineComposer`) never sent one; the correction form sends details for most of what a
       * note edit is, and the fault would surface later as "the edit didn't save".
       *
       * ⚠️ IT MAPS ONTO `note`, LIKE `description`, because the subcollection has one prose field
       * and the timeline renders it beneath the row — which is where both the nudge's follow-up
       * line and the holding reply's kept words already live. A caller sending both wins with
       * `details`, deliberately: it is the field that carries the writer's own words.
       */
      if (patch.details !== undefined) subPatch.note = patch.details;
      if (patch.date !== undefined) subPatch.createdAt = Timestamp.fromDate(new Date(patch.date));
      if (patch.resultingStatus !== undefined) {
        subPatch.type = patch.resultingStatus;
        subPatch.resultingStatus = patch.resultingStatus;
      }
      /**
       * ⚠️ THE VERSION A SEND CARRIED (Part E, D1). Absent means "not recorded", so clearing it
       * DELETES the key rather than storing an empty string — `deleteField()`, matching every other
       * optional field on this record.
       *
       * ⚠️ AND IT IS PAYLOAD: `recomputeQuery` does not read it, so correcting a version cannot move
       * a status, a count or a date. That is the whole reason this field could be added to an
       * append-only log without touching the derivation.
       */
      if (patch.bookVersionId !== undefined) {
        subPatch.bookVersionId = patch.bookVersionId === null || patch.bookVersionId === ""
          ? deleteField()
          : patch.bookVersionId;
      }
      /* Controls: entry v1 — an agent-reply entry is corrected HERE, like every other step: its kind, its new date and
         its words, on both stores. Absent clears with `deleteField()`, the rule for every optional field on the log;
         the feed twin keeps the words in `details`. Nothing is recomputed from these (no status), and every surface
         they move reads them on render. */
      const feedPatch: Record<string, any> = { ...patch };
      delete feedPatch.reply;
      if (patch.reply) {
        const r = patch.reply;
        if (r.kind !== undefined) { subPatch[REPLY_KIND_FIELD] = r.kind; feedPatch[REPLY_KIND_FIELD] = r.kind; }
        if (r.date !== undefined) { subPatch[REPLY_DATE_FIELD] = r.date ? r.date : deleteField(); feedPatch[REPLY_DATE_FIELD] = r.date ? r.date : deleteField(); }
        if (r.words !== undefined) { const w = r.words?.trim(); subPatch.replyNote = w ? w.slice(0, 500) : deleteField(); feedPatch.details = w ? w.slice(0, 500) : ""; }
      }
      /* follow-up 3 — A CORRECTED HOLDING-REPLY-PACK ROW BECOMES THE NEW TYPE, on both stores: its legacy prose and stored
         weeks go, so clearing its date cannot bring the weeks back (the legacy reader falls back to them). Its words come
         from the patch, or are carried over from the prose. */
      if (patch.reply) {
        const cur = (await getDoc(doc(db, "users", currentUser.id, "queries", queryId, "activity", activityId))).data() as Record<string, unknown> | undefined;
        const legacy = readNestedReply(cur ? { ...cur, id: activityId } : null);
        if (cur && cur.type === LEGACY_HOLDING_NESTED_TYPE && legacy) {
          Object.assign(subPatch, { type: AGENT_REPLY_NESTED_TYPE, note: "", replyWeeks: deleteField() });
          feedPatch.activityType = AGENT_REPLY_TYPE;
          if (!(REPLY_KIND_FIELD in subPatch)) { subPatch[REPLY_KIND_FIELD] = legacy.kind; feedPatch[REPLY_KIND_FIELD] = legacy.kind; }
          if (!(REPLY_DATE_FIELD in subPatch) && legacy.dateMs != null) { const d0 = replyDayIso(legacy.dateMs); subPatch[REPLY_DATE_FIELD] = d0; feedPatch[REPLY_DATE_FIELD] = d0; }
          if (patch.reply.words === undefined && legacy.words) { subPatch.replyNote = legacy.words; feedPatch.details = legacy.words; }
        }
      }
      /**
       * ⚠️ BOTH STORES OR NEITHER (26 Aug). The projection patch was a swallowed best-effort whose
       * comment read "Projection row has an independent id — cosmetic only, recompute doesn't read
       * it". It is not cosmetic: an edit that reaches the authoritative log and misses the feed
       * leaves the DASHBOARD stating the old wording, the old date or the old status of an event the
       * writer has corrected — and the correction UI is built on this primitive, so every correction
       * would have carried the divergence forward.
       *
       * ⚠️ A BATCH, SO A FAILURE PATCHES NEITHER. Half an edit is worse than none: the writer is
       * told it saved, and two surfaces then disagree with no way to tell which is current.
       */
      const subRef = doc(db, "users", currentUser.id, "queries", queryId, "activity", activityId);
      const feedById = await getDoc(doc(db, "users", currentUser.id, "activities", activityId));
      let feedId: string | null = feedById.exists() ? activityId : null;
      if (!feedId) {
        /* the divergent-id fallback, same rule as `removeActivityEverywhere`: same query, same
           status, nearest time — narrow on purpose, and silent where the status is unknown */
        const subNow = (await getDoc(subRef)).data() as Record<string, unknown> | undefined;
        const want = subNow ? (subNow.resultingStatus ?? subNow.type ?? null) : null;
        if (want !== null) {
          const raw = (subNow?.createdAt as { toDate?: () => Date })?.toDate?.().toISOString()
            ?? (subNow?.createdAt as unknown as string);
          const at = getActivityTime(raw);
          const cands = activities.filter((a) => a.queryId === queryId && a.resultingStatus === want);
          feedId = cands.length
            ? cands.map((a) => ({ id: a.id, d: Math.abs(getActivityTime(a.date) - at) }))
                .sort((x, y) => x.d - y.d)[0].id
            : null;
        }
      }
      if (Object.keys(subPatch).length > 0 || feedId) {
        const batch = writeBatch(db);
        if (Object.keys(subPatch).length > 0) {
          batch.update(subRef, subPatch);
        }
        if (feedId && Object.keys(feedPatch).length > 0) batch.update(doc(db, "users", currentUser.id, "activities", feedId), feedPatch);
        await batch.commit();
      }
      await recompute(queryId);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/queries/${queryId}/activity/${activityId}`);
    }
  };

  // User Profile updater
  const updateUserProfile = async (fields: Partial<User>) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...fields };

    // Optimistically reflect the change locally so UI gates (e.g. the onboarding
    // gate keyed on onboardingComplete) advance immediately and never get stuck
    // waiting on the Firestore round-trip. The onSnapshot listener reconciles
    // with the server copy once the write lands.
    setCurrentUser(updated);

    try {
      await updateDoc(doc(db, "users", currentUser.id), fields);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}`);
    }
  };

  // Leaf writer — the same optimistic model, applied to a nested copy (never a flat dotted key).
  const updateUserPaths = async (paths: UserPaths) => {
    if (!currentUser || Object.keys(paths).length === 0) return;
    setCurrentUser(applyUserPaths(currentUser, paths));
    try {
      await updateDoc(doc(db, "users", currentUser.id), paths);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}`);
    }
  };

  // ── Task flags — the user's STANCE on a derived task (snooze / commit / skip / resolve). ──
  const DAY_MS = 86400000;
  const upsertTaskFlag = async (
    key: TaskFlagKey,
    patch: { snoozedUntil?: string | null; committedDate?: string | null; skippedAt?: string | null; resolvedAt?: string | null; bumpSnooze?: boolean; unbumpSnooze?: boolean },
  ) => {
    if (!currentUser) return;
    const id = taskFlagId(key);
    const existing = taskFlags.find(f => f.id === id);
    // `null` in a patch CLEARS the field (full-overwrite write); `undefined` keeps the existing value.
    const resolve = (p: string | null | undefined, cur: string | undefined): string | undefined =>
      p === null ? undefined : p !== undefined ? p : cur;
    // unbumpSnooze = the finishing pack's undo compensator: a snooze undo fully restores,
    // INCLUDING the ×n count the bump added (floored at 0; no rules change — the field exists).
    const next: TaskFlag = { id, userId: currentUser.id, taskType: key.taskType, snoozeCount: Math.max(0, (existing?.snoozeCount ?? 0) + (patch.bumpSnooze ? 1 : 0) - (patch.unbumpSnooze ? 1 : 0)) };
    const qid = key.queryId ?? existing?.queryId; if (qid) next.queryId = qid;
    const aid = key.agentId ?? existing?.agentId; if (aid) next.agentId = aid;
    const rule = key.rule ?? existing?.rule; if (rule) next.rule = rule;
    const su = resolve(patch.snoozedUntil, existing?.snoozedUntil); if (su) next.snoozedUntil = su;
    const cd = resolve(patch.committedDate, existing?.committedDate); if (cd) next.committedDate = cd;
    const sk = resolve(patch.skippedAt, existing?.skippedAt); if (sk) next.skippedAt = sk;
    const ra = resolve(patch.resolvedAt, existing?.resolvedAt); if (ra) next.resolvedAt = ra;
    try {
      await setDoc(doc(db, "users", currentUser.id, "taskFlags", id), next);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}/taskFlags/${id}`);
    }
  };
  /**
   * To-do list v5.1 §I.4 — THE UNDO'S WRITE for a set-aside choice: the flag as it was BEFORE, written back whole, or
   * deleted where there was none. An inverse through `upsertTaskFlag` cannot do this — it always writes a document,
   * so undoing a first snooze left a stanceless flag behind (the same fault Agent card v1 records for "strip the field").
   */
  const restoreTaskFlag = async (id: string, flag: TaskFlag | null): Promise<void> => {
    if (!currentUser) return;
    try {
      if (flag) await setDoc(doc(db, "users", currentUser.id, "taskFlags", id), flag);
      else await deleteDoc(doc(db, "users", currentUser.id, "taskFlags", id));
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}/taskFlags/${id}`);
    }
  };
  const snoozeTaskFlag = (key: TaskFlagKey, days: number) =>
    upsertTaskFlag(key, { snoozedUntil: new Date(Date.now() + days * DAY_MS).toISOString(), bumpSnooze: true });
  const resolveTaskFlag = (key: TaskFlagKey) => upsertTaskFlag(key, { resolvedAt: new Date().toISOString() });
  /** One-shot backfill of the legacy dismissedTasks collection into taskFlags. Nick runs once. */
  const migrateDismissedTasks = async (): Promise<number> => {
    if (!currentUser) return 0;
    let n = 0;
    for (const d of dismissedTasks) {
      const flag = buildTaskFlagFromDismissed(d, currentUser.id);
      try { await setDoc(doc(db, "users", currentUser.id, "taskFlags", flag.id), flag); n++; } catch { /* best-effort */ }
    }
    return n;
  };

  /**
   * To-do nudge or close v1 · Phase 4 (Nick, 2 Dec) — NO MUTE LASTS FOR EVER. A flag still carrying the old permanent mute
   * (`MUTED_UNTIL`, year 3000: "Stop nudging", the tasks pop-up's tick, a nudge logged with no check-back date, the
   * legacy dismissedTasks) becomes a set-aside item dated today — `skippedAt`, listed in the Done tab's Set aside with
   * Bring back, and a query's comes back on its own when anything newer happens on it. Idempotent: once written, the
   * flag no longer carries the mute. Nothing writes `MUTED_UNTIL` any more (src/lib/noPermanentMute.test.ts).
   */
  useEffect(() => {
    if (!currentUser || !taskFlagsReady) return;
    const at = new Date().toISOString();
    for (const key of oldMuteKeys(taskFlags)) void upsertTaskFlag(key, { snoozedUntil: null, skippedAt: at });
    /* Phase 5 — an old bulk "what you sent" flag becomes per-query records (lib/queryMaterialsGap `bulkToPerQuery`), then
       is resolved: a new gap is never hidden by it */
    const bulk = taskFlags.find((f) => f.taskType === "materials_unrecorded_bulk" && !f.resolvedAt && (f.skippedAt || f.snoozedUntil));
    if (bulk && collectionsReady && activitiesReady) {
      const gaps = queriesMissingMaterials({ queries, activities, agents, manuscripts, displayName: agentPrimary });
      const sentMs = (id: string) => { const t = Date.parse(String(queries.find((q) => q.id === id)?.dateSent ?? "")); return Number.isFinite(t) ? t : null; };
      void (async () => {
        for (const r of bulkToPerQuery({ skippedAt: bulk.skippedAt, snoozedUntil: bulk.snoozedUntil === MUTED_UNTIL ? undefined : bulk.snoozedUntil }, gaps, sentMs)) {
          await upsertTaskFlag({ taskType: "materials_unrecorded", queryId: r.queryId } as TaskFlagKey, r.patch);
        }
        await upsertTaskFlag({ taskType: bulk.taskType, ...(bulk.queryId ? { queryId: bulk.queryId } : {}) } as TaskFlagKey, { resolvedAt: at });
      })();
    }
  }, [taskFlags, taskFlagsReady, currentUser?.id, collectionsReady, activitiesReady]); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * Stop suggesting a derived task — the writer's stance, persisted as a taskFlag and nothing else.
   *
   * ⚠️ IT WRITES NO ACTIVITY, AND UNTIL 21 SEP IT DID. This function special-cased `nudge_overdue`
   * and wrote a **`NUDGE_SENT` activity** first — "Nudge sent to {agent} at {agency}", with a
   * fabricated "They've had your query for N days" — so dismissing or snoozing a nudge SUGGESTION
   * recorded that the writer had chased the agent, which they had not. A control whose entire
   * meaning is "stop asking me" was making a claim about a real person's correspondence.
   *
   * ⚠️ AND IT WAS A RUNG THE QUERY HAD NEVER HEARD OF. It went into `users/{uid}/activities` alone
   * — no twin in the authoritative `queries/{id}/activity`, no `lastNudgeSentDate` — so it showed
   * up in the feed, the board's recent strip, the calendar and the row facts while everything that
   * reads the query still said the agent had never been nudged. `logNudge` is the write that does
   * this properly, both stores and both fields; dismissing is the flag and only the flag.
   *
   * ⚠️ `upsertTaskFlag` IS THE ONE WRITER. This is the named intent on top of it — the place the
   * dismiss vocabulary is turned into a patch — so a caller never re-derives `MUTED_UNTIL` or the
   * days arithmetic for itself.
   */
  const dismissTask = async (taskType: string, relatedRecordId: string, dismissType: DismissType, snoozeDays?: number) => {
    if (!currentUser) return;
    const key = flagKeyForTask(taskType, relatedRecordId);

    /**
     * ⚠️ `"lift"` EXISTS BECAUSE THE INVERSE HAD NOWHERE TO GO, AND THE NEAREST NEIGHBOUR IT WAS
     * GIVEN WAS A NO-OP. Both of Queries' undos said `dismissTask(…, "fixed snooze", 0)` meaning
     * "put it back" — and `0` is falsy, so `snoozedUntil` came out `undefined`, which
     * `upsertTaskFlag` reads as KEEP. The undo therefore left the snooze exactly where it was and
     * incremented the snooze count on the way past: an undo that restores nothing, which is worse
     * than no undo because it looks like it worked. The union could not express the choice the UI
     * was offering, so the union was wrong.
     *
     * A snooze of zero days or fewer is not a snooze either, so it funnels here rather than
     * silently keeping the old date — nothing reachable does that today, which makes this a trap
     * closed rather than a behaviour changed.
     */
    if (dismissType === "lift" || (dismissType === "fixed snooze" && !(snoozeDays && snoozeDays > 0))) {
      await upsertTaskFlag(key, { snoozedUntil: null, unbumpSnooze: true });
      return;
    }

    // fixed snooze → snoozedUntil in N days. ("custom date" flows through logNudge, not here, and keeps whatever the
    // flag already carried.) There is no permanent mute (To-do nudge or close v1 · Phase 4).
    const snoozedUntil =
      dismissType === "fixed snooze" ? new Date(Date.now() + snoozeDays! * DAY_MS).toISOString()
      : undefined;
    await upsertTaskFlag(key, { snoozedUntil, bumpSnooze: true });
  };

  // Log a nudge — the smallest-blast-radius write set (see lib/logNudge.ts). Does NOT piggyback on
  // dismissTask, does NOT touch status/responseDeadline, and is not a response.
  const logNudge = async (
    queryId: string,
    args: { checkBackDate?: string; note?: string; eventDate?: string }
  ): Promise<{ success: boolean; error?: string; activityId?: string; prior?: { nudgeDate?: string; nudgeSetAt?: string; lastNudgeSentDate?: string } }> => {
    if (!currentUser) return { success: false, error: "Session required." };
    const q = queries.find(item => item.id === queryId);
    if (!q) return { success: false, error: "Query not found." };
    const agent = agents.find(a => a.id === q.agentId) || null;

    const writes = buildNudgeWrites(q, agent, args, new Date());
    /* §4 (respond-nudge) — the undo's raw material, captured BEFORE any write. Additive: the
       return gains optional receipt members every existing caller ignores. */
    const prior = {
      ...(typeof (q as unknown as Record<string, unknown>).nudgeDate === "string" ? { nudgeDate: (q as unknown as Record<string, string>).nudgeDate } : {}),
      ...(typeof (q as unknown as Record<string, unknown>).nudgeSetAt === "string" ? { nudgeSetAt: (q as unknown as Record<string, string>).nudgeSetAt } : {}),
      ...(typeof (q as unknown as Record<string, unknown>).lastNudgeSentDate === "string" ? { lastNudgeSentDate: (q as unknown as Record<string, string>).lastNudgeSentDate } : {}),
    };

    // ONE event id for both stores (the saveQueryEdits same-id-twin convention).
    const actId = "act-" + Math.random().toString(36).substr(2, 9);
    /* ⚠️ THE ROW AND THE DATE ARE ONE BATCH (timeline writer fix v1) — lib/nudgeWrite.ts.
       1 — AUTHORITATIVE, together: the per-query row the Tracking timeline reads, and the query's
           nudge fields (exactly what updateQuery wrote here). Either both land or neither.
       2 — after it, and unable to fail the nudge: the PROJECTION twin in the global feed (same build,
           same id), and the task flag that hides nudge_overdue until the check-back date.
           ⚠️ To-do nudge or close v1 (Nick, 2 Dec): no check-back date is no longer the permanent mute —
           it is a dated hold, the agent's reply time from the nudge (or six weeks). */
    const r = await commitNudge(db, currentUser.id, queryId, actId, writes, {
      writeTwin: () => addActivity({ ...writes.activity, id: actId }),
      /* To-do nudge or close v1 — always the day it comes back: no check-back date is a dated hold (lib/logNudge `nudgeHoldISO`) */
      writeFlag: () => upsertTaskFlag(flagKeyForTask("nudge_overdue", queryId), { snoozedUntil: writes.dismissal.resurfaceDate }),
    }, q as unknown as { nudgeDate?: unknown });
    return r.success ? { success: true, activityId: actId, prior } : { success: false, error: r.error };
  };

  /* undo and bulk close v1, Phase 3 — the nudge's Undo keys off the authoritative row, never the feed: a feed twin
     that failed to write (allowed since the timeline writer fix) used to leave the Undo nothing to find, or the
     PREVIOUS nudge to remove. lib/nudgeUndo does it in one batch; the flag is released after, as deleteActivity did. */
  const undoNudge = async (queryId: string, activityId: string, prior: { nudgeDate?: string; lastNudgeSentDate?: string }) => {
    if (!currentUser) throw new Error("Session required.");
    await undoNudgeWrite(db, currentUser.id, queryId, activityId, prior, {
      releaseFlag: () => resolveTaskFlag(flagKeyForTask("nudge_overdue", queryId)),
    });
  };

  /**
   * Controls: entry v1 — record the agent's reply that moves nothing: a chaser, a holding reply or a note (it
   * replaces the holding-reply pack's `recordHoldingReply`; lib/agentReply.ts says what the entry does).
   *
   * ⚠️ THE TWIN-WRITE CONVENTION, AND DELIBERATELY NOT `recordQueryResponse`. That function is the
   * app's single RESPONSE path and its whole contract is that a rung carries a `resultingStatus`;
   * this event has none by construction. Same shape as `logNudge` — authoritative nested row first
   * (abort on failure, because nothing may land without the source of truth), then the global
   * projection under the SAME id, best-effort.
   *
   * ⚠️ AND NO `recomputeQuery` CALL. There is nothing to recompute: derivation reads only
   * status-bearing rungs, so running it would do identical work for an identical result. Its
   * absence is the clearest statement in this function that the event changes nothing stored.
   *
   * ⚠️ THE UNDO DELETES WHAT THIS CREATED — both twins, no compensating entries (the repo's undo
   * law). Everything the reply affected was derived from those two documents' existence, so
   * removing them restores the previous state exactly.
   */
  const recordAgentReply = async (
    queryId: string,
    input: AgentReplyInput,
  ): Promise<{ success: boolean; error?: string; undo: () => Promise<void> }> => {
    const noop = async () => {};
    if (!currentUser) return { success: false, error: "Session required.", undo: noop };
    const q = queries.find(item => item.id === queryId);
    if (!q) return { success: false, error: "Query not found.", undo: noop };
    const agent = agents.find(a => a.id === q.agentId) || null;

    const writes = buildAgentReplyWrites(q, agent, input);
    const actId = "act-" + Math.random().toString(36).substr(2, 9);
    try {
      await setDoc(doc(db, "users", currentUser.id, "queries", queryId, "activity", actId), writes.nested);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}/queries/${queryId}/activity/${actId}`);
      return { success: false, error: "Failed to record the reply.", undo: noop };
    }
    /* ⚠️ PROJECTION, AND IT CANNOT COST THE UNDO (timeline writer fix v1): the row already landed;
       a throw here used to lose the undo closure below for a reply that was recorded. */
    await narrate(() => addActivity({ ...writes.activity, id: actId }), `agent reply ${actId}`);
    return {
      success: true,
      undo: async () => {
        try {
          await deleteDoc(doc(db, "users", currentUser.id, "queries", queryId, "activity", actId));
          await deleteDoc(doc(db, "users", currentUser.id, "activities", actId));
        } catch (e) {
          handleFirestoreError(e, OperationType.DELETE, `users/${currentUser.id}/queries/${queryId}/activity/${actId}`);
        }
      },
    };
  };

  /** The interim offer journey's ONE completion write (journey-logic P3): the writer's decision,
   *  never a re-log of the offer. Twin-write convention from logNudge — authoritative nested row
   *  first (abort on fail), then the global projection under the SAME id, then recompute:
   *  DECLINED's resultingStatus WITHDRAWN closes the query via the single deriver; ACCEPTED is
   *  non-status (status stays OFFER; the task dies via hasOfferDecision in the engine). */
  const recordOfferDecision = async (queryId: string, decision: OfferDecision): Promise<{ success: boolean; error?: string }> => {
    if (!currentUser) return { success: false, error: "Not signed in." };
    const targetQ = queries.find(q => q.id === queryId);
    if (!targetQ) return { success: false, error: "Query not found." };
    const agent = agents.find(a => a.id === targetQ.agentId);
    const writes = buildOfferDecisionWrites(targetQ, agent, decision, new Date());

    const actId = "act-" + Math.random().toString(36).substr(2, 9);
    try {
      await setDoc(doc(db, "users", currentUser.id, "queries", queryId, "activity", actId), writes.nested);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.id}/queries/${queryId}/activity/${actId}`);
      return { success: false, error: "Failed to record the decision." };
    }
    // Projection twin, same id. ⚠️ It cannot stop the recompute below (timeline writer fix v1): a
    // throw here used to leave a DECLINED offer's query un-derived, its Withdrawn never written.
    await narrate(() => addActivity({ ...writes.activity, id: actId }), `offer decision ${actId}`);
    try {
      await recompute(queryId);
      return { success: true };
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.id}/queries/${queryId} [recordOfferDecision]`);
      return { success: false, error: "Recorded, but the query could not be re-derived." };
    }
  };

  return (
    <DbContext.Provider
      value={{
        currentUser,
        smartImportUsage,
        entitlement,
        authReady,
        collectionsReady,
        tasksReady,
        tasksReadFailed,
        agentsRead,
        retryAgents,
        queriesRead,
        manuscriptsRead,
        retryReads,
        activitiesReady,
        materialsReady: materialsReads === 63,
        manuscripts,
        versions,
        packages,
        agents,
        communityAgents,
        communityAgentsReady,
        queries,
        activities,
        journalEntries,
        notes,
        dismissedTasks,
        taskFlags,
        upsertTaskFlag,
        snoozeTaskFlag,
        resolveTaskFlag,
        migrateDismissedTasks,
        tasks,
        tasksIgnoringMutes,
        tasksDerived,
        restoreTaskFlag,
        login,
        signup,
        resetPassword,
        logout,
        addManuscript,
        updateManuscript,
        updateManuscriptQuiet,
        deleteManuscript,
        attachments,
        addAttachment,
        deleteAttachment,
        attachmentUrl,
        setManuscriptShelved,
        addVersion,
        updateVersion,
        deleteVersion,
        archiveVersion,
        addPackage,
        updatePackage,
        setQueryPackage,
        retirePackage,
        reconcileStamps,
        revertPackageEdition,
        deletePackage,
        restoreVersion,
        restorePackage,
        setActivePackage,
        addAgent,
        updateAgent,
        saveAgentEdits,
        deleteAgent,
        setAgentSetAside,
        addQuery,
        updateQueryStatus,
        /* the void face for the To-do handler table; the receipt face for Undo-offering callers.
           One implementation — the wrapper exists only because Promise<receipt> is not assignable
           to the interface's Promise<void>. */
        recordMaterialsSent: async (a) => { await recordMaterialsSent(a); },
        markSentWithReceipt: recordMaterialsSent,
        recordAgentReply,
        undoQueryStatus,
        updateQuery,
        writeVersionChange,
        deleteQuery,
        addJournalEntry,
        deleteJournalEntry,
        updateJournalEntry,
        pinJournalEntry,
        addNote,
        addPersonalGenre,
        updateNote,
        deleteNote,
        userTasks,
        addUserTask,
        updateUserTask,
        deleteUserTask,
        restoreUserTask,
        setUserTaskColour,
        addActivity,
        deleteActivity,
        deleteActivities,
        readQueryActivity,
        moveActivity,
        editActivity,
        updateUserProfile,
        updateUserPaths,
        dismissTask,
        logNudge,
        undoNudge,
        recordOfferDecision
      }}
    >
      {children}
    </DbContext.Provider>
  );
};

export const useScriptAllyDb = () => {
  const context = useContext(DbContext);
  if (!context) {
    throw new Error("useScriptAllyDb must be used within a DbProvider");
  }
  return context;
};

