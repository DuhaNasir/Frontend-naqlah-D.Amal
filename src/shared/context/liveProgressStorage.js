import { createPrototypeProgress } from "./prototypeProgressStorage.js";

const keyPrefix = "naqlah-live-progress-v1:";
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const strings = (value) => Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
const records = (value) => Array.isArray(value) ? value.filter(isRecord) : [];
const fileName = (value) => typeof value === "string" && !value.startsWith("data:") ? value : "";
const fields = (record, keys) => Object.fromEntries(
  keys.filter((key) => typeof record[key] === "string").map((key) => [key, record[key]]),
);

function snapshot(state) {
  const progress = {
    ...fields(state, ["path", "pathMode"]),
    cv: fileName(state.cv),
    cvReview: isRecord(state.cvReview) ? {
      file: fileName(state.cvReview.file),
      skills: strings(state.cvReview.skills),
    } : null,
    candidates: records(state.candidates).map((skill) => ({
      ...fields(skill, ["name", "source"]),
      ...(skill.fromCv === true && { fromCv: true }),
    })),
    completed: Object.fromEntries(
      Object.entries(isRecord(state.completed) ? state.completed : {})
        .filter(([, entry]) => isRecord(entry))
        .map(([id, entry]) => [id, {
          ...fields(entry, ["title", "pathName", "workId"]),
          skills: strings(entry.skills),
        }]),
    ),
    works: records(state.works).map((work) => ({
      ...fields(work, ["id", "title", "type", "concepts"]),
      skills: strings(work.skills),
    })),
    interests: Object.fromEntries(
      Object.entries(isRecord(state.interests) ? state.interests : {})
        .filter(([, answer]) => Number.isInteger(answer) && answer >= 0 && answer <= 5),
    ),
  };

  for (const key of ["confirmed", "review", "manualSkills", "unconfirmedManualSkills", "workOnlyConfirmed", "covered"]) {
    progress[key] = strings(state[key]);
  }
  for (const key of ["interestSubmitted", "started", "onboarding"]) {
    if (typeof state[key] === "boolean") progress[key] = state[key];
  }
  if (Number.isInteger(state.interestVersion)) progress.interestVersion = state.interestVersion;
  return progress;
}

export function createLiveProgress(user, initialState, normalizeState, storage = () => localStorage) {
  // Only a user returned by GET /api/user may select a LIVE snapshot.
  if (!user) return createPrototypeProgress(initialState(), () => {});
  const key = `${keyPrefix}${user.id}`;
  const identity = { name: user.name, email: user.email, major: user.major ?? "" };
  const fresh = () => ({ ...initialState(), ...identity });
  let initial = fresh();
  try {
    const saved = JSON.parse(storage().getItem(key));
    if (isRecord(saved)) initial = { ...normalizeState(snapshot(saved)), ...identity };
  } catch {
    // A blocked or malformed snapshot must not prevent verified sign-in.
  }

  const progress = createPrototypeProgress(initial, (state) => {
    storage().setItem(key, JSON.stringify(snapshot(state)));
  });
  progress.reset = () => progress.replace(fresh(), { persist: true });
  return progress;
}
