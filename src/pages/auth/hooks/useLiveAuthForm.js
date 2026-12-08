import { useEffect, useRef, useState } from "react";
import { authApi } from "../api/authApi.js";
import { recordCvRegistration } from "../services/liveCvEligibility.js";

const validationFields = {
  full_name: ["name", "راجع الاسم وحاول مرة أخرى."],
  email: ["email", "هذا البريد الإلكتروني غير متاح أو غير صالح."],
  password: ["password", "راجع كلمة المرور وحاول مرة أخرى."],
  password_confirmation: ["passwordConfirmation", "تأكد من تطابق كلمتي المرور."],
  academic_major: ["major", "راجع التخصص وحاول مرة أخرى."],
};

export function useLiveAuthForm(signup, form, startLiveSession, navigate) {
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const inFlight = useRef(null);
  useEffect(() => () => inFlight.current?.abort(), []);

  function reset() {
    inFlight.current?.abort();
    inFlight.current = null;
    setSubmitting(false);
    setFeedback(null);
    form.resetFields();
  }

  async function submit(values) {
    if (inFlight.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    inFlight.current = controller;
    setSubmitting(true);
    setFeedback(null);
    try {
      const credentials = { email: values.email.trim(), password: values.password };
      const result = signup
        ? await authApi.register({
            ...credentials,
            name: values.name.trim(),
            passwordConfirmation: values.passwordConfirmation,
            major: values.major,
          }, { signal })
        : await authApi.login(credentials, { signal });
      if (signal.aborted) return;
      startLiveSession(result);
      recordCvRegistration(result.user.id, signup);
      form.resetFields(["password", "passwordConfirmation"]);
      navigate(signup ? "/onboarding/cv" : "/dashboard", { replace: true });
    } catch (error) {
      if (signal.aborted) return;
      if (error.code === "credentials") {
        form.setFields([{ name: "email", errors: ["البريد الإلكتروني أو كلمة المرور غير صحيحة."] }]);
      } else if (error.code === "duplicateEmail") {
        form.setFields([{ name: "email", errors: ["هذا البريد الإلكتروني مسجّل بالفعل."] }]);
      } else if (error.code === "validation" && error.fields.length) {
        form.setFields(error.fields.map((field) => {
          const [name, text] = validationFields[field];
          return { name, errors: [text] };
        }));
      } else {
        setFeedback(error.code === "network"
          ? "تعذّر الاتصال بالخادم. تحقّق من اتصالك وحاول مرة أخرى."
          : "تعذّر إكمال الطلب. حاول مرة أخرى.");
      }
    } finally {
      if (inFlight.current === controller) {
        inFlight.current = null;
        if (!signal.aborted) setSubmitting(false);
      }
    }
  }

  return { submit, reset, submitting, feedback };
}
