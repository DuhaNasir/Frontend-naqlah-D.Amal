import {
  isCvCandidate,
  mergeCandidates,
  prepareCvReview,
  skillKey,
} from "../../auth/services/demoExtraction.js";
import { confirmManualSkill } from "../../auth/services/skillReviewService.js";

export function replaceProfileCv(state, cv, extracted, selected, manualSkills) {
  const workKeys = new Set(state.works.flatMap(({ skills }) => skills.map(skillKey)));
  const previousCandidates = new Map(state.candidates.map((skill) => [skillKey(skill.name), skill]));
  const oldReview = new Set(state.cvReview?.skills ?? []);
  const independent = state.confirmed.filter((name) => {
    const key = skillKey(name);
    const candidate = previousCandidates.get(key);
    return workKeys.has(key) || !(candidate ? isCvCandidate(candidate) : oldReview.has(key));
  });
  const accepted = new Set(selected.map(skillKey));
  const manualDraft = manualSkills.filter((name) => accepted.has(skillKey(name)));
  const manual = manualDraft.reduce(
    (current, name) => ({ ...current, ...confirmManualSkill(current, name) }),
    state,
  );
  const uncheckedManual = new Set(manual.unconfirmedManualSkills.map(skillKey));
  const confirmedManual = new Set(manual.manualSkills.map(skillKey).filter((key) => !uncheckedManual.has(key)));
  const independentKeys = new Set(independent.map(skillKey));
  const prepared = prepareCvReview({ ...state, cv, cvReview: null, confirmed: independent }, extracted);
  const confirmed = prepared.confirmed.filter((name) =>
    independentKeys.has(skillKey(name)) || accepted.has(skillKey(name)),
  );
  const candidates = mergeCandidates(
    state.candidates.filter((skill) => !isCvCandidate(skill)),
    prepared.candidates.filter((skill) =>
      accepted.has(skillKey(skill.name)) || !previousCandidates.has(skillKey(skill.name))
        || isCvCandidate(previousCandidates.get(skillKey(skill.name))),
    ),
  );
  const workOnlyConfirmed = confirmed.map(skillKey).filter((key) =>
    workKeys.has(key) && !accepted.has(key) && !confirmedManual.has(key)
      && (state.workOnlyConfirmed.includes(key)
        || (previousCandidates.has(key) ? isCvCandidate(previousCandidates.get(key)) : oldReview.has(key))),
  );

  return {
    cv,
    cvReview: prepared.cvReview,
    candidates,
    confirmed,
    review: [...confirmed],
    workOnlyConfirmed,
    manualSkills: manual.manualSkills,
    unconfirmedManualSkills: manual.unconfirmedManualSkills,
  };
}
