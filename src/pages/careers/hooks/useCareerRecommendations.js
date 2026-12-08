
import { useQuery } from "@tanstack/react-query";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { getCareerMatches } from "../api/careerApi.js";
import { mapCareerMatches } from "../services/careerMapper.js";

export default function useCareerRecommendations(enabled = true) {
  const { apiRequest, studentQueryKey } = useNaqlah();

  const canFetch = Boolean(
    enabled && apiRequest && studentQueryKey
  );

  const query = useQuery({
    queryKey: [
      ...(studentQueryKey ?? ["inactive"]),
      "career-matches",
    ],

    enabled: canFetch,

    queryFn: async ({ signal }) => {
      const response = await getCareerMatches(
        apiRequest,
        signal
      );

      return mapCareerMatches(response);
    },

    retry: (count, error) =>
      count === 0 &&
      (
        error.code === "network" ||
        error.status >= 500
      ),

    staleTime: 0,
    refetchOnMount: "always",
  });

  const data = canFetch ? query.data : undefined;

  return {
    careers: data?.careers ?? [],
    mode: data?.mode ?? "",
    confirmedSkillCount: data?.confirmedSkillCount ?? 0,
    selectedPathId: data?.selectedPathId ?? null,

    loading: enabled && (
      !canFetch || query.isPending || query.isFetching
    ),

    loaded: canFetch && query.isSuccess,

    error: canFetch && query.isError
      ? "تعذر تحميل التوصيات. حاول مرة أخرى."
      : "",

    retry: () => {
      if (canFetch) query.refetch();
    },
  };
}
