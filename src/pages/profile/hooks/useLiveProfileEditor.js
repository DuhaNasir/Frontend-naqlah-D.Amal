import { useEffect, useRef, useState } from "react";
import { App } from "antd";
import { useQueryClient } from "@tanstack/react-query";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { liveUserQueryKey } from "../../auth/services/liveSession.js";
import { cancelledRequest } from "../../../shared/api/apiClient.js";
import { profileChanges, profileQuery, saveProfileChanges, syncAuthenticatedProfile } from "../api/profileApi.js";
import { validateProfileAvatar } from "../services/validateProfileAvatar.js";

const validationFields = {
  full_name: ["name", "أدخل اسمًا صالحًا لا يتجاوز 255 حرفًا."],
  email: ["email", "أدخل بريدًا إلكترونيًا صالحًا لا يتجاوز 255 حرفًا."],
  academic_major: ["major", "اختر تخصصًا صالحًا أو اتركه فارغًا."],
};

export function profileFormValues({ name, email, major }) {
  return { name, email, major: major || null };
}

export function useLiveProfileEditor(form) {
  const { apiRequest, studentQueryKey, profile } = useNaqlah();
  const { message } = App.useApp();
  const client = useQueryClient();
  const baseline = useRef(null);
  const selection = useRef(null);
  const selectionVersion = useRef(0);
  const active = useRef(null);
  const [preview, setPreview] = useState(null);
  const [validating, setValidating] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => () => {
    selectionVersion.current += 1;
    active.current?.abort();
    if (selection.current) URL.revokeObjectURL(selection.current.url);
  }, []);

  function clearAvatar() {
    selectionVersion.current += 1;
    if (selection.current) URL.revokeObjectURL(selection.current.url);
    selection.current = null;
    setPreview(null);
    setValidating(false);
  }

  async function selectAvatar(file) {
    const version = ++selectionVersion.current;
    setValidating(true);
    const validation = await validateProfileAvatar(file);
    if (version !== selectionVersion.current) return;
    setValidating(false);
    if (validation) {
      message.error(validation);
      return;
    }

    clearAvatar();
    const url = URL.createObjectURL(file);
    selection.current = { file, url };
    setPreview(url);
  }

  function begin() {
    baseline.current = profile.data;
    form.setFieldsValue(profileFormValues(profile.data));
  }

  function showSaveError({ error, operation, detailsSaved }) {
    if (error.status === 401) return;
    if (operation === "avatar") {
      message.error(detailsSaved
        ? "حُفظت معلوماتك الشخصية، لكن تعذّر رفع الصورة. أعد محاولة رفعها."
        : "تعذّر رفع الصورة. حاول مرة أخرى.");
      return;
    }
    if (error.status === 422) {
      const fields = (error.fields ?? []).filter((field) => Object.hasOwn(validationFields, field));
      if (fields.length) {
        form.setFields(fields.map((field) => {
          const [name, fallback] = validationFields[field];
          const text = field === "email" && error.code === "duplicateEmail"
            ? "هذا البريد الإلكتروني مستخدم بالفعل."
            : fallback;
          return { name, errors: [text] };
        }));
        return;
      }
    }
    message.error("تعذّر حفظ المعلومات الشخصية. حاول مرة أخرى.");
  }

  async function save(values, onComplete) {
    if (active.current || validating || !baseline.current || !profile.data || !apiRequest) return;
    const controller = new AbortController();
    const { signal } = controller;
    active.current = controller;
    setSaving(true);

    try {
      const query = profileQuery(studentQueryKey, apiRequest, profile.data.id);
      const current = client.getQueryData(query.queryKey) ?? profile.data;
      const result = await saveProfileChanges({
        request: apiRequest,
        profile: current,
        changes: profileChanges(values, baseline.current),
        file: selection.current?.file,
        signal,
        onSaved: async (updated, operation) => {
          await Promise.all([
            client.cancelQueries({ queryKey: query.queryKey, exact: true }),
            client.cancelQueries({ queryKey: liveUserQueryKey(studentQueryKey), exact: true }),
          ]);
          signal.throwIfAborted();
          if (!syncAuthenticatedProfile(client, studentQueryKey, updated)) {
            throw cancelledRequest();
          }
          client.setQueryData(query.queryKey, updated);
          if (operation === "details") {
            baseline.current = updated;
            form.setFieldsValue(profileFormValues(updated));
          } else {
            clearAvatar();
          }
        },
      });
      signal.throwIfAborted();
      if (result.error) {
        showSaveError(result);
        return;
      }

      if (result.avatarSaved) {
        try {
          await client.invalidateQueries({ queryKey: query.queryKey, exact: true }, { throwOnError: true });
        } catch {
          if (!signal.aborted && client.getQueryData(query.queryKey)) {
            message.warning("حُفظت الصورة، لكن تعذّر إعادة تحميل الملف الشخصي.");
            onComplete();
          }
          return;
        }
      }
      signal.throwIfAborted();
      if (result.detailsSaved || result.avatarSaved) message.success("حُفظت تغييرات ملفك الشخصي.");
      onComplete();
    } catch (error) {
      if (!signal.aborted && error.name !== "AbortError") {
        message.error("تعذّر حفظ الملف الشخصي. حاول مرة أخرى.");
      }
    } finally {
      active.current = null;
      if (!signal.aborted) setSaving(false);
    }
  }

  return { begin, clearAvatar, selectAvatar, preview, validating, saving, save };
}
