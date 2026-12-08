const key = (studentId) => `naqlah-live-cv-v1:${studentId}`;
const browserStorage = () => localStorage;
const tabStorage = () => sessionStorage;

export function recordCvRegistration(studentId, registered, tab = tabStorage) {
  try {
    if (registered) tab().setItem(key(studentId), "registered");
    else tab().removeItem(key(studentId));
  } catch {
    // If proof cannot be stored, the upload action stays guarded.
  }
}

export function cvUploadStatus(studentId, storage = browserStorage, tab = tabStorage) {
  if (!studentId) return null;
  try {
    return storage().getItem(key(studentId)) ?? tab().getItem(key(studentId));
  } catch {
    return null;
  }
}

export function markCvUpload(studentId, status, storage = browserStorage) {
  try {
    if (status === null) storage().removeItem(key(studentId));
    else storage().setItem(key(studentId), status);
    return true;
  } catch {
    return false;
  }
}

export function canUploadFirstCv(status, candidates) {
  // An empty candidate list alone cannot prove that no CV exists.
  return status === "registered" && Array.isArray(candidates) &&
    !candidates.some(({ sourceType, state }) => sourceType === "cv" ||
      (sourceType == null && state === "extracted"));
}

export async function claimFirstCvUpload(studentId, candidates, signal) {
  function claim() {
    signal.throwIfAborted();
    if (!canUploadFirstCv(cvUploadStatus(studentId), candidates)) return "blocked";
    return markCvUpload(studentId, "attempted") ? "claimed" : "storage-error";
  }
  // Serialize claims between tabs where Web Locks are available.
  return navigator.locks
    ? navigator.locks.request(key(studentId), { signal }, claim)
    : claim();
}

export function validateCvFile(file) {
  if (!/\.(pdf|docx|txt)$/i.test(file.name)) return "اختر ملف PDF أو DOCX أو TXT.";
  if (!file.size || file.size > 5 * 1024 * 1024) return "اختر ملفًا بحجم أكبر من صفر ولا يتجاوز 5 MB.";
  return null;
}
