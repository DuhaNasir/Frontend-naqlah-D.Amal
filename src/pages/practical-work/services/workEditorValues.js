import { skillKey } from "../../auth/services/demoExtraction.js";
import { englishConceptsPattern } from "./workService.js";

export const workTypes = [
  { value: "مشروع", label: "مشروع" },
  { value: "لاب", label: "معمل" },
  { value: "واجب", label: "واجب" },
];
const typeValues = new Map([
  ["project", "مشروع"], ["university project", "مشروع"], ["مشروع", "مشروع"],
  ["lab", "لاب"], ["لاب", "لاب"], ["معمل", "لاب"], ["assignment", "واجب"], ["واجب", "واجب"],
]);

export const workTypeOption = (value) => typeValues.get(value?.trim().toLowerCase());
export function workTypeLabel(value) {
  const type = workTypeOption(value);
  return workTypes.find((option) => option.value === type)?.label ?? "نوع غير معروف";
}

export const minimumConceptMessage = "يرجى إضافة مفهوم واحد على الأقل قبل حفظ العمل.";
export const unaddedConceptMessage = "يرجى إضافة المفهوم المكتوب قبل حفظ العمل.";
export const duplicateConceptMessage = "هذا المفهوم مضاف بالفعل.";

export function conceptDraftError({ items = [], draft = "" } = {}) {
  if (draft.trim()) return unaddedConceptMessage;
  if (items.length === 0) return minimumConceptMessage;
  return null;
}

export function conceptEntryError(name, items, live) {
  if (!name) return "اكتب اسم المفهوم أو التقنية.";
  if (!(live ? /^[\x20-\x7e]{1,255}$/.test(name) && /[A-Za-z]/.test(name) : englishConceptsPattern.test(name))) {
    return "يرجى كتابة أسماء المفاهيم والتقنيات باللغة الإنجليزية فقط.";
  }
  if (!live && /[,،;\n]/.test(name)) return "أضف مفهومًا واحدًا في كل مرة.";
  if (items.some((item) => skillKey(item) === skillKey(name))) return duplicateConceptMessage;
  if (live && items.length >= 100) return "يمكنك إضافة 100 مفهوم كحد أقصى.";
  return null;
}

export function workEditorFields(work) {
  const source = work.concepts ?? (work.skills ?? []).join(", ");
  const unique = new Map();
  for (const entry of typeof source === "string" ? source.split(/[,،;\n]/) : source) {
    const name = entry.trim();
    const key = skillKey(name);
    if (name && !unique.has(key)) unique.set(key, name);
  }
  return {
    title: work.title,
    type: workTypeOption(work.type) ?? work.type,
    description: work.description ?? "",
    concepts: { items: [...unique.values()], draft: "" },
  };
}

export function associatedWorkSkills(work) {
  const skills = new Map();
  for (const candidate of work?.skillRows ?? []) {
    if (String(candidate.sourceId) !== String(work.id) ||
        !["practical_work", "practical-work"].includes(candidate.sourceType) ||
        candidate.status === "rejected") continue;
    const key = skillKey(candidate.name);
    if (!key) continue;
    const entry = skills.get(key) ?? { id: key, name: candidate.name.trim(), candidates: [] };
    entry.candidates.push(candidate);
    skills.set(key, entry);
  }
  const concepts = new Set(workEditorFields(work).concepts.items.map(skillKey));
  return [...skills.values()].filter(({ id }) => !concepts.has(id));
}
