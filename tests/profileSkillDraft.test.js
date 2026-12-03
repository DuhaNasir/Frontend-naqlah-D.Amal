import assert from "node:assert/strict";
import test from "node:test";
import { manualSkillSource, prepareCvReview } from "../src/pages/auth/services/demoExtraction.js";
import { createProfileSkillDraft, getProfileSkillChanges } from "../src/pages/profile/services/profileSkillDraft.js";
import { normalizeCvSkillState, projectCvSkillState } from "../src/shared/context/cvSkillState.js";

const cvCandidate = { name: "React", source: "Projects", fromCv: true };
const workCandidate = { name: "Git", source: "عمل تطبيقي" };
const fixture = normalizeCvSkillState({
  cv: "resume.pdf",
  candidates: [cvCandidate, workCandidate],
  confirmed: ["Git"],
  review: ["Git"],
  workOnlyConfirmed: ["git"],
  manualSkills: ["Custom Tool"],
  unconfirmedManualSkills: [],
});

test("Profile applies only changed draft selections and keeps Work and manual provenance", () => {
  const draft = createProfileSkillDraft(projectCvSkillState(fixture));
  assert.deepEqual(draft.filter(({ selected }) => selected).map(({ name }) => name), ["Git", "Custom Tool"]);
  assert.equal(draft.find(({ name }) => name === "Git").workOnly, true);
  assert.deepEqual(getProfileSkillChanges(fixture, draft), {});

  const latest = { ...fixture, manualSkills: [...fixture.manualSkills, "Concurrent Tool"] };
  const selected = draft.map((skill) => skill.name === "React" ? { ...skill, selected: true } : skill);
  selected.push({ name: "SQL", source: manualSkillSource, initiallySelected: false, selected: true });
  const saved = { ...latest, ...getProfileSkillChanges(latest, selected) };
  assert.deepEqual(saved.workOnlyConfirmed, ["git"]);
  assert.deepEqual(saved.confirmed, ["Git", "React"]);
  assert.deepEqual(saved.manualSkills, ["Custom Tool", "Concurrent Tool", "SQL"]);
  assert.equal(saved.candidates, fixture.candidates);
});

test("Profile deselection keeps saved source evidence and rejects same-file CV reconfirmation", () => {
  const initial = {
    ...fixture,
    confirmed: ["React", "Git"],
    review: ["React", "Git"],
    cvReview: { file: "resume.pdf", skills: [] },
  };
  const draft = createProfileSkillDraft(projectCvSkillState(initial))
    .map((skill) => ({ ...skill, selected: false }));
  const saved = { ...initial, ...getProfileSkillChanges(initial, draft) };
  assert.deepEqual(saved.confirmed, []);
  assert.deepEqual(saved.review, []);
  assert.deepEqual(saved.manualSkills, []);
  assert.deepEqual(saved.workOnlyConfirmed, []);
  assert.equal(saved.candidates, initial.candidates);
  assert.deepEqual(saved.cvReview.skills, ["react"]);
  assert.deepEqual(prepareCvReview(saved, [cvCandidate]).confirmed, []);
  assert.deepEqual(createProfileSkillDraft(projectCvSkillState(saved))
    .map(({ name, selected }) => ({ name, selected })), [{ name: "React", selected: false }]);
});
