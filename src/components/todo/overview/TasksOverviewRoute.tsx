/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tasks overview v1 — the route's slot. Every workspace page stays mounted, so the Overview is mounted the first time its
 * route is shown and kept from then on: until a writer opens it, it computes nothing beside the To-do list.
 */
import React, { useEffect, useState } from "react";
import { TasksOverview } from "./TasksOverview";

export const TasksOverviewRoute: React.FC<{ active: boolean }> = ({ active }) => {
  const [seen, setSeen] = useState(active);
  useEffect(() => { if (active) setSeen(true); }, [active]);
  return seen || active ? <TasksOverview /> : null;
};
