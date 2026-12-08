import Button from "../../../shared/components/Button.jsx";
import SkillExtractionPanel from "../../../shared/components/skills/SkillExtractionPanel.jsx";
import CvFilePicker from "./CvFilePicker.jsx";

export function LiveCvPicker({ upload }) {
  return (
    <>
      {upload.feedback && <p role="alert" className="small">{upload.feedback}</p>}
      {upload.checking && <p role="status" className="small">جاري التحقق من حالة السيرة الذاتية…</p>}
      {upload.unavailable && (
        <>
          <p role="alert" className="small">تعذّر التحقق من حالة السيرة الذاتية.</p>
          <Button small variant="secondary" onClick={() => void upload.retry()}>إعادة المحاولة</Button>
        </>
      )}
      {!upload.checking && !upload.unavailable && !upload.allowed && !upload.loading && (
        <p className="small">لا يمكن رفع سيرة أخرى أو رفع سيرة لحساب لم تُتحقق حالة سيرته.</p>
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
            empty="لا توجد مهارات مستخرجة بانتظار المراجعة. يمكنك المتابعة."
          />
        </>
      )}
    </>
  );
}
