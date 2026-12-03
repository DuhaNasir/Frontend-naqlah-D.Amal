import { skillKey } from "../../auth/services/demoExtraction.js";
import { inferWorkOnlyConfirmed, reconcileReviewedWorkOnly } from "./workService.js";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isName = (value) => typeof value === "string" && value.trim().length > 0;
const names = (value) => Array.isArray(value) ? value.filter(isName) : [];

export function normalizeWorkProgress(state) {
  const records = Array.isArray(state.works) ? state.works.filter(isRecord) : [];
  const originalIds = new Map();
  for (const { id } of records) {
    if (isName(id)) originalIds.set(id, (originalIds.get(id) ?? 0) + 1);
  }

  const usedIds = new Set();
  const works = records.map((work, index) => {
    let id = work.id;
    if (!isName(id) || usedIds.has(id)) {
      let suffix = index + 1;
      do {
        id = `legacy-work-${suffix++}`;
      } while (originalIds.has(id) || usedIds.has(id));
    }
    usedIds.add(id);
    return { ...work, id, skills: names(work.skills) };
  });

  const candidates = Array.isArray(state.candidates)
    ? state.candidates.filter((skill) => isRecord(skill) && isName(skill.name))
    : [];
  const progress = {
    ...state,
    works,
    candidates,
    confirmed: names(state.confirmed),
    review: names(state.review),
    completed: isRecord(state.completed) ? state.completed : {},
  };
  if ([...originalIds.values()].some((count) => count > 1)) {
    progress.completed = Object.fromEntries(
      Object.entries(progress.completed).map(([activity, entry]) => {
        if ((originalIds.get(entry?.workId) ?? 0) < 2) return [activity, entry];
        // Preserve the completion when duplicate IDs make its work association ambiguous.
        const { workId, ...completion } = entry;
        return [activity, completion];
      }),
    );
  }

  progress.workOnlyConfirmed = Array.isArray(state.workOnlyConfirmed)
    ? [...new Set(names(state.workOnlyConfirmed).map(skillKey))]
    : inferWorkOnlyConfirmed(progress);
  return progress;
}

export function patchWorkProgress(state, changes) {
  const update = typeof changes === "function" ? changes(state) : changes;
  const next = { ...state, ...update };
  if (Array.isArray(update?.confirmed) && !Object.hasOwn(update, "workOnlyConfirmed")) {
    // The existing skill review writes confirmed selections without provenance.
    next.workOnlyConfirmed = reconcileReviewedWorkOnly(next);
  }
  return next;
}
