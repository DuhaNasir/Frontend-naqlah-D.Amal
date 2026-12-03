import { useEffect, useRef, useState } from "react";
import { App, Upload } from "antd";
import { useNavigate } from "react-router-dom";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { prepareCvReview, sampleSkills } from "../services/demoExtraction.js";
import { prepareManualReview } from "../services/skillReviewService.js";

export function useCvUpload() {
  const { state, patch } = useNaqlah();
  const [loading, setLoading] = useState(false);
  const reviewTimer = useRef(null);
  const { message } = App.useApp();
  const navigate = useNavigate();

  useEffect(() => () => window.clearTimeout(reviewTimer.current), []);

  const cancelReview = () => {
    window.clearTimeout(reviewTimer.current);
    setLoading(false);
  };

  const accept = (file) => {
    if (file.size > 25 * 1024 * 1024) {
      message.error("اختر ملفًا أصغر من 25 MB لتجربة الخطوة.");
      return Upload.LIST_IGNORE;
    }
    patch({ cv: file.name });
    message.info("تم اختيار الملف محليًا؛ لم يُرفع إلى خادم.");
    return false;
  };

  const selectDemo = () => {
    cancelReview();
    patch({ cv: "سيرة تجريبية · Naqlah" });
  };

  const removeFile = () => {
    cancelReview();
    patch({ cv: "" });
  };

  const review = () => {
    setLoading(true);
    reviewTimer.current = window.setTimeout(() => {
      patch((previous) => prepareCvReview(previous, sampleSkills));
      navigate("/onboarding/skills");
    }, 450);
  };

  const skip = () => {
    cancelReview();
    patch(prepareManualReview(state));
    navigate("/onboarding/skills");
  };

  return {
    fileName: state.cv,
    backTo: state.onboarding ? "/auth" : "/profile",
    loading,
    accept,
    selectDemo,
    removeFile,
    review,
    skip,
    cancelReview,
  };
}
