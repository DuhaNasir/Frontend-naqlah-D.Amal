import assert from "node:assert/strict";
import test from "node:test";
import { replaceProfileCv } from "../src/pages/profile/services/replaceProfileCv.js";
import { selectCareer } from "../src/pages/careers/services/careerSelection.js";
import { sampleSkills } from "../src/pages/auth/services/demoExtraction.js";
import { projectCvSkillState } from "../src/shared/context/cvSkillState.js";
import { deleteWork } from "../src/pages/practical-work/services/workService.js";

test("replacing CV saves selected extraction and retains independent skill sources", () => {
  const initial = {
    cv: "previous.pdf",
    cvReview: { file: "previous.pdf", skills: ["css", "python"] },
    confirmed: ["CSS", "Python", "React", "AWS"],
    review: ["CSS", "Python", "React", "AWS"],
    workOnlyConfirmed: ["react"],
    works: [{ id: "work", skills: ["React", "Python"] }],
    candidates: [
      { name: "CSS", source: "Technical Skills", fromCv: true },
      { name: "Python", source: "Technical Skills", fromCv: true },
      { name: "React", source: "عمل تطبيقي" },
      { name: "AWS", source: "مؤكدة سابقًا" },
    ],
    manualSkills: ["Git"],
    unconfirmedManualSkills: [],
    completed: { example: { skills: ["Git"] } },
    path: "web",
  };
  const before = structuredClone(initial);
  const patch = replaceProfileCv(initial, "replacement.pdf", sampleSkills, ["HTML", "SQL", "C++"], ["C++"]);
  assert.deepEqual(initial, before);
  const saved = { ...initial, ...patch };
  assert.equal(saved.cv, "replacement.pdf");
  assert.deepEqual(new Set(projectCvSkillState(saved).confirmed), new Set(["HTML", "SQL", "Python", "React", "AWS", "Git", "C++"]));
  assert.deepEqual(saved.workOnlyConfirmed, ["python", "react"]);
  assert.equal(saved.cvReview.file, "replacement.pdf");
  assert.ok(saved.cvReview.skills.includes("css"));
  assert.equal(saved.completed, initial.completed);
  assert.equal(saved.path, initial.path);
  assert.ok(!deleteWork(saved, "work").confirmed.includes("Python"));
});

test("the shared career patch preserves completed work and questionnaire state", () => {
  const state = { path: "web", pathMode: "interest", works: [{}], completed: { lesson: {} } };
  const result = { ...state, ...selectCareer("database") };
  assert.equal(result.path, "database");
  assert.equal(result.started, true);
  assert.equal(result.pathMode, "interest");
  assert.equal(result.works, state.works);
  assert.equal(result.completed, state.completed);
});
