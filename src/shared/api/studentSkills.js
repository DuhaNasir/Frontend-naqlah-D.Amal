import { ApiError } from "./apiClient.js";

const base = "/api/student-skills";
export const responseError = () => new ApiError("response");

function rows(payload, ...keys) {
  const data = payload?.data ?? payload;
  const list = Array.isArray(data) ? data : keys.map((key) => data?.[key]).find(Array.isArray);
  if (payload?.success === false || !list) throw responseError();
  return list;
}

const skillName = (row) => row?.skill_name ?? row?.skill?.name ?? row?.skill?.skill_name ?? row?.name;
const isId = (value) => Number.isSafeInteger(value) || (typeof value === "string" && value.trim());

export function readCandidate(row, source = {}) {
  const name = skillName(row);
  const skillId = row?.skill_id ?? row?.skill?.skill_id ?? row?.skill?.id;
  const sourceId = row?.source_id ?? row?.source?.id ?? source.source_id;
  if (!isId(row?.candidate_id) || typeof name !== "string" || !name.trim() ||
      !["pending", "confirmed", "rejected"].includes(row.status)) throw responseError();
  return {
    id: String(row.candidate_id),
    name: name.trim(),
    ...(isId(skillId) && { skillId: String(skillId) }),
    status: row.status,
    sourceId: isId(sourceId) ? String(sourceId) : null,
    sourceType: row.source_type ?? row.source?.type ?? source.source_type,
  };
}

export async function getCandidates(request, signal) {
  return rows(await request(`${base}/candidates`, { signal }), "candidates").map((row) => readCandidate(row));
}

async function getConfirmed(request, signal) {
  return rows(await request(`${base}/confirmed`, { signal }), "confirmed", "confirmed_skills", "skills")
    .map((row) => {
      const name = skillName(row);
      if (typeof name !== "string" || !name.trim()) throw responseError();
      return name.trim();
    });
}

function skillQuery(scope, key, request, load) {
  return {
    queryKey: [...(scope ?? ["inactive-student"]), "student-skills", key],
    enabled: Boolean(scope && request),
    queryFn: ({ signal }) => load(request, signal),
    retry: (count, error) => count === 0 && (error.code === "network" || error.status >= 500),
  };
}

export const candidatesQuery = (scope, request) => skillQuery(scope, "candidates", request, getCandidates);
export const confirmedSkillsQuery = (scope, request) => skillQuery(scope, "confirmed", request, getConfirmed);

export async function saveCandidateDecisions(request, candidates, choices, signal) {
  for (const candidate of candidates) {
    if (candidate.status !== "pending" || !choices.has(candidate.id)) continue;
    const action = choices.get(candidate.id) ? "confirm" : "reject";
    const result = await request(`${base}/candidates/${encodeURIComponent(candidate.id)}/${action}`, {
      method: "POST", signal,
    });
    if (result?.success === false) throw responseError();
  }
}
