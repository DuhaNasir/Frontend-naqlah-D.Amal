import { ApiError } from "../../../shared/api/apiClient.js";

const pathsUrl = "/api/career-paths";
const selectionUrl = "/api/career-selection";

function readId(value, nullable = false) {
  if (nullable && value == null) return null;
  if (Number.isSafeInteger(value) && value > 0) return value;
  throw new ApiError("response");
}

export async function getAvailableCareers(request, signal) {
  const payload = await request(pathsUrl, { signal });
  if (!Array.isArray(payload?.careers)) throw new ApiError("response");
  return payload.careers.map((career) => {
    const id = readId(career?.path_id);
    if (typeof career?.name !== "string" || !career.name.trim()) throw new ApiError("response");
    return { ...career, id, name: career.name };
  });
}

export async function getCareerSelection(request, signal) {
  const payload = await request(selectionUrl, { signal });
  return readId(payload?.selected_path_id, true);
}

export async function saveCareerSelection(request, pathId, signal) {
  const id = readId(pathId);
  const payload = await request(selectionUrl, { method: "PUT", body: { path_id: id }, signal });
  return readId(payload?.selected_path_id);
}

export function careerOptionsQuery(scope, request) {
  return {
    queryKey: [...(scope ?? ["inactive-student"]), "career-options"],
    enabled: Boolean(scope && request),
    queryFn: ({ signal }) => getAvailableCareers(request, signal),
    retry: (count, error) => count === 0 && (error.code === "network" || error.status >= 500),
  };
}

export function careerSelectionQuery(scope, request) {
  return {
    queryKey: [...(scope ?? ["inactive-student"]), "career-selection"],
    enabled: Boolean(scope && request),
    queryFn: ({ signal }) => getCareerSelection(request, signal),
    retry: (count, error) => count === 0 && (error.code === "network" || error.status >= 500),
  };
}
