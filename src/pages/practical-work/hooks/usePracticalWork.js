import { useEffect, useState } from "react";
import { App } from "antd";
import { useSearchParams } from "react-router-dom";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { getCareer } from "../../careers/services/careerCatalog.js";
import { getCourse, prerequisite, projectPrompt } from "../../roadmap/services/roadmapService.js";
import { createWork, deleteWork, editWork, recordWork } from "../services/workService.js";

const saveMessageKey = "practical-work-save";

export function usePracticalWork() {
  const { state, patch } = useNaqlah();
  const [params, setParams] = useSearchParams();
  const { message } = App.useApp();
  const career = getCareer(state.path);
  const activity = params.get("activity");
  const course = getCourse(params.get("course"));
  const projectTitle = career && activity === `project:${career.id}`
    ? `مشروع تطبيقي في ${career.name}`
    : undefined;
  const suggestedTitle = projectTitle ?? (course ? `تطبيق على ${course.skill}` : undefined);
  const linkedProject = Boolean(projectTitle && !prerequisite(activity, state));
  const suggestedDetails = projectTitle
    ? { title: projectTitle, description: projectPrompt(career.id), linkActivity: linkedProject }
    : { title: suggestedTitle, course: course?.skill ?? "" };
  const [editor, setEditor] = useState(() => suggestedTitle ? { mode: "add" } : null);
  const editing = editor?.mode === "edit" ? editor.work : undefined;

  useEffect(() => {
    if (suggestedTitle) setEditor({ mode: "add" });
  }, [suggestedTitle]);

  const save = (values) => {
    if (!editor) return;
    try {
      const work = createWork(values, editing?.id);
      const linkedActivity = !editing && linkedProject && values.linkActivity
        ? activity
        : undefined;
      patch(
        (previous) => editing
          ? editWork(previous, work)
          : recordWork(previous, work, linkedActivity, career?.name),
        { persist: true },
      );
    } catch {
      message.error({
        key: saveMessageKey,
        content: editing ? "تعذّر حفظ التعديلات. حاول مرة أخرى." : "تعذّر حفظ العمل. حاول مرة أخرى.",
      });
      return;
    }
    setEditor(null);
    if (!editing && (params.has("activity") || params.has("course"))) {
      const nextParams = new URLSearchParams(params);
      nextParams.delete("activity");
      nextParams.delete("course");
      setParams(nextParams, { replace: true });
    }
    message.success({
      key: saveMessageKey,
      content: editing ? "تم حفظ التعديلات." : "تم حفظ العمل.",
    });
  };

  const remove = (id) => {
    try {
      patch((previous) => deleteWork(previous, id), { persist: true });
    } catch {
      message.error({ key: saveMessageKey, content: "تعذّر حذف العمل. حاول مرة أخرى." });
      return;
    }
    message.success({ key: saveMessageKey, content: "تم حذف العمل." });
  };

  return {
    works: state.works,
    confirmed: state.confirmed,
    editorOpen: Boolean(editor),
    editing,
    suggestedDetails,
    openAdd: () => setEditor({ mode: "add" }),
    openEdit: (work) => setEditor({ mode: "edit", work }),
    closeEditor: () => setEditor(null),
    save,
    remove,
  };
}
