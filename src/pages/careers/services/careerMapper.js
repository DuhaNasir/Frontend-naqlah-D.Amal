import { careerPaths } from "./careerCatalog.js";

const PATH_IDS = {
  1: "web",
  2: "mobile",
  3: "security",
  4: "ai-ml",
  5: "network",
  6: "data-analysis",
};

export function getFrontendPathId(pathId) {
  return PATH_IDS[pathId] ?? null;
}

export function getBackendPathId(frontendId) {
  if (frontendId === "software-engineering") {
    return 1;
  }

  const entry = Object.entries(PATH_IDS).find(
    ([, id]) => id === frontendId
  );

  if (entry) return Number(entry[0]);

  if (
    typeof frontendId === "string" &&
    /^live-[1-9]\d*$/.test(frontendId)
  ) {
    const pathId = Number(frontendId.slice(5));

    return Number.isSafeInteger(pathId)
      ? pathId
      : null;
  }

  return null;
}

export function mapCareer(career) {
  const frontendId = getFrontendPathId(career.path_id);

  const local = careerPaths.find(
    (path) => path.id === frontendId
  );

  return {
    id: frontendId ?? `live-${career.path_id}`,
    pathId: career.path_id,
    name: local?.name ?? career.name,
    en: career.name,
    icon: local?.icon ?? "code",
    desc: local?.desc ?? "",
    skills: local?.skills ?? [],
    skillMatch: career.skill_match ?? null,
    interestMatch: career.interest_match ?? null,
    validInterestAnswers: career.valid_interest_answers ?? 0,
    profileVersion: career.profile_version,
    gap: career.gap,
  };
}

export function mapCareerMatches(data) {
  return {
    careers: data.careers.map(mapCareer),
    mode:
      data.ranking_basis === "skill_match"
        ? "skills"
        : data.ranking_basis === "interest_match"
          ? "interest"
          : "",
    confirmedSkillCount: data.confirmed_skill_count,
    selectedPathId: data.selected_path_id,
  };
}


export function mapCareerGap(gap) {
  if (!gap) return null;

  const skillNames = (skills) =>
    (skills ?? []).map((skill) => skill.skill_name);

  if (gap.state === "conventional") {
    return {
      state: "conventional",
      required: skillNames(gap.required),
      matched: skillNames(gap.matched),
      missing: skillNames(gap.missing),
    };
  }

  if (gap.state === "foundational") {
    return {
      state: "foundational",
      foundationalSkills: skillNames(
        gap.foundational_skills
      ),
    };
  }

  return null;
}
