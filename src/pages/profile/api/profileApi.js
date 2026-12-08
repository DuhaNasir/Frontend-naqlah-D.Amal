import { ApiError, cancelledRequest } from "../../../shared/api/apiClient.js";
import { liveUserQueryKey } from "../../auth/services/liveSession.js";

const path = "/api/profile";
const avatarPattern = /^data:image\/(?:jpe?g|png|webp);base64,[a-z\d+/]+={0,2}$/i;

function parseAvatar(value) {
  if (value == null) return null;
  if (typeof value !== "string" || !avatarPattern.test(value)) throw new ApiError("response");
  return value;
}

function parseProfile(payload, studentId, previousAvatar = null) {
  const user = payload?.user;
  const id = typeof user?.user_id === "string" || Number.isSafeInteger(user?.user_id)
    ? String(user.user_id)
    : null;
  if (payload?.success !== true || !id || id !== studentId ||
      typeof user.full_name !== "string" || typeof user.email !== "string" ||
      (user.academic_major != null && typeof user.academic_major !== "string")) {
    throw new ApiError("response");
  }
  return {
    id,
    name: user.full_name,
    email: user.email,
    major: user.academic_major ?? null,
    avatar: Object.hasOwn(user, "avatar_url") ? parseAvatar(user.avatar_url) : previousAvatar,
  };
}

export function profileQuery(scope, request, studentId) {
  return {
    queryKey: [...(scope ?? ["inactive-student"]), "profile"],
    enabled: Boolean(scope && request && studentId),
    queryFn: async ({ signal }) => parseProfile(await request(path, { signal }), studentId),
    retry: (count, error) => count === 0 && (error.code === "network" || error.status >= 500),
  };
}

export function profileChanges(values, baseline) {
  const name = values.name.trim();
  const email = values.email.trim();
  const major = values.major?.trim() || null;
  return {
    ...(name !== baseline.name.trim() && { full_name: name }),
    ...(email !== baseline.email.trim() && { email }),
    ...(major !== (baseline.major?.trim() || null) && { academic_major: major }),
  };
}

export function syncAuthenticatedProfile(client, scope, profile) {
  const authKey = liveUserQueryKey(scope);
  const current = client.getQueryData(authKey);
  if (current?.id !== profile.id) return false;
  client.setQueryData(authKey, { ...current, ...profile });
  return true;
}

export async function saveProfileChanges({ request, profile, changes, file, signal, onSaved }) {
  let current = profile;
  let detailsSaved = false;
  let avatarSaved = false;
  let operation = "details";
  try {
    if (Object.keys(changes).length) {
      const payload = await request(path, { method: "PATCH", body: changes, signal });
      current = parseProfile(payload, profile.id, profile.avatar);
      detailsSaved = true;
      await onSaved(current, operation);
    }

    operation = "avatar";
    if (file) {
      const body = new FormData();
      body.append("avatar", file);
      const payload = await request(`${path}/avatar`, { method: "POST", body, signal });
      const avatar = parseAvatar(payload?.avatar_url);
      if (payload?.success !== true || !avatar) throw new ApiError("response");
      current = { ...current, avatar };
      avatarSaved = true;
      await onSaved(current, operation);
    }
  } catch (error) {
    if (signal?.aborted || error.name === "AbortError") throw cancelledRequest();
    return { detailsSaved, avatarSaved, error, operation };
  }
  return { detailsSaved, avatarSaved };
}
