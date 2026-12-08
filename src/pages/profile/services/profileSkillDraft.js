import { removeReviewedSkill, skillKey } from "../../auth/services/demoExtraction.js";
import { getReviewedSkills, restoreReviewedSkill } from "../../auth/services/skillReviewService.js";
import { projectCvSkillState } from "../../../shared/context/cvSkillState.js";

export function createProfileSkillDraft(state) {
  const confirmed = new Set(state.confirmed.map(skillKey));
  const workOnly = new Set(state.workOnlyConfirmed);
  return getReviewedSkills(state, confirmed).map((skill) => {
    const key = skillKey(skill.name);
    const selected = confirmed.has(key);
    return { ...skill, workOnly: workOnly.has(key), initiallySelected: selected, selected };
  });
}

export function getProfileSkillChanges(state, draft) {
  const confirmed = new Set(projectCvSkillState(state).confirmed.map(skillKey));
  const workOnly = new Set((state.workOnlyConfirmed ?? []).map(skillKey));
  const changes = {};
  for (const skill of draft) {
    const { name, selected, initiallySelected } = skill;
    if (selected === initiallySelected || selected === confirmed.has(skillKey(name))) continue;
    if (!selected && workOnly.has(skillKey(name))) continue;
    const current = { ...state, ...changes };
    Object.assign(changes, selected
      ? restoreReviewedSkill(current, skill)
      : removeReviewedSkill(current, name));
  }
  return changes;
}

export function getMockWorkBackedRemovals(state, draft) {
  const workOnly = new Set((state.workOnlyConfirmed ?? []).map(skillKey));
  return draft.filter(({ name, initiallySelected, selected }) =>
    initiallySelected && !selected && workOnly.has(skillKey(name)));
}

export function getLiveWorkBackedRemovals(removed, candidates) {
  const workSkillIds = new Set(candidates
    .filter(({ status, sourceType, skillId }) => {
      const source = String(sourceType ?? "").trim().toLowerCase().replaceAll("-", "_");
      return status === "confirmed" && source === "practical_work" && skillId != null;
    })
    .map(({ skillId }) => String(skillId)));
  return removed.filter(({ id }) => workSkillIds.has(String(id)));
}

export function getLiveProfileSkillChanges(draft) {
  return {
    removed: draft.filter(({ initiallySelected, selected }) => initiallySelected && !selected),
    added: draft.filter(({ initiallySelected, selected }) => !initiallySelected && selected),
  };
}

export function reconcileLiveProfileSkillDraft(draft, serverSkills) {
  const serverByName = new Map(serverSkills.map((skill) => [skillKey(skill.name), skill]));
  const reconciled = [];
  const represented = new Set();

  for (const skill of draft) {
    const key = skillKey(skill.name);
    const serverSkill = serverByName.get(key);
    represented.add(key);

    if (serverSkill) {
      reconciled.push({
        ...skill,
        id: serverSkill.id,
        name: serverSkill.name,
        initiallySelected: true,
        selected: skill.selected,
      });
    } else if (skill.selected) {
      reconciled.push({ ...skill, id: undefined, initiallySelected: false, selected: true });
    }
  }

  for (const [key, skill] of serverByName) {
    if (represented.has(key)) continue;
    reconciled.push({ ...skill, initiallySelected: true, selected: true });
  }

  return reconciled;
}
