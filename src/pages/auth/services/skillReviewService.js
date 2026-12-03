import {
  isCvCandidate,
  manualSkillSource,
  mergeCandidates,
  previouslyConfirmedSource,
  skillKey,
} from "./demoExtraction.js";

export function prepareManualReview({ candidates, confirmed }) {
  return {
    candidates: mergeCandidates(
      candidates.filter(({ source }) => source === "عمل تطبيقي"),
      confirmed.map((name) => ({ name, source: previouslyConfirmedSource })),
    ),
    review: [...confirmed],
  };
}

export function hasCvReview(state) {
  // Skipping CV review replaces extracted candidates with previously confirmed skills.
  return Boolean(
    state.cv &&
      (!state.cvReview || state.cvReview.file === state.cv) &&
      state.candidates.some(isCvCandidate),
  );
}

export function getReviewedSkills(state, confirmedKeys) {
  const manualKeys = new Set(state.manualSkills.map(skillKey));
  const reviewingCv = hasCvReview(state);
  const skillsByName = new Map(
    state.candidates
      .filter((skill) => confirmedKeys.has(skillKey(skill.name)) || (reviewingCv && isCvCandidate(skill)))
      .map((skill) => [skillKey(skill.name), skill]),
  );
  for (const name of state.confirmed) {
    const key = skillKey(name);
    if (!skillsByName.has(key)) {
      skillsByName.set(key, {
        name,
        source: manualKeys.has(key) ? manualSkillSource : previouslyConfirmedSource,
      });
    }
  }
  // Draft manual entries from older prototype saves can still be checked explicitly.
  for (const name of state.manualSkills) {
    const key = skillKey(name);
    if (!skillsByName.has(key)) skillsByName.set(key, { name, source: manualSkillSource });
  }
  return [...skillsByName.values()];
}

export function confirmManualSkill(state, name) {
  const key = skillKey(name);
  return {
    manualSkills: state.manualSkills.some((skill) => skillKey(skill) === key)
      ? state.manualSkills
      : [...state.manualSkills, name],
    unconfirmedManualSkills: state.unconfirmedManualSkills.filter(
      (skill) => skillKey(skill) !== key,
    ),
  };
}

export function restoreReviewedSkill(state, { name, source, workOnly }) {
  if (source === manualSkillSource) return confirmManualSkill(state, name);
  const key = skillKey(name);
  if (state.confirmed.some((skill) => skillKey(skill) === key)) return {};
  return {
    confirmed: [...state.confirmed, name],
    review: [...state.review, name],
    ...(Array.isArray(state.workOnlyConfirmed) && {
      workOnlyConfirmed: workOnly
        ? [...new Set([...state.workOnlyConfirmed, key])]
        : state.workOnlyConfirmed,
    }),
  };
}
