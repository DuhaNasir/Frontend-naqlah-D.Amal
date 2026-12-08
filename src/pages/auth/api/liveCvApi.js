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

function candidate(row, sourceId) {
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
    sourceType: row.source_type ?? row.source?.type ?? null,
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
  if (!sourceId || payload.success === false || !Array.isArray(payload.data.candidates)) {
    throw failedResponse();
  }
  return { sourceId, candidates: payload.data.candidates.map((row) => candidate(row, sourceId)) };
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

export function pendingCandidates(candidates, sourceId, candidateIds = []) {
  return candidates.filter((row) =>
    row.status === "pending" && row.state === "extracted" &&
    (!sourceId || row.sourceId === sourceId || candidateIds.includes(row.id)));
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
    onSaved(candidate.id);
  }
}
