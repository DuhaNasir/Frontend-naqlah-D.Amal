import assert from "node:assert/strict";
import test from "node:test";
import { allWorkTypes, filterWorks } from "../src/pages/practical-work/services/workFilters.js";
import { paginateWorks, worksPerPage } from "../src/pages/practical-work/services/workPagination.js";

const works = Object.freeze(Array.from({ length: 13 }, (_, index) => ({
  id: index + 1,
  title: `عمل ${index + 1}`,
  type: index % 2 ? "Lab" : "Project",
})));
const ids = ({ items }) => items.map(({ id }) => id);

test("registered works keep their original order and split into six-item pages", () => {
  assert.equal(worksPerPage, 6);
  assert.deepEqual(ids(paginateWorks(works, 1)), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(ids(paginateWorks(works, 2)), [7, 8, 9, 10, 11, 12]);
  assert.deepEqual(ids(paginateWorks(works, 3)), [13]);
  assert.deepEqual(ids(paginateWorks(works.slice(0, 7), 2)), [7]);
});

test("pagination bounds empty lists, exact pages, and invalid page numbers", () => {
  assert.deepEqual(paginateWorks([], 5), { page: 1, items: [] });
  assert.equal(paginateWorks(works.slice(0, 6), 2).page, 1);
  for (const invalid of [-1, 0, 1.5, NaN, Infinity]) {
    assert.equal(paginateWorks(works, invalid).page, 1);
  }
  assert.equal(paginateWorks(works, 99).page, 3);
});

test("search and type filter cover records outside the first page", () => {
  const matches = filterWorks(works, "عمل 13", allWorkTypes);
  assert.deepEqual(ids(paginateWorks(matches, 1)), [13]);
  const projects = filterWorks(works, "", "مشروع");
  assert.deepEqual(ids(paginateWorks(projects, 1)), [1, 3, 5, 7, 9, 11]);
  assert.deepEqual(ids(paginateWorks(projects, 2)), [13]);
});

test("pages reflect newly added works and clamp after deleting or editing the last match", () => {
  const first = works.slice(0, 6);
  const added = [...first, works[6]];
  assert.deepEqual(ids(paginateWorks(added, 2)), [7]);
  assert.equal(paginateWorks(first, 2).page, 1);

  const edited = works.map((work) => work.id === 13 ? { ...work, type: "Lab" } : work);
  const projects = filterWorks(edited, "", "مشروع");
  assert.equal(paginateWorks(projects, 2).page, 1);
  assert.deepEqual(ids(paginateWorks(projects, 2)), [1, 3, 5, 7, 9, 11]);
});
