
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";

import {
  getCareerDetails,
  saveCareerSelection,
} from "../api/careerApi.js";

import {
  getBackendPathId,
  mapCareer,
} from "../services/careerMapper.js";

export default function useLiveCareerDetails(id, enabled = true) {
  const { apiRequest, studentQueryKey } = useNaqlah();
  const queryClient = useQueryClient();

  const pathId = getBackendPathId(id);

  const canFetch = Boolean(
    enabled && apiRequest && studentQueryKey && pathId
  );

  const scope = studentQueryKey ?? ["inactive"];

  const query = useQuery({
    queryKey: [...scope, "career-details", pathId],

    enabled: canFetch,

    queryFn: async ({ signal }) => {
      const response = await getCareerDetails(
        apiRequest,
        pathId,
        signal
      );

      return {
        career: mapCareer(response.career),
        selectedPathId: response.selected_path_id ?? null,
      };
    },

    retry: (count, error) =>
      count === 0 &&
      (
        error?.code === "network" ||
        error?.status >= 500
      ),

    staleTime: 0,
    refetchOnMount: "always",
  });

  const selection = useMutation({
    mutationFn: async () => {
      if (!canFetch) {
        throw new Error("Career selection unavailable");
      }

      return saveCareerSelection(apiRequest, pathId);
    },

    retry: false,

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [...scope, "career-matches"],
        }),

        queryClient.invalidateQueries({
          queryKey: [...scope, "career-details"],
        }),

        queryClient.invalidateQueries({
          queryKey: [...scope, "career-selection"],
        }),
      ]);
    },
  });

  return {
    career: canFetch ? query.data?.career ?? null : null,

    selectedPathId: canFetch
      ? query.data?.selectedPathId ?? null
      : null,

    invalidPath: pathId === null,

    loading: enabled && pathId !== null && (
      !canFetch || query.isPending || query.isFetching
    ),

    loaded: canFetch && query.isSuccess,

    error: canFetch && query.isError
      ? query.error?.status === 404
        ? "المسار غير موجود."
        : "تعذر تحميل تفاصيل المسار."
      : "",

    retry: () => {
      if (canFetch) query.refetch();
    },

    saving: selection.isPending,

    select: selection.mutateAsync,
  };
}
