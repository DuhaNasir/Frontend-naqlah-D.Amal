import { skillKey } from "../../auth/services/demoExtraction.js";

export function workReviewChips(concepts, candidates, confirmed, removed) {
  const chips = new Map();
  const confirmedKeys = new Set(confirmed.map(skillKey));

  function chipFor(name) {
    const id = skillKey(name);
    if (!chips.has(id)) {
      chips.set(id, { id, name, entered: false, confirmed: false, pendingIds: [] });
    }
    return chips.get(id);
  }

  for (const concept of concepts) chipFor(concept).entered = true;

  for (const candidate of candidates) {
    if (candidate.status === "rejected") continue;
    const chip = chipFor(candidate.name);
    if (candidate.status === "confirmed" || confirmedKeys.has(chip.id)) chip.confirmed = true;
    if (candidate.status === "pending" && !removed.has(candidate.id)) {
      chip.pendingIds.push(candidate.id);
    }
  }

  return [...chips.values()]
    .filter(({ entered, confirmed, pendingIds }) => entered || confirmed || pendingIds.length)
    .map(({ id, name, confirmed, pendingIds }) => ({
      id,
      name,
      status: confirmed ? "confirmed" : pendingIds.length ? "pending" : undefined,
      removable: pendingIds.length > 0,
      pendingIds,
    }));
}
