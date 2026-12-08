export function getCareerMatches(apiRequest, signal) {
  return apiRequest("/api/career-matches", { signal });
}

export function getCareerPaths(apiRequest, signal) {
  return apiRequest("/api/career-paths", { signal });
}

export function getCareerDetails(apiRequest, pathId, signal) {
  return apiRequest(`/api/career-paths/${pathId}`, { signal });
}

export function saveCareerSelection(apiRequest, pathId) {
  return apiRequest("/api/career-selection", {
    method: "PUT",
    body: {
      path_id: pathId,
    },
  });
}

export function getCareerSelection(apiRequest, signal) {
  return apiRequest("/api/career-selection", { signal });
}