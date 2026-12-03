import CvFilePicker from "./CvFilePicker.jsx";
import Button from "../../../shared/components/Button.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import { useCvUpload } from "../hooks/useCvUpload.js";
import OnboardingFrame from "./OnboardingFrame.jsx";

export default function CvUploadStep() {
  const { fileName, backTo, loading, accept, selectDemo, removeFile, review, skip, cancelReview } =
    useCvUpload();

  return (
    <OnboardingFrame
      step={2}
      title="لنبدأ بما تعرفه بالفعل."
      subtitle="سيرتك الذاتية هي أسرع نقطة بداية لبناء ملف مهاراتك."
    >
      <div className="mx-auto w-full max-w-[620px]">
        <section className="card cv-upload-card">
          <div className="mb-4">
            <h2>أضف سيرتك الذاتية</h2>
          </div>
          <CvFilePicker fileName={fileName} accept={accept} removeFile={removeFile} />
          <div className="spread mt-3 wrap">
            <button
              type="button"
              className="text-link min-h-11 md:min-h-0"
              onClick={selectDemo}
            >
              <Icon name="file" size={15} />
              استخدام سيرة تجريبية
            </button>
            <button
              className="text-link min-h-11 md:min-h-0"
              onClick={skip}
            >
              لا أملك CV، سأضيف مهاراتي
            </button>
          </div>
          <div className="actions">
            <Button
              to={backTo}
              variant="ghost"
              icon={false}
              onClick={cancelReview}
            >
              رجوع
            </Button>
            <Button onClick={review} disabled={!fileName} loading={loading}>
              مراجعة المهارات
            </Button>
          </div>
        </section>
      </div>
    </OnboardingFrame>
  );
}
