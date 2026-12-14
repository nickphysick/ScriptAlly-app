/**
 * Thread truth lock v1 · the send desk reads the thread (Nick, 14 Dec 2026) — the threads the To-do count and the send desk
 * read, live. Only the queries that need one: a request task whose query holds no request date (an import's "date needed"
 * step), and the query open on the desk. Every other count keeps reading the query's recomputed date, which is the same day.
 * One listener per query (the Query Centre's own, `orderBy("createdAt")`); `threadAskOf` turns each into the request the
 * thread draws.
 */
import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, orderBy, query as fsQuery } from "firebase/firestore";
import { db as fsdb } from "../../../lib/firebase";
import type { Query } from "../../../types";
import { threadAskOf, type ThreadAsk } from "../../../lib/threadAsk";

export function useThreadAsks(uid: string | null | undefined, queries: readonly Query[]): ReadonlyMap<string, ThreadAsk | null> {
  const [logs, setLogs] = useState<ReadonlyMap<string, { id: string; data: Record<string, unknown> }[]>>(new Map());
  const ids = useMemo(() => [...new Set(queries.map((q) => q.id))].sort(), [queries]);
  const key = ids.join("|");
  useEffect(() => {
    if (!uid || !ids.length) { setLogs(new Map()); return undefined; }
    const offs = ids.map((id) => onSnapshot(fsQuery(collection(fsdb, "users", uid, "queries", id, "activity"), orderBy("createdAt", "asc")),
      (s) => setLogs((m) => new Map(m).set(id, s.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> })))),
      () => setLogs((m) => { const n = new Map(m); n.delete(id); return n; })));
    return () => offs.forEach((off) => off());
  }, [uid, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return useMemo(() => {
    const out = new Map<string, ThreadAsk | null>();
    for (const q of queries) { const l = logs.get(q.id); if (l) out.set(q.id, threadAskOf(l, q)); }
    return out;
  }, [logs, queries]);
}
