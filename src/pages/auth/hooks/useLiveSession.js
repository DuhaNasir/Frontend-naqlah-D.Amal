import { useCallback, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { requestApi } from "../../../shared/api/apiClient.js";
import { authApi } from "../api/authApi.js";
import { mockAuthEnabled } from "../services/authMode.js";
import { createLiveSession, liveUserQueryKey } from "../services/liveSession.js";
import { readLiveToken, writeLiveToken } from "../services/liveSessionStorage.js";

const sessionStatus = (token, user) => {
  if (!token || user.error?.status === 401) return "guest";
  if (user.isPending || (user.isError && user.isFetching)) return "checking";
  return user.isError ? "unavailable" : "authenticated";
};

export function useLiveSession() {
  const queryClient = useQueryClient();
  const [changedSession, setSession] = useState(null);
  const [live] = useState(() => createLiveSession({
    token: mockAuthEnabled ? null : readLiveToken(),
    authApi,
    request: requestApi,
    queryClient,
    writeToken: writeLiveToken,
    onChange: setSession,
  }));
  const session = changedSession ?? live.current;
  const [signingOut, setSigningOut] = useState(false);
  const logoutPending = useRef(false);
  const user = useQuery({
    queryKey: liveUserQueryKey(session.queryKey),
    enabled: Boolean(session.token),
    queryFn: ({ signal }) => live.verify(session, signal),
    retry: (count, error) => count === 0 &&
      (error?.code === "network" || error?.status >= 500),
    networkMode: "always",
    staleTime: 30_000,
    refetchOnMount: false,
  });
  const status = sessionStatus(session.token, user);
  const request = useCallback((path, options) => live.request(session, path, options), [live, session]);

  async function signOut() {
    if (logoutPending.current) return false;
    logoutPending.current = true;
    setSigningOut(true);
    try {
      return await live.signOut();
    } finally {
      logoutPending.current = false;
      setSigningOut(false);
    }
  }

  return {
    status,
    user: user.data,
    apiRequest: status === "authenticated" ? request : null,
    studentQueryKey: status === "authenticated" ? session.queryKey : null,
    retry: user.refetch,
    signingOut,
    signOut,
    start: live.start,
  };
}
