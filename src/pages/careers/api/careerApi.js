import { apiRequest } from "../../../shared/api/apiClient.js";

export function getCareerMatches(token) {
  return apiRequest("/api/career-matches", {
    token,
  });
}

export function getCareerPaths(token) {
  return apiRequest("/api/career-paths", {
    token,
  });
}

export function getCareerDetails(token, pathId) {
  return apiRequest(`/api/career-paths/${pathId}`, {
    token,
  });
}

export function saveCareerSelection(token, pathId) {
  return apiRequest("/api/career-selection", {
    method: "PUT",
    token,
    body: {
      path_id: pathId,
    },
  });
}

export function getCareerSelection(token) {
  return apiRequest("/api/career-selection", {
    token,
  });
}