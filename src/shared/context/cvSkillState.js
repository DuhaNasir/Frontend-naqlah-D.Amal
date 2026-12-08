import {
  canonicalSkill,
  isCvCandidate,
  manualSkillSource,
  mergeCandidates,
  previouslyConfirmedSource,
  skillKey,
} from "../../pages/auth/services/demoExtraction.js";

const list = (value) => (Array.isArray(value) ? value : []);
const isName = (value) => typeof value === "string" && value.trim().length > 0;
const bySkill = (names) => new Map(names.map((name) => [skillKey(name), name]));
const skillNames = (value) => [...bySkill(list(value).filter(isName).map(canonicalSkill)).values()];

export function normalizeCvSkillState(state) {
  const confirmed = bySkill(skillNames(state.confirmed));
  const manual = bySkill(skillNames(state.manualSkills));
  const drafts = bySkill(skillNames(state.unconfirmedManualSkills));
  const candidates = list(state.candidates)
    .filter((skill) => isName(skill?.name) && typeof skill.source === "string")
    .map((skill) => ({ ...skill, name: canonicalSkill(skill.name) }));
  const evidence = candidates.filter(({ source }) => source !== manualSkillSource);
  const independentKeys = new Set([
    ...evidence.filter(({ source }) => source !== previouslyConfirmedSource).map(({ name }) => skillKey(name)),
    ...skillNames(state.workOnlyConfirmed).map(skillKey),
  ]);
  const manualOnly = new Set();

  // Older reviews saved a draft selection separately from submitted confirmations.
  for (const { name, source } of candidates) {
    if (source !== manualSkillSource) continue;
    const key = skillKey(name);
    const independent = independentKeys.has(key);
    if (!manual.has(key) && (!confirmed.has(key) || independent)) drafts.set(key, name);
    manual.set(key, name);
    if (!independent) manualOnly.add(key);
  }

  for (const key of manualOnly) confirmed.delete(key);
  const cv = typeof state.cv === "string" ? state.cv : "";
  const existingReview = state.cvReview;
  const legacyCvSkills = cv ? evidence.filter(isCvCandidate).map(({ name }) => skillKey(name)) : [];
  let cvReview = null;
  if (typeof existingReview?.file === "string") {
    cvReview = {
      file: existingReview.file,
      skills: skillNames(existingReview.skills).map(skillKey),
      ...(Array.isArray(existingReview.rejected) && {
        rejected: [...new Set(skillNames(existingReview.rejected).map(skillKey))],
      }),
    };
  } else if (legacyCvSkills.length) {
    cvReview = { file: cv, skills: [...new Set(legacyCvSkills)] };
  }

  return {
    ...state,
    cv,
    cvReview,
    candidates: mergeCandidates([], evidence),
    review: skillNames(state.review).filter((name) => !manualOnly.has(skillKey(name))),
    confirmed: [...confirmed.values()],
    manualSkills: [...manual.values()],
    unconfirmedManualSkills: [...drafts.values()].filter((name) => manual.has(skillKey(name))),
  };
}

export function projectCvSkillState(state) {
  if (!state.manualSkills.length) return state;

  const unchecked = new Set(state.unconfirmedManualSkills.map(skillKey));
  const confirmed = bySkill(state.confirmed);
  for (const name of state.manualSkills) {
    const key = skillKey(name);
    if (!unchecked.has(key) && !confirmed.has(key)) confirmed.set(key, name);
  }
  return { ...state, confirmed: [...confirmed.values()] };
}

export function applyCvSkillPatch(previous, changes) {
  const next = typeof changes === "function" ? changes(previous) : changes;
  if (!next.candidates || !next.review || !previous.manualSkills.length) return { ...previous, ...next };

  // Profile and the skip path seed review from the projected list. Manual-only
  // rows must not be written back as independently confirmed entries.
  const manualOnly = new Set(previous.manualSkills.map(skillKey));
  (next.confirmed ?? previous.confirmed).forEach((name) => manualOnly.delete(skillKey(name)));
  return {
    ...previous,
    ...next,
    candidates: next.candidates.filter(
      ({ name, source }) => source !== previouslyConfirmedSource || !manualOnly.has(skillKey(name)),
    ),
    review: next.review.filter((name) => !manualOnly.has(skillKey(name))),
  };
}
