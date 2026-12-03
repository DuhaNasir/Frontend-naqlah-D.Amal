import { useState } from "react";
import { App } from "antd";
import { useNavigate } from "react-router-dom";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { questionnaireReady } from "../../careers/services/careerMatching.js";
import {
  canonicalSkill,
  manualSkillSource,
  removeReviewedSkill,
  skillKey,
} from "../services/demoExtraction.js";
import {
  confirmManualSkill,
  getReviewedSkills,
  hasCvReview,
  restoreReviewedSkill,
} from "../services/skillReviewService.js";

export function useSkillReview(resetForm) {
  const { state, patch } = useNaqlah();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const confirmedKeys = new Set(state.confirmed.map(skillKey));
  // Keep rows available for re-selection for the duration of this review.
  const [skills, setSkills] = useState(() => {
    const workOnlyKeys = new Set(state.workOnlyConfirmed);
    return getReviewedSkills(state, confirmedKeys).map((skill) => ({
      ...skill,
      workOnly: workOnlyKeys.has(skillKey(skill.name)),
    }));
  });
  const selected = skills.map(({ name }) => name)
    .filter((name) => confirmedKeys.has(skillKey(name)));

  const submit = () => {
    if (state.onboarding) {
      patch((previous) => {
        if (!questionnaireReady(previous)) return { pathMode: "" };
        return { pathMode: previous.pathMode === "direct" ? "direct" : "interest" };
      });
    }
    navigate(state.onboarding ? "/careers" : "/profile");
    message.success("تم حفظ مهاراتك المؤكدة، مع الاحتفاظ بسجل إنجازك.");
  };

  const addSkill = ({ skill }) => {
    const name = canonicalSkill(skill);
    const key = skillKey(name);
    if (confirmedKeys.has(key)) return message.info("المهارة موجودة بالفعل.");
    const existing = skills.find((item) => skillKey(item.name) === key);
    if (existing) {
      patch((previous) => restoreReviewedSkill(previous, existing));
    } else {
      setSkills((previous) => [...previous, { name, source: manualSkillSource }]);
      patch((previous) => confirmManualSkill(previous, name));
    }
    resetForm();
  };

  const changeSelection = (name, checked) => {
    if (checked) {
      const skill = skills.find((item) => item.name === name);
      if (skill) patch((previous) => restoreReviewedSkill(previous, skill));
    } else {
      patch((previous) => removeReviewedSkill(previous, name));
    }
  };

  return {
    fromCv: hasCvReview(state),
    skills,
    selected,
    backTo: state.onboarding ? "/onboarding/cv" : "/profile",
    submit,
    addSkill,
    changeSelection,
  };
}
