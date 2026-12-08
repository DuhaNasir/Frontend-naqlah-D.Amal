import snapshot from "./mockSkillDictionary.json" with { type: "json" };
import { allSkills } from "../../careers/services/careerCatalog.js";

export const sampleSkills = [
  { name: "HTML", source: "Technical Skills" },
  { name: "CSS", source: "Technical Skills" },
  { name: "JavaScript", source: "Projects" },
  { name: "React", source: "Projects" },
  { name: "Python", source: "Technical Skills" },
  { name: "SQL", source: "Experience" },
];

export const previouslyConfirmedSource = "مؤكدة سابقًا";
export const manualSkillSource = "أضفتها يدويًا";
export const skillKey = (name) => name.trim().toLowerCase();
const mockCanonicalLookup = new Map(snapshot.skills.map((name) => [skillKey(name), name]));
const mockAliasLookup = new Map(snapshot.aliases.map(({ alias, canonical }) => [skillKey(alias), canonical]));
// Stable display spellings already used in MOCK examples and fixtures. This is
// a presentation map only; recognition and identity still use normalized keys.
const frontendSkillNames = new Map([
  ["git", "Git"], ["pandas", "Pandas"], ["rest apis", "REST APIs"], ["node.js", "Node.js"],
]);

// This prepares illustrative results only. No file content is read or sent to a server.
export function mergeCandidates(existing, additions) {
  const candidates = new Map(
    existing.map((skill) => [skillKey(skill.name), skill]),
  );
  for (const skill of additions) {
    const key = skillKey(skill.name);
    if (skill.source !== previouslyConfirmedSource || !candidates.has(key)) {
      candidates.set(key, skill);
    }
  }
  return [...candidates.values()];
}
export function canonicalSkill(name) {
  const key = skillKey(name);
  return allSkills.find((skill) => skillKey(skill) === key)
    || frontendSkillNames.get(key)
    || sampleSkills.find((skill) => skillKey(skill.name) === key)?.name
    || name.trim();
}

export function canonicalMockSkill(name) {
  const key = skillKey(name);
  const canonical = mockAliasLookup.get(key) ?? mockCanonicalLookup.get(key);
  if (!canonical) return name.trim();
  const canonicalKey = skillKey(canonical);
  return allSkills.find((skill) => skillKey(skill) === canonicalKey)?.trim()
    ?? frontendSkillNames.get(canonicalKey)
    ?? sampleSkills.find((skill) => skillKey(skill.name) === canonicalKey)?.name
    ?? canonical;
}

export function prepareCvReview(state, results) {
  const extracted = mergeCandidates(
    [],
    results
      .filter((skill) => typeof skill?.name === "string" && skill.name.trim())
      .map((skill) => ({
        ...skill,
        name: canonicalMockSkill(skill.name),
        fromCv: true,
      })),
  );
  const reviewed = new Set(
    state.cvReview && state.cvReview.file === state.cv ? state.cvReview.skills : [],
  );
  const rejected = new Set(
    state.cvReview && state.cvReview.file === state.cv ? state.cvReview.rejected ?? [] : [],
  );
  const confirmed = new Map(state.confirmed.map((name) => [skillKey(name), name]));
  const workOnly = Array.isArray(state.workOnlyConfirmed) ? new Set(state.workOnlyConfirmed) : null;

  for (const { name } of extracted) {
    const key = skillKey(name);
    if (!reviewed.has(key) || confirmed.has(key)) {
      confirmed.set(key, name);
      workOnly?.delete(key);
      rejected.delete(key);
    }
    reviewed.add(key);
  }

  const names = [...confirmed.values()];
  const extractedKeys = new Set(extracted.map(({ name }) => skillKey(name)));
  const workCandidates = (state.candidates ?? []).filter(
    ({ name, source }) => source === "عمل تطبيقي" && !extractedKeys.has(skillKey(name)),
  );
  return {
    cvReview: { file: state.cv, skills: [...reviewed], ...(rejected.size && { rejected: [...rejected] }) },
    candidates: mergeCandidates(
      [...extracted, ...workCandidates],
      names.map((name) => ({ name, source: previouslyConfirmedSource })),
    ),
    confirmed: names,
    review: names,
    ...(workOnly && { workOnlyConfirmed: [...workOnly] }),
  };
}

export function isCvCandidate({ name, source, fromCv }) {
  return fromCv === true || sampleSkills.some(
    (skill) => skill.source === source && skillKey(skill.name) === skillKey(name),
  );
}

export function removeReviewedSkill(state, name) {
  const key = skillKey(name);
  const keep = (skill) => skillKey(skill) !== key;
  const cvReview = state.cvReview;
  const reviewedKeys = cvReview?.skills ?? [];
  const fromCurrentCv =
    state.cv &&
    (!cvReview || cvReview.file === state.cv) &&
    state.candidates?.some((skill) => skillKey(skill.name) === key && isCvCandidate(skill));
  // Keep extraction evidence and the record that these results were reviewed.
  return {
    ...(fromCurrentCv && !reviewedKeys.includes(key) && {
      cvReview: { file: state.cv, skills: [...reviewedKeys, key] },
    }),
    ...(fromCurrentCv && {
      cvReview: {
        file: state.cv,
        skills: [...new Set([...reviewedKeys, key])],
        rejected: [...new Set([...(cvReview?.rejected ?? []), key])],
      },
    }),
    confirmed: state.confirmed.filter(keep),
    review: state.review.filter(keep),
    ...(Array.isArray(state.workOnlyConfirmed) && {
      workOnlyConfirmed: state.workOnlyConfirmed.filter(keep),
    }),
    manualSkills: state.manualSkills.filter(keep),
    unconfirmedManualSkills: state.unconfirmedManualSkills.filter(keep),
  };
}

export function prepareConcepts(text) {
  const parts = text
    .split(/[,،;\n]/)
    .map((value) => value.trim())
    .filter(Boolean);
  return [...new Set(parts.map(canonicalMockSkill))].slice(0, 30);
}
