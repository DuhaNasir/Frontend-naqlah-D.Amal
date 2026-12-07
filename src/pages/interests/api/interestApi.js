import { apiRequest } from "../../../shared/api/apiClient.js";

export function getInterestQuestions(token) {
  return apiRequest("/api/interest-questions", {
    token,
  });
}

export function getInterestAnswers(token) {
  return apiRequest("/api/interest-answers", {
    token,
  });
}

export function saveInterestAnswers(token, answers, final = false) {
  return apiRequest("/api/interest-answers", {
    method: "PUT",
    token,
    body: {
      final,
      answers,
    },
  });
}