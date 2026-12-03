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
  const changes = {};
  for (const skill of draft) {
    const { name, selected, initiallySelected } = skill;
    if (selected === initiallySelected || selected === confirmed.has(skillKey(name))) continue;
    const current = { ...state, ...changes };
    Object.assign(changes, selected
      ? restoreReviewedSkill(current, skill)
      : removeReviewedSkill(current, name));
  }
  return changes;
}
