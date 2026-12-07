export function mapQuestions(questions) {
  return questions
    .filter((question) => question.is_active)
    .sort((a, b) => a.display_order - b.display_order)
    .map((question) => ({
      id: question.question_id,
      pathId: question.path_id,
      text: question.question_text,
      example: question.example_text,
    }));
}

export function mapSavedAnswers(answers) {
  const interests = {};

  for (const answer of answers) {
    if (answer.type === "do_not_understand") {
      interests[answer.question_id] = 0;
    } else if (
      answer.type === "rating" &&
      Number.isInteger(answer.rating) &&
      answer.rating >= 1 &&
      answer.rating <= 5
    ) {
      interests[answer.question_id] = answer.rating;
    }
  }

  return interests;
}

export function mapAnswersForApi(interests) {
  return Object.entries(interests)
    .filter(([, value]) =>
      Number.isInteger(value) && value >= 0 && value <= 5
    )
    .map(([id, value]) =>
      value === 0
        ? {
            question_id: Number(id),
            type: "do_not_understand",
          }
        : {
            question_id: Number(id),
            type: "rating",
            rating: value,
          }
    );
}