import Button from "../../../shared/components/Button.jsx";
import SkillExtractionPanel from "../../../shared/components/skills/SkillExtractionPanel.jsx";
import CvFilePicker from "./CvFilePicker.jsx";

export function LiveCvPicker({ upload }) {
  return (
    <>
      {upload.feedback && <p role="alert" className="small">{upload.feedback}</p>}
      {upload.unavailable && (
        <p role="alert" className="small">تعذّر الاتصال بالخادم. تحقّق من تسجيل الدخول وحاول مرة أخرى.</p>
      )}
      {(upload.allowed || upload.loading) && (
        <CvFilePicker live disabled={upload.loading}
          fileName={upload.fileName} accept={upload.accept} removeFile={upload.removeFile} />
      )}
    </>
  );
}

export function LiveReviewFields({ review }) {
  if (review.loading) return <p role="status" className="small">جاري تحميل المهارات…</p>;
  return (
    <>
      {review.feedback && <p role="alert" className="small">{review.feedback}</p>}
      {review.unavailable ? (
        <>
          <p role="alert" className="small">تعذّر تحميل المهارات.</p>
          <Button small variant="secondary" onClick={() => void review.retry()}>إعادة المحاولة</Button>
        </>
      ) : (
        <>
          {review.skills.length > 0 && (
            <p className="small mb-3">عند الحفظ ستُؤكّد المهارات المحددة وتُرفض المهارات غير المحددة.</p>
          )}
          <SkillExtractionPanel
            skills={review.skills}
            selected={review.selected}
            onChange={review.changeSelection}
            disabled={review.saving}
            checkboxAtEnd
            empty="لا توجد مهارات جديدة لإضافتها."
          />
        </>
      )}
    </>
  );
}
