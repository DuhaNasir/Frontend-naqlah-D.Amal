import { useState } from "react";
import { Steps } from "antd";
import Button from "../../../shared/components/Button.jsx";
import { LiveCvPicker, LiveReviewFields } from "../../auth/components/LiveCvFields.jsx";
import { useLiveCvUpload } from "../../auth/hooks/useLiveCvUpload.js";
import { useLiveSkillReview } from "../../auth/hooks/useLiveSkillReview.js";
import ProfileChangeModal from "./ProfileChangeModal.jsx";

const steps = [{ title: "رفع السيرة الذاتية" }, { title: "مراجعة المهارات" }];

export default function LiveProfileCvModal({ onClose, resume = false }) {
  return resume ? <Review onClose={onClose} /> : <Upload onClose={onClose} />;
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
      <Steps size="small" responsive={false} current={0} className="mb-4" items={steps} />
      <div className="cv-upload-card"><LiveCvPicker upload={upload} /></div>
    </ProfileChangeModal>
  );
}

function Review({ extraction, onClose }) {
  const review = useLiveSkillReview({
    sourceId: extraction?.sourceId,
    candidateIds: extraction?.candidates.map(({ id }) => id),
    onComplete: onClose,
  });

  return (
    <ProfileChangeModal title="السيرة الذاتية" onCancel={onClose} footer={
      <>
        <Button variant="secondary" icon={false} onClick={onClose}>إغلاق</Button>
        <Button icon="check" onClick={review.submit} loading={review.saving}
          disabled={review.loading || review.unavailable}>
          تأكيد وحفظ
        </Button>
      </>
    }>
      <Steps size="small" responsive={false} current={1} className="mb-4" items={steps} />
      <LiveReviewFields review={review} />
    </ProfileChangeModal>
  );
}
