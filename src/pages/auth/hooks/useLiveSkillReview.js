import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { buildCvCandidateDecisions, candidatesInCvScope, candidatesQuery, confirmedSkillsQuery, pendingCandidates, submitCandidateDecisions } from "../api/liveCvApi.js";
import { refreshConfirmedSkillQueries } from "../../../shared/api/confirmedSkillCache.js";

export function useLiveSkillReview({ sourceId, candidateIds, onComplete }) {
  const { apiRequest, studentQueryKey, studentId } = useNaqlah();
  const client = useQueryClient();
  const options = candidatesQuery(studentQueryKey, apiRequest);
  const confirmedOptions = confirmedSkillsQuery(studentQueryKey, apiRequest);
  const query = useQuery(options);
  const confirmedQuery = useQuery(confirmedOptions);
  const [draft, setDraft] = useState(() => new Map());
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const active = useRef(null);
  const currentStudentId = useRef(studentId);
  useEffect(() => () => active.current?.abort(), []);
  useLayoutEffect(() => {
    if (currentStudentId.current === studentId) return;
    currentStudentId.current = studentId;
    active.current?.abort();
    active.current = null;
    setDraft(new Map());
    setFeedback("");
    setSaving(false);
  }, [studentId]);

  const scopedPending = pendingCandidates(query.data ?? [], sourceId, candidateIds);
  const existingSkillIds = new Set((confirmedQuery.data ?? []).map(({ id }) => String(id)));
  const hasSourceScope = sourceId != null || candidateIds != null;
  const skills = scopedPending
    .filter(({ skillId }) => !hasSourceScope || !existingSkillIds.has(String(skillId)));
  const selected = skills.filter(({ id }) => draft.get(id) ?? true).map(({ id }) => id);

  async function refresh(options) {
    await client.cancelQueries({ queryKey: options.queryKey, exact: true });
    return client.fetchQuery({ ...options, staleTime: 0 });
  }

  async function submit() {
    if (!query.isSuccess || !confirmedQuery.isSuccess || active.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    active.current = controller;
    setSaving(true);
    setFeedback("");
    const selections = new Map(skills.map(({ id }) => [id, draft.get(id) ?? true]));
    try {
      const [current, confirmed] = await Promise.all([
        refresh(options),
        refresh(confirmedOptions),
      ]);
      signal.throwIfAborted();
      const decisions = buildCvCandidateDecisions(
        current,
        { sourceId, candidateIds },
        confirmed,
        selections,
      );
      const unresolvedNewlyUnconfirmed = pendingCandidates(current, sourceId, candidateIds)
        .some(({ id }) => !decisions.has(id));
      if (unresolvedNewlyUnconfirmed) {
        setFeedback("تغيّرت حالة بعض المهارات. راجع القائمة وحاول مرة أخرى.");
        return;
      }
      let failure;
      try {
        await submitCandidateDecisions(apiRequest, current, decisions, signal);
      } catch (error) {
        if (signal.aborted || error.name === "AbortError" || error.status === 401) throw error;
        failure = error;
      }
      signal.throwIfAborted();
      const [latest] = await Promise.all([
        refresh(options),
        refreshConfirmedSkillQueries(client, studentQueryKey, apiRequest),
      ]);
      signal.throwIfAborted();
      const finalById = new Map(candidatesInCvScope(latest, sourceId, candidateIds).map((row) => [row.id, row]));
      const unresolved = [...decisions].some(([id, selected]) =>
        finalById.get(id)?.status !== (selected ? "confirmed" : "rejected"));
      if (unresolved) {
        setFeedback(failure?.status === 422
          ? "رفض الخادم أحد الاختيارات. راجع المهارات المتبقية وحاول مرة أخرى."
          : "تعذّر حفظ جميع الاختيارات. حاول حفظ المهارات المتبقية مرة أخرى.");
        return;
      }
      onComplete({ saved: decisions.size > 0, reviewable: skills.length > 0 });
    } catch (error) {
      if (!signal.aborted && error.name !== "AbortError" && error.status !== 401) {
        setFeedback("تعذّر تحديث المهارات الآن. أعد المحاولة للتحقق من القرارات المحفوظة.");
      }
    } finally {
      active.current = null;
      if (!signal.aborted) setSaving(false);
    }
  }

  return {
    skills,
    selected,
    submit,
    saving,
    feedback,
    loading: query.isPending || confirmedQuery.isPending,
    unavailable: query.isError || confirmedQuery.isError,
    retry: () => Promise.all([query.refetch(), confirmedQuery.refetch()]),
    changeSelection: (id, checked) => {
      if (!active.current) setDraft((current) => new Map(current).set(id, checked));
    },
  };
}
