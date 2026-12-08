import assert from "node:assert/strict";
import test from "node:test";
import { allWorkTypes, filterWorks } from "../src/pages/practical-work/services/workFilters.js";

const works = Object.freeze([
  Object.freeze({ id: "1", title: "React Portfolio", description: "Accessible navigation", type: "University Project" }),
  Object.freeze({ id: "2", title: "تطبيق عملي", description: "وصف المختبر", type: "Lab" }),
  Object.freeze({ id: "3", title: "Network Assignment", type: "Assignment" }),
  Object.freeze({ id: "4", title: "Other work", type: "Other" }),
]);

test("work search trims input and matches Arabic and case-insensitive English in titles and descriptions", () => {
  assert.deepEqual(filterWorks(works, "  rEaCT  ", allWorkTypes), [works[0]]);
  assert.deepEqual(filterWorks(works, " NAVIGATION ", allWorkTypes), [works[0]]);
  assert.deepEqual(filterWorks(works, "تطبيق", allWorkTypes), [works[1]]);
  assert.deepEqual(filterWorks(works, "المختبر", allWorkTypes), [works[1]]);
  assert.deepEqual(filterWorks(works, "   ", allWorkTypes), works);
});

test("work type selection reuses the editor's Arabic values and backend aliases", () => {
  assert.deepEqual(filterWorks(works, "", "مشروع"), [works[0]]);
  assert.deepEqual(filterWorks(works, "", "لاب"), [works[1]]);
  assert.deepEqual(filterWorks(works, "", "واجب"), [works[2]]);
  assert.deepEqual(filterWorks(works, "other", allWorkTypes), [works[3]]);
});

test("work search combines with type and clearing either control preserves the other", () => {
  assert.deepEqual(filterWorks(works, "React", "مشروع"), [works[0]]);
  assert.deepEqual(filterWorks(works, "React", "لاب"), []);
  assert.deepEqual(filterWorks(works, "", "لاب"), [works[1]]);
  assert.deepEqual(filterWorks(works, "React", allWorkTypes), [works[0]]);
  assert.deepEqual(filterWorks(works, "", allWorkTypes), works);
  assert.deepEqual(filterWorks([], "React", "مشروع"), []);
});

test("active work filters derive results from the latest list after create, edit, and delete", () => {
  const added = { id: "5", title: "تطبيق إضافي", type: "لاب" };
  assert.deepEqual(filterWorks([...works, added], "تطبيق", "لاب"), [works[1], added]);

  const edited = { ...works[1], title: "مشروع عملي", type: "مشروع" };
  const updated = works.map((work) => work.id === edited.id ? edited : work);
  assert.deepEqual(filterWorks(updated, "تطبيق", "لاب"), []);
  assert.deepEqual(filterWorks(updated, "عملي", "مشروع"), [edited]);

  const afterDelete = updated.filter((work) => work.id !== edited.id);
  assert.deepEqual(filterWorks(afterDelete, "عملي", "مشروع"), []);
  assert.equal(works[1].title, "تطبيق عملي");
});
