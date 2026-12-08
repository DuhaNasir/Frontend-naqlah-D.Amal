export function getInterestQuestions(apiRequest, signal) {
  return apiRequest("/api/interest-questions", { signal });
}

export function getInterestAnswers(apiRequest, signal) {
  return apiRequest("/api/interest-answers", { signal });
}

export function saveInterestAnswers(apiRequest, answers, final = false) {
  return apiRequest("/api/interest-answers", {
    method: "PUT",
    body: {
      final,
      answers,
    },
  });
}