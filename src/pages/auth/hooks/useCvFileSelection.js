import { useEffect, useRef, useState } from "react";
import { App, Upload } from "antd";
import { sampleSkills } from "../services/demoExtraction.js";

export function useCvFileSelection(onFileChange, onReview) {
  const [loading, setLoading] = useState(false);
  const reviewTimer = useRef(null);
  const { message } = App.useApp();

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
    cancelReview();
    onFileChange(file.name);
    message.info("تم اختيار الملف محليًا؛ لم يُرفع إلى خادم.");
    return false;
  };

  const review = () => {
    cancelReview();
    setLoading(true);
    reviewTimer.current = window.setTimeout(() => {
      setLoading(false);
      onReview(sampleSkills);
    }, 450);
  };

  return { loading, accept, review, cancelReview };
}
