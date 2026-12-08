const uploadLockKey = (studentId) => `naqlah-live-cv-upload-v2:${studentId}`;
const activeUploads = new Set();

export async function withCvUploadLock(studentId, signal, operation) {
  if (!studentId) return { acquired: false };
  signal?.throwIfAborted();
  const key = uploadLockKey(studentId);
  const locks = globalThis.navigator?.locks;
  if (locks?.request) {
    return locks.request(key, { mode: "exclusive", ifAvailable: true }, async (lock) => {
      if (!lock) return { acquired: false };
      return { acquired: true, result: await operation() };
    });
  }
  if (activeUploads.has(key)) return { acquired: false };
  activeUploads.add(key);
  try {
    return { acquired: true, result: await operation() };
  } finally {
    activeUploads.delete(key);
  }
}

export function validateCvFile(file) {
  if (!/\.(pdf|docx|txt)$/i.test(file.name)) return "اختر ملف PDF أو DOCX أو TXT.";
  if (!file.size || file.size > 5 * 1024 * 1024) return "اختر ملفًا بحجم أكبر من صفر ولا يتجاوز 5 MB.";
  return null;
}
