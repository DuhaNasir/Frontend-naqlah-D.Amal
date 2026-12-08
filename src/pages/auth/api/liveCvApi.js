import { ApiError } from "../../../shared/api/apiClient.js";

const base = "/api/student-skills";
const id = (value) => (
  (typeof value === "string" && value.trim()) || Number.isSafeInteger(value)
    ? String(value)
    : null
);
const skillName = (row) => row?.skill_name ?? row?.skill?.skill_name ?? row?.skill?.name ?? row?.name;
const failedResponse = () => new ApiError("response");

function rows(payload, ...keys) {
  if (payload?.success === false) throw failedResponse();
  const data = payload?.data ?? payload;
  const list = Array.isArray(data) ? data : keys.map((key) => data?.[key]).find(Array.isArray);
  if (!list) throw failedResponse();
  return list;
}

function candidate(row, sourceId, sourceType) {
  const candidateId = id(row?.candidate_id);
  const skillId = id(row?.skill_id ?? row?.skill?.skill_id ?? row?.skill?.id);
  const name = skillName(row);
  if (!candidateId || !skillId || typeof name !== "string" || !name.trim() ||
      !["pending", "confirmed", "rejected"].includes(row.status)) {
    throw failedResponse();
  }
  return {
    id: candidateId,
    skillId,
    name: name.trim(),
    sourceId: id(row.source_id) ?? sourceId ?? null,
    sourceType: row.source_type ?? row.source?.type ?? sourceType ?? null,
    source: typeof row.source_name === "string" ? row.source_name : "",
    status: row.status,
    state: row.state,
  };
}

export async function extractCv(request, file, signal) {
  const body = new FormData();
  body.append("file", file);
  const payload = await request("/api/skill-extraction/cv", { method: "POST", body, signal });
  const sourceId = id(payload?.data?.source_id);
  const sourceType = payload?.data?.source_type;
  if (!sourceId || sourceType !== "cv" || payload.success === false || !Array.isArray(payload.data.candidates)) {
    throw failedResponse();
  }
  const candidates = payload.data.candidates.map((row) => candidate(row, sourceId, sourceType));
  if (candidates.some((row) => row.sourceId !== sourceId || row.sourceType !== sourceType)) {
    throw failedResponse();
  }
  return { sourceId, candidates };
}

export async function getCandidates(request, signal) {
  const payload = await request(`${base}/candidates`, { signal });
  return rows(payload, "candidates").map((row) => candidate(row));
}

async function getConfirmed(request, signal) {
  const payload = await request(`${base}/confirmed`, { signal });
  return rows(payload, "confirmed", "confirmed_skills", "skills").map((row) => {
    const skillId = id(row?.skill_id ?? row?.skill?.skill_id ?? row?.skill?.id);
    const name = skillName(row);
    if (!skillId || typeof name !== "string" || !name.trim()) throw failedResponse();
    return { id: skillId, name: name.trim() };
  });
}

function skillQuery(scope, key, load, request) {
  return {
    queryKey: [...(scope ?? ["inactive-student"]), "cv-skills", key],
    enabled: Boolean(scope && request),
    queryFn: ({ signal }) => load(request, signal),
    retry: (count, error) => count === 0 && (error.code === "network" || error.status >= 500),
  };
}

export const candidatesQuery = (scope, request) => skillQuery(scope, "candidates", getCandidates, request);
export const confirmedSkillsQuery = (scope, request) => skillQuery(scope, "confirmed", getConfirmed, request);

export function candidatesInCvScope(candidates, sourceId, candidateIds) {
  const sourceScoped = sourceId != null || candidateIds != null;
  return candidates.filter((row) =>
    (!sourceScoped || (
      row.sourceType === "cv" &&
      (sourceId == null || row.sourceId === String(sourceId)) &&
      (candidateIds == null || candidateIds.includes(row.id))
    )));
}

export function pendingCandidates(candidates, sourceId, candidateIds) {
  return candidatesInCvScope(candidates, sourceId, candidateIds)
    .filter((row) => row.status === "pending" && row.state === "extracted");
}

export function pendingCvReviews(candidates) {
  const groups = new Map();
  for (const row of candidates) {
    if (row.sourceType !== "cv" || row.status !== "pending" || row.state !== "extracted") continue;
    const sourceId = row.sourceId ?? null;
    const key = sourceId ?? "legacy-cv";
    const group = groups.get(key) ?? { sourceId, candidateIds: [] };
    group.candidateIds.push(row.id);
    groups.set(key, group);
  }
  return [...groups.values()];
}

export function buildCvCandidateDecisions(current, { sourceId, candidateIds } = {}, confirmedSkills = [], selections = new Map()) {
  const scoped = sourceId != null || candidateIds != null;
  const confirmedIds = new Set(confirmedSkills.map(({ id }) => String(id)));
  const decisions = new Map();
  for (const row of pendingCandidates(current, sourceId, candidateIds)) {
    if (scoped && confirmedIds.has(row.skillId)) decisions.set(row.id, true);
    else if (selections.has(row.id)) decisions.set(row.id, selections.get(row.id));
  }
  return decisions;
}

export async function submitCandidateDecisions(request, current, selections, signal, onSaved) {
  for (const candidate of pendingCandidates(current)) {
    if (!selections.has(candidate.id)) continue;
    const action = selections.get(candidate.id) ? "confirm" : "reject";
    const result = await request(`${base}/candidates/${encodeURIComponent(candidate.id)}/${action}`, {
      method: "POST",
      signal,
    });
    if (result?.success === false) throw failedResponse();
    onSaved?.(candidate.id);
  }
}
