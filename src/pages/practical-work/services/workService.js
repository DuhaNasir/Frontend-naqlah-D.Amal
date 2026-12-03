import {
  manualSkillSource,
  mergeCandidates,
  prepareConcepts,
  sampleSkills,
  skillKey,
} from "../../auth/services/demoExtraction.js";
import { allSkills } from "../../careers/services/careerCatalog.js";

const recognizedSkills = new Set(allSkills);
const practicalWorkSource = "عمل تطبيقي";

export const englishConceptsPattern = /^(?=.*[A-Za-z])[ -~،]+$/;

// Local demo record identity; this is not an authentication or security token.
// It also works on plain HTTP previews where crypto.randomUUID is unavailable.
export function createWorkId() {
  return `work-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createWork({ title, type, concepts, course, description }, id = createWorkId()) {
  const trimmedConcepts = concepts?.trim();
  return {
    id,
    title: title.trim(),
    type,
    ...(typeof course === "string" && { course: course.trim() }),
    ...(typeof description === "string" && { description: description.trim() }),
    ...(trimmedConcepts !== undefined && {
      concepts: trimmedConcepts,
      skills: prepareConcepts(trimmedConcepts).filter((skill) => recognizedSkills.has(skill)),
    }),
  };
}

const workSkillKeys = (works) =>
  new Set(works.flatMap((work) => (work.skills ?? []).map(skillKey)));

const sampleSources = new Map(sampleSkills.map(({ name, source }) => [skillKey(name), source]));

function independentSkillEvidence(state) {
  const recordedReview = state.cvReview?.skills;
  const independent = new Set(Array.isArray(recordedReview)
    ? recordedReview.filter((name) => typeof name === "string").map(skillKey)
    : []);
  for (const { name, source, fromCv } of state.candidates) {
    const key = skillKey(name);
    const legacyCv = state.cv && source && sampleSources.get(key) === source;
    if (fromCv === true || legacyCv || source === manualSkillSource) independent.add(key);
  }
  return independent;
}

export function inferWorkOnlyConfirmed(state) {
  const linkedSkills = workSkillKeys(state.works);
  const workCandidates = new Set(
    state.candidates
      .filter(({ source }) => source === practicalWorkSource)
      .map(({ name }) => skillKey(name)),
  );
  const independent = independentSkillEvidence(state);
  return state.confirmed
    .map(skillKey)
    .filter((key) => linkedSkills.has(key) && workCandidates.has(key) && !independent.has(key));
}

export function reconcileReviewedWorkOnly(state) {
  const confirmed = new Set(state.confirmed.map(skillKey));
  const independent = independentSkillEvidence(state);
  return (state.workOnlyConfirmed ?? []).filter((key) => !confirmed.has(key) || !independent.has(key));
}

function updateWorkSkills(state, works, previousSkills, nextSkills) {
  const remainingKeys = workSkillKeys(works);
  const removedKeys = new Set(previousSkills.map(skillKey).filter((key) => !remainingKeys.has(key)));
  const confirmedByKey = new Map(state.confirmed.map((name) => [skillKey(name), name]));
  const reviewByKey = new Map((state.review ?? state.confirmed).map((name) => [skillKey(name), name]));
  const workOnly = new Set(state.workOnlyConfirmed ?? inferWorkOnlyConfirmed(state));
  for (const key of removedKeys) {
    if (workOnly.delete(key)) {
      confirmedByKey.delete(key);
      reviewByKey.delete(key);
    }
  }
  const previousKeys = new Set(previousSkills.map(skillKey));
  for (const name of nextSkills) {
    const key = skillKey(name);
    if (!confirmedByKey.has(key)) {
      // A retained association may have been explicitly unconfirmed elsewhere.
      if (previousKeys.has(key)) continue;
      workOnly.add(key);
      reviewByKey.set(key, name);
    } else if (reviewByKey.has(key)) {
      reviewByKey.set(key, name);
    }
    confirmedByKey.set(key, name);
  }
  const confirmed = [...confirmedByKey.values()];
  const candidates = state.candidates.filter(
    ({ name, source }) => source !== practicalWorkSource || !removedKeys.has(skillKey(name)),
  );
  const candidateKeys = new Set(candidates.map(({ name }) => skillKey(name)));
  const newCandidates = nextSkills
    .filter((name) => !candidateKeys.has(skillKey(name)))
    .map((name) => ({ name, source: practicalWorkSource }));

  return {
    works,
    candidates: mergeCandidates(candidates, newCandidates),
    confirmed,
    review: [...reviewByKey.values()],
    workOnlyConfirmed: [...workOnly],
  };
}

export function recordWork(state, work, activity, pathName) {
  return {
    ...updateWorkSkills(state, [...state.works, work], [], work.skills),
    ...(activity && {
      completed: {
        ...state.completed,
        [activity]: { workId: work.id, title: work.title, pathName, skills: work.skills },
      },
    }),
  };
}

export function editWork(state, work) {
  const original = state.works.find(({ id }) => id === work.id);
  if (!original) throw new Error("Work record not found");
  const updated = { ...original, ...work };
  const works = state.works.map((item) => item === original ? updated : item);
  const changedConcepts = work.skills !== undefined;
  const completed = Object.fromEntries(
    Object.entries(state.completed).map(([id, entry]) => [
      id,
      entry?.workId === work.id
        ? { ...entry, title: updated.title, ...(changedConcepts && { skills: updated.skills }) }
        : entry,
    ]),
  );
  return {
    ...(changedConcepts ? updateWorkSkills(state, works, original.skills ?? [], updated.skills) : { works }),
    completed,
  };
}

export function deleteWork(state, workId) {
  const original = state.works.find(({ id }) => id === workId);
  if (!original) throw new Error("Work record not found");
  const works = state.works.filter(({ id }) => id !== workId);
  const completed = Object.fromEntries(
    Object.entries(state.completed).filter(([, entry]) => entry?.workId !== workId),
  );
  return {
    ...updateWorkSkills(state, works, original.skills ?? [], []),
    completed,
  };
}
