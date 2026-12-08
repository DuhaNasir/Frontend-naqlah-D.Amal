import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { App, Upload } from "antd";
import { useQueryClient } from "@tanstack/react-query";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { candidatesQuery, extractCv } from "../api/liveCvApi.js";
import { validateCvFile, withCvUploadLock } from "../services/liveCvEligibility.js";

export function useLiveCvUpload(onReview) {
  const { apiRequest, studentQueryKey, studentId, patch } = useNaqlah();
  const { message } = App.useApp();
  const client = useQueryClient();
  const options = candidatesQuery(studentQueryKey, apiRequest);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const active = useRef(null);
  const currentStudentId = useRef(studentId);
  useEffect(() => () => active.current?.abort(), []);
  useLayoutEffect(() => {
    if (currentStudentId.current === studentId) return;
    currentStudentId.current = studentId;
    active.current?.abort();
    active.current = null;
    setFile(null);
    setFeedback("");
    setLoading(false);
  }, [studentId]);

  const allowed = Boolean(apiRequest);

  function accept(nextFile) {
    if (!allowed || active.current) return Upload.LIST_IGNORE;
    const error = validateCvFile(nextFile);
    if (error) {
      message.error(error);
      return Upload.LIST_IGNORE;
    }
    setFile(nextFile);
    setFeedback("");
    return false;
  }

  async function review() {
    if (!allowed || !file || active.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    active.current = controller;
    setLoading(true);
    setFeedback("");
    try {
      const result = await withCvUploadLock(studentId, signal, async () => {
        const extracted = await extractCv(apiRequest, file, signal);
        if (signal.aborted || currentStudentId.current !== studentId) return;
        patch({ cv: file.name });
        await client.cancelQueries({ queryKey: options.queryKey, exact: true });
        if (signal.aborted || currentStudentId.current !== studentId) return;
        client.setQueryData(options.queryKey, (previous = []) => {
          const byId = new Map(previous.map((candidate) => [candidate.id, candidate]));
          for (const candidate of extracted.candidates) byId.set(candidate.id, candidate);
          return [...byId.values()];
        });
        void client.invalidateQueries({ queryKey: options.queryKey, exact: true });
        setFile(null);
        onReview(extracted);
        message.success("تم رفع السيرة الذاتية بنجاح.");
      });
      if (!result.acquired) setFeedback("يجري رفع سيرة ذاتية أخرى الآن. حاول بعد انتهائه.");
    } catch (error) {
      const refused = [401, 413, 415, 422, 429].includes(error.status);
      if (signal.aborted || error.name === "AbortError" || error.status === 401) return;

      if (!refused && error.status !== 413 && error.status !== 415 && error.status !== 422) {
        void client.invalidateQueries({ queryKey: options.queryKey, exact: true });
        setFeedback("تعذّر التأكد من نتيجة الرفع. أعد رفع الملف نفسه للتحقق أو اختر ملفًا آخر.");
      } else if ([413, 415, 422].includes(error.status)) {
        setFeedback("رفض الخادم الملف. تأكد من نوعه وحجمه أو اختر ملفًا آخر.");
      } else {
        setFeedback("تعذّر إكمال الطلب الآن. حاول مرة أخرى.");
      }
    } finally {
      active.current = null;
      if (!signal.aborted) setLoading(false);
    }
  }

  return {
    allowed,
    unavailable: !apiRequest,
    fileName: file?.name ?? "",
    loading,
    feedback,
    accept,
    review,
    removeFile: () => {
      if (!active.current) {
        setFile(null);
        setFeedback("");
      }
    },
  };
}
