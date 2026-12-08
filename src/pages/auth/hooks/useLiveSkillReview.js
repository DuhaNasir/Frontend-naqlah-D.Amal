import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { candidatesQuery, confirmedSkillsQuery, pendingCandidates, submitCandidateDecisions } from "../api/liveCvApi.js";
import { refreshConfirmedSkillQueries } from "../../../shared/api/confirmedSkillCache.js";

export function useLiveSkillReview({ sourceId, candidateIds, onComplete }) {
  const { apiRequest, studentQueryKey } = useNaqlah();
  const client = useQueryClient();
  const options = candidatesQuery(studentQueryKey, apiRequest);
  const query = useQuery(options);
  const [draft, setDraft] = useState(() => new Map());
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const active = useRef(null);
  const saved = useRef(new Set());
  useEffect(() => () => active.current?.abort(), []);

  const skills = pendingCandidates(query.data ?? [], sourceId, candidateIds)
    .filter(({ id }) => !saved.current.has(id));
  const selected = skills.filter(({ id }) => draft.get(id) ?? true).map(({ id }) => id);

  async function refresh(options) {
    await client.cancelQueries({ queryKey: options.queryKey, exact: true });
    return client.fetchQuery({ ...options, staleTime: 0 });
  }

  async function submit() {
    if (!query.isSuccess || active.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    active.current = controller;
    setSaving(true);
    setFeedback("");
    const selections = new Map(skills.map(({ id }) => [id, draft.get(id) ?? true]));
    try {
      const current = await refresh(options);
      signal.throwIfAborted();
      let failure;
      try {
        await submitCandidateDecisions(apiRequest, current, selections, signal, (id) => saved.current.add(id));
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
      const remaining = pendingCandidates(latest).some(({ id }) => selections.has(id) && !saved.current.has(id));
      if (remaining) {
        setFeedback(failure?.status === 422
          ? "رفض الخادم أحد الاختيارات. راجع المهارات المتبقية وحاول مرة أخرى."
          : "تعذّر حفظ جميع الاختيارات. حاول حفظ المهارات المتبقية مرة أخرى.");
        return;
      }
      onComplete();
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
    loading: query.isPending,
    unavailable: query.isError,
    retry: query.refetch,
    changeSelection: (id, checked) => {
      if (!active.current) setDraft((current) => new Map(current).set(id, checked));
    },
  };
}
