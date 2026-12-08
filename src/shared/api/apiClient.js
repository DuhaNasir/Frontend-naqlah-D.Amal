const errorMessages = {
  unavailable: "The API is unavailable.",
  path: "The API path is invalid.",
  credentials: "Incorrect credentials.",
  validation: "The API rejected the submitted fields.",
  duplicateEmail: "The email is already registered.",
  unauthorized: "Authentication is required.",
  network: "The API server could not be reached.",
  response: "The API returned an unexpected response.",
  http: "The API request failed.",
};

export class ApiError extends Error {
  constructor(code, status = null, fields = []) {
    super(errorMessages[code]);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

function httpsOrigin(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.href === `${url.origin}/` ? url.origin : null;
  } catch {
    return null;
  }
}

export const isBearerToken = (value) => typeof value === "string" && /^[\x21-\x7e]+$/.test(value);
export const cancelledRequest = () => new DOMException("API request cancelled.", "AbortError");

function rejection(status, payload) {
  if (status === 401) return new ApiError("unauthorized", status);
  if (status !== 422) return new ApiError("http", status);

  const fields = Object.keys(payload?.errors ?? {}).filter(
    (field) => /^[\w.\-]+$/.test(field) && Array.isArray(payload.errors[field]),
  );
  const duplicateEmail = fields.includes("email") &&
    payload.errors.email.includes("The email has already been taken.");
  return new ApiError(duplicateEmail ? "duplicateEmail" : "validation", status, fields);
}

export function createApiClient(baseUrl, fetchImpl = globalThis.fetch, classifyError) {
  const origin = httpsOrigin(baseUrl);

  return async function request(path, { method = "GET", body, token, signal } = {}) {
    if (!origin) throw new ApiError("unavailable");
    if (typeof path !== "string" || !path.startsWith("/api/")) throw new ApiError("path");
    const url = new URL(path, origin);
    if (url.origin !== origin || !url.pathname.startsWith("/api/") || url.hash) {
      throw new ApiError("path");
    }

    const headers = { Accept: "application/json" };
    const multipart = body instanceof FormData;
    if (body !== undefined && !multipart) headers["Content-Type"] = "application/json";
    if (token !== undefined) {
      if (!isBearerToken(token)) throw new ApiError("unauthorized");
      headers.Authorization = `Bearer ${token}`;
    }

    const requestBody = multipart || body === undefined ? body : JSON.stringify(body);
    let response;
    let text;
    try {
      signal?.throwIfAborted();
      response = await fetchImpl(url.href, {
        method,
        headers,
        ...(requestBody !== undefined && { body: requestBody }),
        signal,
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
      });
      text = response.status === 204 ? "" : await response.text();
      signal?.throwIfAborted();
    } catch (error) {
      if (signal?.aborted || error?.name === "AbortError") throw cancelledRequest();
      // A confirmed HTTP rejection still applies if reading the response body fails.
      if (response?.status === 401) throw classifyError?.(path, 401, null) ?? rejection(401);
      throw new ApiError("network");
    }

    let payload = null;
    if (text.trim()) {
      try {
        payload = JSON.parse(text);
      } catch {
        if (response.ok) throw new ApiError("response", response.status);
      }
    }
    if (!response.ok) {
      throw classifyError?.(path, response.status, payload) ?? rejection(response.status, payload);
    }
    return { payload, status: response.status };
  };
}

export const apiBaseUrl = import.meta.env?.VITE_NAQLAH_API_BASE_URL;
export const requestApi = createApiClient(apiBaseUrl);
