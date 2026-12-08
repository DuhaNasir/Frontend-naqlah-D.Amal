
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";

import {
  getInterestQuestions,
  getInterestAnswers,
  saveInterestAnswers,
} from "../api/interestApi.js";

import {
  mapQuestions,
  mapSavedAnswers,
  mapAnswersForApi,
} from "../services/interestMapper.js";

const isAnswered = (value) =>
  Number.isInteger(value) && value >= 0 && value <= 5;

export default function useLiveInterestQuestionnaire() {
  const { patch, apiRequest, studentQueryKey } = useNaqlah();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [questions, setQuestions] = useState([]);
  const [interests, setInterests] = useState({});
  const [missing, setMissing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [draftSaving, setDraftSaving] = useState(false);
  const [draftError, setDraftError] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [reload, setReload] = useState(0);

  const saveTimer = useRef(null);
  const pendingSave = useRef(Promise.resolve());
  const latestAnswers = useRef({});
  const submitting = useRef(false);
  const mounted = useRef(false);
  const revision = useRef(0);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
      clearTimeout(saveTimer.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadQuestionnaire() {
      setLoading(true);
      setLoaded(false);
      setError("");
      setDraftError(false);
      setQuestions([]);
      setInterests({});
      setMissing([]);
      latestAnswers.current = {};

      if (!apiRequest) return;

      try {
        const [questionsData, answersData] =
          await Promise.all([
            getInterestQuestions(apiRequest, controller.signal),
            getInterestAnswers(apiRequest, controller.signal),
          ]);

        if (!active) return;

        const mappedQuestions = mapQuestions(
          questionsData.questions
        );

        if (mappedQuestions.length === 0) {
          throw new Error("No questions available");
        }

        const savedAnswers = mapSavedAnswers(
          answersData.answers
        );

        const currentAnswers = Object.fromEntries(
          mappedQuestions
            .filter((q) => isAnswered(savedAnswers[q.id]))
            .map((q) => [q.id, savedAnswers[q.id]])
        );

        setQuestions(mappedQuestions);
        setInterests(currentAnswers);
        latestAnswers.current = currentAnswers;
        setLoaded(true);

      } catch (err) {
        if (active && err.name !== "AbortError") {
          setError("تعذر تحميل الاستبيان. حاول مرة أخرى.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadQuestionnaire();

    return () => {
      active = false;
      controller.abort();
      clearTimeout(saveTimer.current);
    };
  }, [apiRequest, reload]);

  const saveDraft = () => {
    clearTimeout(saveTimer.current);

    if (!apiRequest || submitting.current || !loaded) {
      return pendingSave.current;
    }

    const answers = mapAnswersForApi(latestAnswers.current);
    const currentRevision = revision.current;

    setDraftSaving(true);
    setDraftError(false);

    pendingSave.current = pendingSave.current
      .catch(() => {})
      .then(async () => {
        await saveInterestAnswers(apiRequest, answers, false);

        if (
          mounted.current &&
          currentRevision === revision.current
        ) {
          setDraftError(false);
        }
      })
      .catch((err) => {
        if (
          mounted.current &&
          err.name !== "AbortError" &&
          currentRevision === revision.current
        ) {
          setDraftError(true);
        }
      })
      .finally(() => {
        if (
          mounted.current &&
          currentRevision === revision.current
        ) {
          setDraftSaving(false);
        }
      });

    return pendingSave.current;
  };

  const setAnswer = (id, value) => {
    if (!apiRequest || !loaded || saving || submitting.current) {
      return;
    }

    const updated = {
      ...latestAnswers.current,
      [id]: value,
    };

    revision.current += 1;
    latestAnswers.current = updated;

    setInterests(updated);
    setError("");
    setDraftError(false);
    setDraftSaving(true);

    setMissing((previous) =>
      previous.filter((item) => item !== id)
    );

    clearTimeout(saveTimer.current);

    saveTimer.current = setTimeout(() => {
      saveDraft();
    }, 1000);
  };

  const submit = async () => {
    if (
      !apiRequest ||
      !loaded ||
      loading ||
      saving ||
      submitting.current
    ) {
      return null;
    }

    const ids = questions
      .filter((q) => !isAnswered(latestAnswers.current[q.id]))
      .map((q) => q.id);

    if (ids.length > 0) {
      setMissing(ids);
      return ids[0];
    }

    submitting.current = true;
    clearTimeout(saveTimer.current);

    setMissing([]);
    setSaving(true);
    setError("");

    try {
      await pendingSave.current;

      const answers = mapAnswersForApi(
        latestAnswers.current
      );

      await saveInterestAnswers(apiRequest, answers, true);

      if (!mounted.current) return null;

      setDraftError(false);

      patch({
        pathMode: "interest",
        interestSubmitted: true,
      });

      if (studentQueryKey) {
        await queryClient.invalidateQueries({
          queryKey: studentQueryKey,
        });
      }

      if (mounted.current) {
        navigate("/careers");
      }

    } catch (err) {
      if (mounted.current && err.name !== "AbortError") {
        setError("تعذر حفظ الإجابات. حاول مرة أخرى.");
        setDraftError(true);
      }
    } finally {
      submitting.current = false;

      if (mounted.current) {
        setSaving(false);
        setDraftSaving(false);
      }
    }

    return null;
  };

  return {
    questions,
    interests,
    setAnswer,
    submit,
    missing,
    loading,
    saving,
    draftSaving,
    draftError,
    retryDraft: saveDraft,
    error,
    loaded,
    retry: () => setReload((value) => value + 1),
    answered: questions.filter((q) =>
      isAnswered(interests[q.id])
    ).length,
  };
}
