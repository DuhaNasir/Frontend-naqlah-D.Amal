import { useEffect, useRef, useState } from "react";
import { App, Upload } from "antd";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { candidatesQuery, confirmedSkillsQuery, extractCv, getCandidates } from "../api/liveCvApi.js";
import { canUploadFirstCv, claimFirstCvUpload, cvUploadStatus, markCvUpload, validateCvFile } from "../services/liveCvEligibility.js";
import { invalidateConfirmedSkillQueries } from "../../../shared/api/confirmedSkillCache.js";

export function useLiveCvUpload(onReview) {
  const { apiRequest, studentQueryKey, studentId, patch } = useNaqlah();
  const { message } = App.useApp();
  const client = useQueryClient();
  const options = candidatesQuery(studentQueryKey, apiRequest);
  const candidates = useQuery(options);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const active = useRef(null);
  useEffect(() => () => active.current?.abort(), []);

  const status = cvUploadStatus(studentId);
  const allowed = Boolean(apiRequest && candidates.isSuccess && canUploadFirstCv(status, candidates.data));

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
    let sending = false;
    try {
      const current = await getCandidates(apiRequest, signal);
      signal.throwIfAborted();
      client.setQueryData(options.queryKey, current);
      const claim = await claimFirstCvUpload(studentId, current, signal);
      if (claim === "blocked") {
        setFeedback("لا يمكن رفع سيرة جديدة قبل التحقق من حالة السيرة الحالية.");
        return;
      }
      if (claim === "storage-error") {
        setFeedback("تعذّر حفظ حالة الرفع الآمن في هذا المتصفح. حاول مرة أخرى.");
        return;
      }

      sending = true;
      const extracted = await extractCv(apiRequest, file, signal);
      signal.throwIfAborted();
      markCvUpload(studentId, "uploaded");
      patch({ cv: file.name });
      await client.cancelQueries({ queryKey: options.queryKey, exact: true });
      if (signal.aborted) return;
      client.setQueryData(options.queryKey, [...current, ...extracted.candidates]);
      void client.invalidateQueries({ queryKey: options.queryKey, exact: true, refetchType: "none" });
      void invalidateConfirmedSkillQueries(client, studentQueryKey, apiRequest);
      setFile(null);
      onReview(extracted);
    } catch (error) {
      const refused = [401, 413, 415, 422, 429].includes(error.status);
      if (sending && refused) markCvUpload(studentId, null);
      if (signal.aborted || error.name === "AbortError" || error.status === 401) return;

      if (sending && !refused) {
        void client.invalidateQueries({ queryKey: options.queryKey, exact: true });
        setFeedback("تعذّر التأكد من نتيجة الرفع. راجع المهارات المستخرجة قبل المتابعة.");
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
    checking: candidates.isPending,
    unavailable: candidates.isError,
    retry: candidates.refetch,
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
