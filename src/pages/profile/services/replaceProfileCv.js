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
  // A new CV upload adds evidence; it does not replace or revoke earlier confirmations.
  const independent = [...state.confirmed];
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
  const workOnlyConfirmed = (state.workOnlyConfirmed ?? []).filter((key) =>
    workKeys.has(key) && !accepted.has(key) && !confirmedManual.has(key),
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
