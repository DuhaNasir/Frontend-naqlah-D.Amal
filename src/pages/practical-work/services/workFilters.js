import { workTypeOption } from "./workEditorValues.js";

export const allWorkTypes = "all";

export function filterWorks(works, search, type) {
  const query = search.trim().toLowerCase();

  return works.filter((work) =>
    (type === allWorkTypes || workTypeOption(work.type) === type) &&
    (!query || work.title?.toLowerCase().includes(query) || work.description?.toLowerCase().includes(query)),
  );
}
