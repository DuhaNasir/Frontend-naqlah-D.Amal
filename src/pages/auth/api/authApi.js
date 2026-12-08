import { ApiError, apiBaseUrl, createApiClient, isBearerToken } from "../../../shared/api/apiClient.js";

const validationFields = ["full_name", "email", "password", "password_confirmation", "academic_major"];
const invalidCredentials = "The provided credentials are incorrect.";

function parseUser(payload, status) {
  const user = payload?.user;
  const id = Number.isSafeInteger(user?.user_id) ? String(user.user_id) : user?.user_id;
  if (
    payload?.success !== true ||
    typeof id !== "string" || !/^[1-9]\d*$/.test(id) ||
    typeof user.full_name !== "string" || !user.full_name.trim() ||
    typeof user.email !== "string" || !user.email.trim()
  ) {
    throw new ApiError("response", status);
  }

  return {
    id,
    name: user.full_name,
    email: user.email,
    major: typeof user.academic_major === "string" ? user.academic_major : null,
  };
}

function parseSession({ payload, status }) {
  const user = parseUser(payload, status);
  if (!isBearerToken(payload.token)) throw new ApiError("response", status);
  return { user, token: payload.token };
}

function authRejection(path, status, payload) {
  if (status === 401) {
    return new ApiError(path === "/api/login" ? "credentials" : "unauthorized", status);
  }
  if (status !== 422) return;

  const emailErrors = payload?.errors?.email;
  if (path === "/api/login" && (payload?.message === invalidCredentials ||
    (Array.isArray(emailErrors) && emailErrors.includes(invalidCredentials)))) {
    return new ApiError("credentials", status);
  }

  if (path === "/api/register" && Array.isArray(emailErrors) &&
    emailErrors.includes("The email has already been taken.")) {
    return new ApiError("duplicateEmail", status, ["email"]);
  }

  const fields = validationFields.filter((field) => Array.isArray(payload?.errors?.[field]));
  return new ApiError("validation", status, fields);
}

export function createAuthApi(baseUrl, fetchImpl = globalThis.fetch) {
  const request = createApiClient(baseUrl, fetchImpl, authRejection);

  return {
    async login({ email, password }, { signal } = {}) {
      return parseSession(await request("/api/login", {
        method: "POST", body: { email, password }, signal,
      }));
    },
    async register({ name, email, password, passwordConfirmation, major }, { signal } = {}) {
      return parseSession(await request("/api/register", {
        method: "POST",
        body: {
          full_name: name,
          email,
          password,
          password_confirmation: passwordConfirmation,
          ...(major && { academic_major: major }),
        },
        signal,
      }));
    },
    async getUser(token, { signal } = {}) {
      const { payload, status } = await request("/api/user", {
        method: "GET", token: token ?? null, signal,
      });
      return parseUser(payload, status);
    },
    async logout(token, { signal } = {}) {
      const { payload, status } = await request("/api/logout", {
        method: "POST", token: token ?? null, signal,
      });
      if (status !== 204 && (status !== 200 || payload?.success === false)) {
        throw new ApiError("response", status);
      }
    },
  };
}

export const authApi = createAuthApi(apiBaseUrl);
