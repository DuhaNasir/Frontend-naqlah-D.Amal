import { useEffect, useState } from "react";
import { getAuthToken } from "../../../shared/api/authToken.js";
import { getCareerMatches } from "../api/careerApi.js";
import { mapCareerMatches } from "../services/careerMapper.js";

export default function useCareerRecommendations(enabled = true) {
  const [careers, setCareers] = useState([]);
  const [mode, setMode] = useState("");
  const [confirmedSkillCount, setConfirmedSkillCount] = useState(0);
  const [selectedPathId, setSelectedPathId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      setLoaded(false);
      return;
    }

    let active = true;

    async function loadRecommendations() {
      setLoading(true);
      setLoaded(false);
      setError("");

      try {
        const token = getAuthToken();

        if (!token) {
          throw new Error("يرجى تسجيل الدخول أولًا.");
        }

        const response = await getCareerMatches(token);
        const data = mapCareerMatches(response);

        if (!active) return;

        setCareers(data.careers);
        setMode(data.mode);
        setConfirmedSkillCount(data.confirmedSkillCount);
        setSelectedPathId(data.selectedPathId);
        setLoaded(true);

      } catch (err) {
        if (active) {
          setError(err.message || "تعذر تحميل التوصيات.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRecommendations();

    return () => {
      active = false;
    };
  }, [enabled, reload]);

  return {
    careers,
    mode,
    confirmedSkillCount,
    selectedPathId,
    loading,
    loaded,
    error,
    retry: () => setReload((value) => value + 1),
  };
}