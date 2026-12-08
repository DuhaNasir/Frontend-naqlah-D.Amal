import { useState } from "react";
import { App, Spin } from "antd";
import Button from "../../../shared/components/Button.jsx";
import { LiveCvPicker, LiveReviewFields } from "../../auth/components/LiveCvFields.jsx";
import { useLiveCvUpload } from "../../auth/hooks/useLiveCvUpload.js";
import { useLiveSkillReview } from "../../auth/hooks/useLiveSkillReview.js";
import ProfileChangeModal from "./ProfileChangeModal.jsx";
import WorkEditorSteps from "../../practical-work/components/WorkEditorSteps.jsx";

const steps = [{ title: "رفع السيرة الذاتية" }, { title: "مراجعة المهارات" }];
const stepLabels = steps.map(({ title }) => title);

export default function LiveProfileCvModal({ onClose, extraction }) {
  return extraction
    ? <Review extraction={extraction} onClose={onClose} />
    : <Upload onClose={onClose} />;
}

function Upload({ onClose }) {
  const [extraction, setExtraction] = useState(null);
  const upload = useLiveCvUpload(setExtraction);
  if (extraction) return <Review extraction={extraction} onClose={onClose} />;

  return (
    <ProfileChangeModal title="السيرة الذاتية" onCancel={onClose} footer={
      <>
        <Button variant="secondary" icon={false} onClick={onClose}>إلغاء</Button>
        <Button disabled={!upload.allowed || !upload.fileName} loading={upload.loading} onClick={upload.review}>
          مراجعة المهارات
        </Button>
      </>
    }>
      <WorkEditorSteps activeStep={1} labels={stepLabels} ariaLabel="خطوات السيرة الذاتية" />
      <div className="cv-upload-card"><LiveCvPicker upload={upload} /></div>
    </ProfileChangeModal>
  );
}

function Review({ extraction, onClose }) {
  const { message } = App.useApp();
  const candidateIds = extraction?.candidateIds ?? extraction?.candidates?.map(({ id }) => id) ?? [];
  const review = useLiveSkillReview({
    sourceId: extraction?.sourceId,
    candidateIds,
    onComplete: ({ saved }) => {
      message[saved ? "success" : "info"](saved
        ? "تم حفظ المهارات بنجاح."
        : "لا توجد مهارات جديدة لإضافتها.");
      onClose();
    },
  });

  return (
    <ProfileChangeModal title="السيرة الذاتية" onCancel={onClose} footer={
      <>
        <Button variant="secondary" icon={false} onClick={onClose}>إغلاق</Button>
        {review.skills.length > 0 && <Button icon="check" onClick={review.submit} loading={review.saving}
          disabled={review.loading || review.unavailable}>تأكيد وحفظ</Button>}
      </>
    }>
      <WorkEditorSteps activeStep={2} labels={stepLabels} ariaLabel="خطوات السيرة الذاتية" />
      {review.loading ? <div className="flex min-h-32 flex-col items-center justify-center gap-3" role="status"><Spin /><p className="small">جارٍ تحميل المهارات…</p></div>
        : review.skills.length === 0 && !review.unavailable
          ? <p className="small">لا توجد مهارات جديدة لإضافتها.</p>
          : <LiveReviewFields review={review} />}
    </ProfileChangeModal>
  );
}
