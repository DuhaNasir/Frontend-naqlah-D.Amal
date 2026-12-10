import { useEffect, useRef, useState } from "react";
import { App } from "antd";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { candidatesQuery, confirmedSkillsQuery, saveCandidateDecisions } from "../../../shared/api/studentSkills.js";
import { invalidateConfirmedSkillQueries, refreshConfirmedSkillQueries } from "../../../shared/api/confirmedSkillCache.js";
import { getCareer } from "../../careers/services/careerCatalog.js";
import { refreshDashboard } from "../../dashboard/services/dashboardService.js";
import { getCourse } from "../../roadmap/services/roadmapService.js";
import {
  createCheckpointKey, definitelyRefused, deleteLiveWork, extractWork, isWorkId, readWorkReviews,
  roadmapSkillCandidates, saveLiveWork, workCandidates, worksQuery, writeWorkReviews,
} from "../services/livePracticalWork.js";

const validationLabels = {
  title: "أدخل عنوانًا صالحًا لا يتجاوز 255 حرفًا.",
  work_type: "اختر نوع العمل.",
  description: "راجع وصف العمل وحاول مرة أخرى.",
  concepts: "راجع المهارات وأضف اسمًا صالحًا لكل مهارة (255 حرفًا كحد أقصى).",
};

function validationMessage(error) {
  return [...new Set((error.fields ?? []).map((field) => validationLabels[field.split(".")[0]]).filter(Boolean))].join(" ");
}

function pendingCreate(studentId) {
  try {
    return Boolean(localStorage.getItem(createCheckpointKey(studentId)));
  } catch {
    return true;
  }
}

export function useLivePracticalWork() {
  const { message } = App.useApp();
  const { apiRequest, studentQueryKey, studentId, state } = useNaqlah();
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const workParam = params.get("work");
  const roadmapWorkParam = params.get("roadmapWork");
  const roadmapSkill = params.get("roadmapSkill")?.trim() || null;
  const roadmapEditId = isWorkId(roadmapWorkParam) && roadmapSkill ? roadmapWorkParam : null;
  const [reviews, setReviews] = useState(() => readWorkReviews(studentId));
  const [openingReviewId, setOpeningReviewId] = useState(null);
  const reviewId = openingReviewId ?? (isWorkId(workParam) ? workParam : null);
  const recovery = reviews.find(({ id }) => id === reviewId);
  const listOptions = worksQuery(studentQueryKey, apiRequest);
  const candidateOptions = candidatesQuery(studentQueryKey, apiRequest);
  const list = useQuery(listOptions);
  const candidates = useQuery(candidateOptions);
  const detailId = roadmapEditId ?? reviewId;
  const detailOptions = worksQuery(studentQueryKey, apiRequest, detailId);
  const detail = useQuery({ ...detailOptions, enabled: detailOptions.enabled && Boolean(detailId) });
  const [editor, setEditor] = useState(null);
  const [error, setError] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const active = useRef(null);

  useEffect(() => () => active.current?.abort(), []);

  useEffect(() => {
    if (openingReviewId !== null && openingReviewId === workParam) setOpeningReviewId(null);
  }, [openingReviewId, workParam]);

  const career = getCareer(state.path);
  const course = getCourse(params.get("course"));
  const suggestedTitle = career && params.get("activity") === `project:${career.id}`
    ? `مشروع تطبيقي في ${career.name}`
    : course ? `تطبيق على ${course.skill}` : undefined;
  useEffect(() => {
    if (suggestedTitle && !reviewId && !pendingCreate(studentId)) setEditor({ mode: "add" });
  }, [suggestedTitle, reviewId, studentId]);

  useEffect(() => {
    if (roadmapEditId && detail.data && !reviewId && !editor) {
      setEditor({ mode: "edit", work: detail.data });
    }
  }, [roadmapEditId, detail.data, reviewId, editor]);

  async function run(operation, onError) {
    if (active.current || !apiRequest) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    try {
      await operation(controller.signal);
    } catch (error) {
      if (!controller.signal.aborted && error.name !== "AbortError" && error.status !== 401) onError(error);
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function rememberReview(id, needsExtraction) {
    const next = reviews.filter((review) => review.id !== id);
    if (needsExtraction !== null) next.push({ id, needsExtraction });
    writeWorkReviews(studentId, next);
    setReviews(next);
  }

  function openReview(id) {
    // Keep the editor open while the explicit review URL is being applied.
    setOpeningReviewId(id);
    setReviewError("");
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete("activity");
      next.delete("course");
      next.delete("roadmapWork");
      if (id) next.set("work", id);
      else {
        next.delete("work");
        next.delete("roadmapSkill");
      }
      return next;
    }, { replace: true });
  }

  async function fresh(options) {
    await client.cancelQueries({ queryKey: options.queryKey, exact: true });
    return client.fetchQuery({ ...options, staleTime: 0 });
  }

  async function extract(work, signal) {
    await extractWork(apiRequest, work.id, signal);
    signal.throwIfAborted();
    rememberReview(work.id, false);
    await fresh(candidateOptions);
    await refreshConfirmedSkillQueries(client, studentQueryKey, apiRequest);
  }

  function save(values) {
    if (!editor || (editor.mode === "add" && pendingCreate(studentId))) return;
    setError("");
    const editing = editor.work;
    return run(async (signal) => {
      const saved = await saveLiveWork(apiRequest, values, editing, signal, studentId);
      signal.throwIfAborted();
      if (!saved) {
        setEditor(null);
        return;
      }
      const { work, needsExtraction } = saved;
      client.setQueryData(listOptions.queryKey, (old = []) => editing
        ? old.map((entry) => entry.id === work.id ? work : entry)
        : [...old.filter(({ id }) => id !== work.id), work]);
      client.setQueryData(worksQuery(studentQueryKey, apiRequest, work.id).queryKey, work);
      void client.invalidateQueries({ queryKey: listOptions.queryKey });

      if (!needsExtraction) {
        setEditor(null);
        message.success("تم حفظ التعديلات.");
        return;
      }
      rememberReview(work.id, true);
      openReview(work.id);
      setEditor(null);
      try {
        await extract(work, signal);
      } catch (failure) {
        if (!signal.aborted && failure.status !== 401 && failure.name !== "AbortError") {
          setReviewError(editing
            ? "حُفظت التعديلات، لكن المهارات لم تظهر بعد. أعد المحاولة من هنا."
            : "أُضيف العمل، لكن المهارات لم تظهر بعد. أعد المحاولة من هنا.");
        }
      }
    }, (failure) => {
      if (!editing && !definitelyRefused(failure) && pendingCreate(studentId)) {
        setEditor(null);
        void client.invalidateQueries({ queryKey: listOptions.queryKey });
        return;
      }
      setError(validationMessage(failure) || (editing
        ? "تعذّر حفظ التعديلات. حاول مرة أخرى."
        : "تعذّرت إضافة العمل. حاول مرة أخرى."));
    });
  }

  function remove(id) {
    setError("");
    return run(async (signal) => {
      setDeleting(id);
      try {
        await deleteLiveWork(apiRequest, id, signal);
        signal.throwIfAborted();
        await client.cancelQueries({ queryKey: listOptions.queryKey, exact: true });
        signal.throwIfAborted();
        client.setQueryData(listOptions.queryKey, (old = []) => old.filter((work) => work.id !== id));
        client.removeQueries({ queryKey: worksQuery(studentQueryKey, apiRequest, id).queryKey, exact: true });
        rememberReview(id, null);
        if (reviewId === id) openReview(null);
        await Promise.all([
          client.invalidateQueries({ queryKey: listOptions.queryKey }),
          client.invalidateQueries({ queryKey: candidateOptions.queryKey }),
          invalidateConfirmedSkillQueries(client, studentQueryKey, apiRequest),
        ]);
        message.success("تم حذف العمل.");
      } finally {
        if (!signal.aborted) setDeleting(null);
      }
    }, () => setError("تعذّر حذف العمل. حاول مرة أخرى."));
  }

  function decisions(choices) {
    setReviewError("");
    return run(async (signal) => {
      const allCurrent = workCandidates(await fresh(candidateOptions), reviewId);
      const current = roadmapSkill
        ? roadmapSkillCandidates(allCurrent, reviewId, roadmapSkill)
        : allCurrent;
      signal.throwIfAborted();
      let failure;
      try {
        await saveCandidateDecisions(apiRequest, current, choices, signal);
      } catch (error) {
        if (signal.aborted || error.status === 401 || error.name === "AbortError") throw error;
        failure = error;
      }
      signal.throwIfAborted();
      const [latest] = await Promise.all([
        fresh(candidateOptions),
        refreshConfirmedSkillQueries(client, studentQueryKey, apiRequest),
        refreshDashboard(client, studentQueryKey, { roadmap: true }),
      ]);
      signal.throwIfAborted();
      const latestForWork = workCandidates(latest, reviewId);
      const remaining = (roadmapSkill
        ? roadmapSkillCandidates(latestForWork, reviewId, roadmapSkill)
        : latestForWork).filter(({ status }) => status === "pending");
      if (failure && remaining.some(({ id }) => choices.has(id))) throw failure;
      if (remaining.length) {
        rememberReview(reviewId, false);
        return;
      }
      rememberReview(reviewId, null);
      openReview(null);
    }, () => setReviewError("لم تُحفظ كل القرارات. أعد المحاولة لحفظ ما تبقى."));
  }

  return {
    works: (list.data ?? []).map((work) => {
      const skillRows = workCandidates(candidates.data ?? [], work.id)
        .filter(({ status }) => status !== "rejected");
      return {
        ...work,
        skillRows,
        canResumeReview: skillRows.some(({ status }) => status === "pending") ||
          reviews.some(({ id, needsExtraction }) => id === work.id && (needsExtraction || !candidates.isSuccess)),
      };
    }),
    list, candidates, detail, busy, deleting, error, reviewError, reviewId, roadmapSkill,
    confirmedSkills: state.confirmed,
    needsExtraction: recovery?.needsExtraction,
    extractionComplete: recovery?.needsExtraction === false,
    resumeReview: openReview,
    createBlocked: pendingCreate(studentId),
    suggestedDetails: { title: suggestedTitle },
    editorOpen: Boolean(editor),
    editing: editor?.work,
    openAdd: () => { setError(""); setEditor({ mode: "add" }); },
    openEdit: (work) => { setError(""); setEditor({ mode: "edit", work }); },
    closeEditor: () => {
      if (!active.current) {
        setEditor(null);
        if (roadmapEditId) {
          setParams((previous) => {
            const next = new URLSearchParams(previous);
            next.delete("roadmapWork");
            next.delete("roadmapSkill");
            return next;
          }, { replace: true });
        }
      }
    },
    closeReview: () => {
      if (!active.current) {
        if (recovery && !recovery.needsExtraction && candidates.isSuccess &&
            !workCandidates(candidates.data, reviewId).some(({ status }) => status === "pending")) {
          rememberReview(reviewId, null);
        }
        openReview(null);
      }
    },
    save,
    remove,
    decisions,
    retryExtraction: (work) => {
      setReviewError("");
      return run((signal) => {
        rememberReview(work.id, true);
        return extract(work, signal);
      },
        () => setReviewError("لم تظهر المهارات بعد. أعد المحاولة لهذا العمل."));
    },
  };
}
