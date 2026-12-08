import { useState } from "react";
import Button from "../../../shared/components/Button.jsx";
import { candidateChoices, workCandidates } from "../services/livePracticalWork.js";
import { workReviewChips } from "../services/workReviewChips.js";
import WorkConceptChips from "./WorkConceptChips.jsx";
import WorkEditorSteps from "./WorkEditorSteps.jsx";

export default function WorkEditorReview({ review }) {
  const [removed, setRemoved] = useState(() => new Set());
  const { needsExtraction, extractionComplete, busy } = review;
  const work = review.detail.data;
  const candidates = workCandidates(review.candidates.data ?? [], review.reviewId);
  const pending = candidates.filter(({ status }) => status === "pending");
  const kept = pending.filter(({ id }) => !removed.has(id));
  const canExtract = Boolean(work?.concepts.length) &&
    (needsExtraction || (!candidates.length && !extractionComplete));
  const unavailable = review.detail.isError || review.candidates.isError;
  const ready = work && review.candidates.isSuccess && !unavailable;
  const chips = workReviewChips(work?.concepts ?? [], canExtract ? [] : candidates, review.confirmedSkills, removed);

  function removePending(id) {
    const chip = chips.find((item) => item.id === id);
    if (chip?.pendingIds.length) {
      setRemoved((previous) => new Set([...previous, ...chip.pendingIds]));
    }
  }

  return (
    <>
      <WorkEditorSteps activeStep={2} />
      <div className="work-editor-section">
        <h3 className="work-editor-section-title">المفاهيم والتقنيات التي طبقتها</h3>
        <p className="small">حُفظ العمل. يمكنك إنهاء مراجعة المهارات هنا أو العودة إليها لاحقًا.</p>
        {work && <p className="small work-review-title" dir="auto">{work.title}</p>}
        {(busy || review.detail.isPending || review.candidates.isPending) && (
          <p role="status" className="small">جاري تحديث العمل والمهارات…</p>
        )}
        {review.reviewError && <p role="alert" className="small">{review.reviewError}</p>}
        {unavailable && (
          <div role="alert">
            <p className="small">تعذّر تحميل العمل أو مهاراته.</p>
            <Button small variant="secondary" icon={false} disabled={busy}
              onClick={() => void Promise.all([review.detail.refetch(), review.candidates.refetch()])}>
              إعادة المحاولة
            </Button>
          </div>
        )}
        {ready && (
          <>
            {!canExtract && pending.length > 0 && (
              <p className="small">أزل المهارات المرشحة التي لا تريد تأكيدها. لا تتغير مفاهيم العمل المحفوظة.</p>
            )}
            <WorkConceptChips
              items={chips}
              disabled={busy}
              onRemove={removePending}
            />
            {!canExtract && kept.length === 0 && (
              <p className="small">
                {pending.length
                  ? "أزلت جميع المهارات المرشحة. ستُرفض عند التأكيد."
                  : "لا توجد مهارات جديدة بانتظار المراجعة."}
              </p>
            )}
          </>
        )}
      </div>
      <div className="work-editor-actions">
        <Button variant="secondary" icon={false} disabled={busy} onClick={review.closeReview}>
          {ready && !canExtract && !pending.length && !review.reviewError ? "إنهاء" : "إغلاق"}
        </Button>
        {ready && canExtract && (
          <Button icon={false} loading={busy} onClick={() => review.retryExtraction(work)}>
            إعادة محاولة الاستخراج
          </Button>
        )}
        {ready && !canExtract && (pending.length > 0 || review.reviewError) && (
          <Button icon="check" loading={busy}
            onClick={() => review.decisions(candidateChoices(pending, removed))}>
            {pending.length > 0 ? "تأكيد المهارات وحفظ العمل" : "تحديث المهارات"}
          </Button>
        )}
      </div>
    </>
  );
}
