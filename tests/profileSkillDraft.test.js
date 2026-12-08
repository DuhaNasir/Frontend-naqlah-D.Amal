import assert from "node:assert/strict";
import test from "node:test";
import { manualSkillSource, prepareCvReview } from "../src/pages/auth/services/demoExtraction.js";
import {
  createProfileSkillDraft,
  getLiveProfileSkillChanges,
  getLiveWorkBackedRemovals,
  getMockWorkBackedRemovals,
  getProfileSkillChanges,
  reconcileLiveProfileSkillDraft,
} from "../src/pages/profile/services/profileSkillDraft.js";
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
  assert.deepEqual(saved.confirmed, ["Git"]);
  assert.deepEqual(saved.review, ["Git"]);
  assert.deepEqual(saved.manualSkills, []);
  assert.deepEqual(saved.workOnlyConfirmed, ["git"]);
  assert.deepEqual(getMockWorkBackedRemovals(initial, draft).map(({ name }) => name), ["Git"]);
  assert.equal(saved.candidates, initial.candidates);
  assert.deepEqual(saved.cvReview.skills, ["react"]);
  assert.deepEqual(prepareCvReview(saved, [cvCandidate]).confirmed, ["Git"]);
  assert.deepEqual(createProfileSkillDraft(projectCvSkillState(saved))
    .map(({ name, selected }) => ({ name, selected })), [
      { name: "React", selected: false },
      { name: "Git", selected: true },
    ]);
});

test("LIVE Profile removals preserve confirmed skills associated with Practical Work by global skill ID", () => {
  const removed = [
    { id: "5", name: "Python" },
    { id: "6", name: "React" },
    { id: "7", name: "SQL" },
  ];
  const protectedSkills = getLiveWorkBackedRemovals(removed, [
    { skillId: "5", status: "confirmed", sourceType: "practical_work" },
    { skillId: "6", status: "pending", sourceType: "practical_work" },
    { skillId: "7", status: "confirmed", sourceType: "cv" },
    { skillId: "99", status: "confirmed", sourceType: "practical_work" },
  ]);
  assert.deepEqual(protectedSkills, [removed[0]]);
});

test("LIVE partial-save reconciliation retries only changes still missing from server skills", () => {
  const draft = [
    { id: "5", name: "HTML", initiallySelected: true, selected: false },
    { id: "7", name: "Python", initiallySelected: true, selected: false },
    { name: "Docker", initiallySelected: false, selected: true },
    { name: "TypeScript", initiallySelected: false, selected: true },
  ];

  const reconciled = reconcileLiveProfileSkillDraft(draft, [
    { id: "7", name: "python" },
    { id: "9", name: "TypeScript" },
  ]);

  assert.deepEqual(getLiveProfileSkillChanges(reconciled), {
    removed: [reconciled.find(({ name }) => name === "python")],
    added: [reconciled.find(({ name }) => name === "Docker")],
  });
  assert.equal(reconciled.some(({ name }) => name === "HTML"), false);
  assert.deepEqual(reconciled.find(({ name }) => name === "TypeScript"), {
    name: "TypeScript", id: "9", initiallySelected: true, selected: true,
  });
});

test("LIVE reconciliation refreshes IDs and preserves server skills absent from the draft", () => {
  const draft = [
    { id: "old-5", name: "Docker", initiallySelected: true, selected: false },
  ];
  const reconciled = reconcileLiveProfileSkillDraft(draft, [
    { id: "5", name: "docker" },
    { id: "6", name: "React" },
  ]);

  assert.deepEqual(reconciled, [
    { id: "5", name: "docker", initiallySelected: true, selected: false },
    { id: "6", name: "React", initiallySelected: true, selected: true },
  ]);
  assert.deepEqual(getLiveProfileSkillChanges(reconciled).removed.map(({ id }) => id), ["5"]);
});
