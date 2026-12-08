import { ApiError, cancelledRequest } from "../../../shared/api/apiClient.js";

export const liveUserQueryKey = (scope) => [...scope, "user"];

let nextScope = 0;

function newSession(token) {
  return { token, queryKey: ["live-student", ++nextScope] };
}

export function createLiveSession({ token, authApi, request, queryClient, writeToken, onChange }) {
  let current = newSession(token);

  function replace(nextToken) {
    try {
      writeToken(nextToken);
    } catch (error) {
      // Successful logout and confirmed 401 must end the in-memory session.
      if (nextToken !== null) throw error;
    }

    const oldKey = current.queryKey;
    current = newSession(nextToken);
    queryClient.removeQueries({ queryKey: oldKey });
    onChange(current);
  }

  async function authenticated(session, send) {
    if (session !== current) throw cancelledRequest();
    if (!session.token) throw new ApiError("unauthorized");
    try {
      const result = await send(session.token);
      if (session !== current) throw cancelledRequest();
      return result;
    } catch (error) {
      if (session !== current) throw cancelledRequest();
      if (error.status === 401) replace(null);
      throw error;
    }
  }

  return {
    get current() {
      return current;
    },
    start: ({ token: nextToken }) => replace(nextToken),
    verify: (session, signal) => authenticated(session, (token) => authApi.getUser(token, { signal })),
    request: (session, path, options) => authenticated(session, async (token) => {
      const { payload } = await request(path, { ...options, token });
      return payload;
    }),
    async signOut() {
      const session = current;
      if (!session.token) return true;
      try {
        await authApi.logout(session.token);
      } catch (error) {
        if (error.status !== 401) throw error;
      }
      if (session === current) replace(null);
      return !current.token;
    },
  };
}
