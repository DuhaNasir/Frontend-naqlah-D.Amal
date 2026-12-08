import { useNavigate } from "react-router-dom";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { mockAuthEnabled } from "../services/authMode.js";
import { useLiveCvUpload } from "../hooks/useLiveCvUpload.js";
import { LiveCvPicker } from "./LiveCvFields.jsx";
import CvFilePicker from "./CvFilePicker.jsx";
import Button from "../../../shared/components/Button.jsx";
import { useCvUpload } from "../hooks/useCvUpload.js";
import OnboardingFrame from "./OnboardingFrame.jsx";

export default function CvUploadStep() {
  return mockAuthEnabled ? <MockCvUploadStep /> : <LiveCvUploadStep />;
}

function LiveCvUploadStep() {
  const { state, studentId } = useNaqlah();
  const navigate = useNavigate();
  const upload = useLiveCvUpload(({ sourceId, candidates }) => {
    navigate("/onboarding/skills", {
      state: { studentId, sourceId, candidateIds: candidates.map(({ id }) => id) },
    });
  });
  const skip = () => navigate("/onboarding/skills");

  return (
    <CvUploadFrame>
      <LiveCvPicker upload={upload} />
      <div className="spread mt-3 wrap">
        <button type="button" className="text-link min-h-11 md:min-h-0"
          disabled={upload.loading} onClick={skip}>
          {upload.allowed ? "تخطي رفع السيرة الذاتية" : "المتابعة إلى مراجعة المهارات"}
        </button>
      </div>
      <div className="actions">
        <Button to={state.onboarding ? "/auth" : "/profile"} variant="ghost" icon={false}>رجوع</Button>
        {(upload.allowed || upload.loading) && (
          <Button onClick={upload.review} disabled={!upload.fileName} loading={upload.loading}>
            مراجعة المهارات
          </Button>
        )}
      </div>
    </CvUploadFrame>
  );
}

function MockCvUploadStep() {
  const { fileName, backTo, loading, accept, removeFile, review, skip, cancelReview } =
    useCvUpload();

  return (
    <CvUploadFrame>
      <CvFilePicker fileName={fileName} accept={accept} removeFile={removeFile} />
      <div className="spread mt-3 wrap">
        <button
          className="text-link min-h-11 md:min-h-0"
          onClick={skip}
        >
          لا أملك سيرة ذاتية، سأضيف مهاراتي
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
    </CvUploadFrame>
  );
}

function CvUploadFrame({ children }) {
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
          {children}
        </section>
      </div>
    </OnboardingFrame>
  );
}
