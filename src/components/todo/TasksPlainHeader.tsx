/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * TasksPlainHeader — THE TASKS PAGES' PLAIN HEADER (Corkboard v17, design-refs/corkboard-v17). One component for the
 * To-do list and the Corkboard: the Materials pages' MaterialsPageHeader with the To-do list's placement and sizes
 * (tasksPlainHeader.css, `.mph.tph`), so the two headers are the same thing, not two look-alikes.
 *
 * The typewriter title, one line under it, the buttons on the right; an optional `aside` between the text and the
 * buttons (the Corkboard's "Pick a colour" and its papers). Under 800px tall the header is one row, as the To-do
 * list's was (To-do one screen v1). No page restyles it: a rule aimed at it on one route alone is refused by
 * corkboardV17.test.ts.
 */
import React from "react";
import { MaterialsPageHeader, type MaterialsPageHeaderProps } from "../materials/MaterialsPageHeader";
import "./tasksPlainHeader.css";

export const TasksPlainHeader: React.FC<MaterialsPageHeaderProps> = ({ className, aside, ...rest }) => (
  <MaterialsPageHeader {...rest} aside={aside}
    className={`tph${aside ? " tph--aside" : ""}${className ? ` ${className}` : ""}`} />
);
