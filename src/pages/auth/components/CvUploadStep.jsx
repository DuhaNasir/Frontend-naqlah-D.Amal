import { Upload } from "antd";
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
          {fileName ? (
            <div className="cv-file">
              <Icon name="file" size={30} />
              <div>
                <strong dir="auto">{fileName}</strong>
                <p className="small">جاهزة لتجربة مراجعة المهارات</p>
              </div>
              <button
                className="icon-btn shrink-0"
                style={{ marginInlineStart: "auto" }}
                onClick={removeFile}
                aria-label="إزالة السيرة"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          ) : (
            <Upload.Dragger
              beforeUpload={accept}
              showUploadList={false}
              multiple={false}
              className="cv-dragger"
            >
              <span className="upload-icon">
                <Icon name="upload" size={28} />
              </span>
              <h3>اسحب سيرتك هنا أو اختر ملفًا</h3>
              <p className="small mt-1">
                ارفق سيرتك الذاتية باللغة الأنجليزية
              </p>
              <span className="btn primary mt-3">
                اختيار سيرة ذاتية <Icon name="plus" size={16} />
              </span>
            </Upload.Dragger>
          )}
          <p className="small muted mt-3">
            سنقرأ من سيرتك الذاتية الأقسام التالية: المهارات التقنية، المشاريع،
            والخبرات.
          </p>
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
