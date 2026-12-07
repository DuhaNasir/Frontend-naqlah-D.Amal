
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { getAuthToken } from "../../../shared/api/authToken.js";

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

export default function useInterestQuestionnaire() {
  const { patch } = useNaqlah();
  const navigate = useNavigate();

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

    async function loadQuestionnaire() {
      setLoading(true);
      setLoaded(false);
      setError("");
      setDraftError(false);

      try {
        const token = getAuthToken();

        if (!token) {
          throw new Error("يرجى تسجيل الدخول أولًا.");
        }

        const [questionsData, answersData] =
          await Promise.all([
            getInterestQuestions(token),
            getInterestAnswers(token),
          ]);

        if (!active) return;

        const mappedQuestions = mapQuestions(
          questionsData.questions
        );

        if (mappedQuestions.length === 0) {
          throw new Error("لا توجد أسئلة متاحة.");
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
        if (active) {
          setError(err.message || "تعذر تحميل الاستبيان.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadQuestionnaire();

    return () => {
      active = false;
    };
  }, [reload]);

  const saveDraft = () => {
    clearTimeout(saveTimer.current);

    if (submitting.current) {
      return pendingSave.current;
    }

    const answers = mapAnswersForApi(latestAnswers.current);
    const currentRevision = revision.current;
    const token = getAuthToken();

    setDraftSaving(true);
    setDraftError(false);

    pendingSave.current = pendingSave.current
      .catch(() => {})
      .then(async () => {
        if (!token) {
          throw new Error("يرجى تسجيل الدخول أولًا.");
        }

        await saveInterestAnswers(token, answers, false);

        if (
          mounted.current &&
          currentRevision === revision.current
        ) {
          setDraftError(false);
        }
      })
      .catch(() => {
        if (
          mounted.current &&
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
    if (!loaded || saving || submitting.current) return;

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

      const token = getAuthToken();

      if (!token) {
        throw new Error("يرجى تسجيل الدخول أولًا.");
      }

      const answers = mapAnswersForApi(
        latestAnswers.current
      );

      await saveInterestAnswers(token, answers, true);

      setDraftError(false);

      patch({
        pathMode: "interest",
        interestSubmitted: true,
      });

      navigate("/careers");

    } catch (err) {
      setError(err.message || "تعذر حفظ الإجابات.");
      setDraftError(true);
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
