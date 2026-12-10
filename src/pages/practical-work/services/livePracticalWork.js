import { responseError, readCandidate } from "../../../shared/api/studentSkills.js";
import { conceptDraftError, conceptEntryError, workEditorFields } from "./workEditorValues.js";
import { ApiError } from "../../../shared/api/apiClient.js";
import { skillKey } from "../../auth/services/demoExtraction.js";

const base = "/api/practical-works";
export const isWorkId = (value) => /^[1-9]\d*$/.test(String(value)) && Number.isSafeInteger(Number(value));
export const isWorkSource = (type) => type === "practical_work" || type === "practical-work";

function readWork(row) {
  if (!isWorkId(row?.work_id) || typeof row.title !== "string" || typeof row.work_type !== "string") {
    throw responseError();
  }
  return {
    id: String(row.work_id),
    title: row.title,
    type: row.work_type,
    description: typeof row.description === "string" ? row.description : "",
    concepts: Array.isArray(row.concepts) ? row.concepts : [],
  };
}

function project(payload, workId) {
  if (payload?.success === false) throw responseError();
  const work = readWork(payload?.project ?? payload?.data?.project);
  if (workId && work.id !== String(workId)) throw responseError();
  return work;
}

export function workPayload({ title, type, description, concepts = [], conceptDraft }) {
  const body = {
    title: title?.trim(),
    work_type: type?.trim(),
    description: description?.trim() ? description : null,
    concepts,
  };
  const fields = [];
  if (!body.title || body.title.length > 255) fields.push("title");
  if (!body.work_type || body.work_type.length > 255) fields.push("work_type");
  const invalidConcepts = conceptDraftError({ items: concepts, draft: conceptDraft }) ||
    concepts.length > 100 ||
    concepts.some((name, index) => typeof name !== "string" || conceptEntryError(name, concepts.slice(0, index), true));
  if (invalidConcepts) fields.push("concepts");
  if (fields.length) throw new ApiError("validation", null, fields);
  return body;
}

export async function createLiveWork(request, body, signal) {
  return project(await request(base, { method: "POST", body, signal }));
}

export async function updateLiveWork(request, id, changes, signal) {
  return project(await request(`${base}/${encodeURIComponent(id)}`, {
    method: "PATCH", body: changes, signal,
  }), id);
}

export async function deleteLiveWork(request, id, signal) {
  const result = await request(`${base}/${encodeURIComponent(id)}`, { method: "DELETE", signal });
  if (result?.success === false) throw responseError();
}

export function workChanges(work, body) {
  const previous = workEditorFields(work);
  const concepts = previous.concepts.items;
  return {
    ...(body.title !== previous.title.trim() && { title: body.title }),
    ...(body.work_type !== previous.type && { work_type: body.work_type }),
    ...(body.description !== (previous.description.trim() ? previous.description : null) && { description: body.description }),
    ...((body.concepts.length !== concepts.length || body.concepts.some((name, index) => name !== concepts[index])) &&
      { concepts: body.concepts }),
  };
}

export async function saveLiveWork(request, values, editing, signal, studentId, storage) {
  const body = workPayload(values);
  if (!editing) {
    return { work: await createWorkOnce(request, body, signal, studentId, storage), needsExtraction: true };
  }
  const changes = workChanges(editing, body);
  if (!Object.keys(changes).length) return null;
  return {
    work: await updateLiveWork(request, editing.id, changes, signal),
    needsExtraction: Object.keys(changes).some((field) => field !== "title"),
  };
}

export async function extractWork(request, id, signal) {
  if (!isWorkId(id)) throw responseError();
  const payload = await request("/api/skill-extraction/practical-work", {
    method: "POST", body: { source_id: Number(id) }, signal,
  });
  const data = payload?.data;
  if (payload?.success === false || String(data?.source_id) !== String(id) ||
      !isWorkSource(data.source_type) || !Array.isArray(data.candidates)) throw responseError();
  return data.candidates.map((row) => readCandidate(row, data));
}

export const workCandidates = (rows, id) => rows.filter(
  (candidate) => isWorkSource(candidate.sourceType) && candidate.sourceId === String(id),
);

export const roadmapSkillCandidates = (rows, workId, skillName) => {
  const target = skillKey(skillName ?? "");
  if (!target) return [];
  return workCandidates(rows, workId).filter(({ name }) => skillKey(name) === target);
};

export function candidateChoices(candidates, removed) {
  return new Map(candidates.filter(({ status }) => status === "pending")
    .map(({ id }) => [id, !removed.has(id)]));
}

export function worksQuery(scope, request, id) {
  return {
    queryKey: [...(scope ?? ["inactive-student"]), "practical-works", id ?? "list"],
    enabled: Boolean(scope && request && (id == null || isWorkId(id))),
    queryFn: async ({ signal }) => {
      if (id != null) return project(await request(`${base}/${encodeURIComponent(id)}`, { signal }), id);
      const payload = await request(base, { signal });
      const rows = payload?.projects ?? payload?.data?.projects;
      if (payload?.success === false || !Array.isArray(rows)) throw responseError();
      return rows.map(readWork);
    },
  };
}

// A confirmed validation/refusal can be corrected. Network and response errors may have committed.
export const definitelyRefused = (error) => [400, 401, 403, 422, 429].includes(error.status);
export const createCheckpointKey = (studentId) => `naqlah-live-work-create-v1:${studentId}`;

export async function createWorkOnce(request, body, signal, studentId, storage = localStorage) {
  const key = createCheckpointKey(studentId);
  const claim = () => {
    signal?.throwIfAborted();
    if (storage.getItem(key)) {
      throw Object.assign(new Error("A previous creation is unverified."), { code: "createUncertain" });
    }
    storage.setItem(key, "pending");
  };
  if (globalThis.window?.navigator?.locks) {
    await navigator.locks.request(key, { signal }, claim);
  } else {
    claim();
  }
  let created;
  try {
    created = await createLiveWork(request, body, signal);
  } catch (error) {
    if (definitelyRefused(error)) storage.removeItem(key);
    throw error;
  }
  try {
    storage.removeItem(key);
  } catch {
    // Retain the returned work ID even if the browser leaves the create guard in place.
  }
  return created;
}


const recoveryKey = (studentId) => `naqlah-live-work-review-v1:${studentId}`;

export function readWorkReviews(studentId, storage = () => localStorage) {
  if (!studentId) return [];
  try {
    const saved = JSON.parse(storage().getItem(recoveryKey(studentId)));
    const checkpoints = Array.isArray(saved) ? saved : [saved];
    return checkpoints.filter((checkpoint) => isWorkId(checkpoint?.id))
      .map(({ id, needsExtraction }) => ({ id: String(id), needsExtraction: needsExtraction === true }));
  } catch {
    return [];
  }
}

export function writeWorkReviews(studentId, reviews, storage = () => localStorage) {
  if (!studentId) return;
  try {
    if (reviews.length) storage().setItem(recoveryKey(studentId), JSON.stringify(reviews));
    else storage().removeItem(recoveryKey(studentId));
  } catch {
    // The current URL and in-memory reviews remain usable without browser storage.
  }
}
