import { useState } from "react";
import Button from "../../../shared/components/Button.jsx";
import { candidateChoices, roadmapSkillCandidates, workCandidates } from "../services/livePracticalWork.js";
import { workReviewChips } from "../services/workReviewChips.js";
import WorkConceptChips from "./WorkConceptChips.jsx";
import { Spin } from "antd";
import { skillKey } from "../../auth/services/demoExtraction.js";

export default function WorkEditorReview({ review, roadmapSkill }) {
  const [removed, setRemoved] = useState(() => new Set());
  const { needsExtraction, extractionComplete, busy } = review;
  const work = review.detail.data;
  const allCandidates = workCandidates(review.candidates.data ?? [], review.reviewId);
  const candidates = roadmapSkill
    ? roadmapSkillCandidates(allCandidates, review.reviewId, roadmapSkill)
    : allCandidates;
  const pending = candidates.filter(({ status }) => status === "pending");
  const kept = pending.filter(({ id }) => !removed.has(id));
  const canExtract = Boolean(work?.concepts.length) &&
    (needsExtraction || (!candidates.length && !extractionComplete));
  const unavailable = review.detail.isError || review.candidates.isError;
  const ready = work && review.candidates.isSuccess && !unavailable;
  const concepts = roadmapSkill
    ? (work?.concepts ?? []).filter((name) => skillKey(name) === skillKey(roadmapSkill))
    : work?.concepts ?? [];
  const chips = workReviewChips(concepts, canExtract ? [] : candidates, review.confirmedSkills, removed);

  function removePending(id) {
    const chip = chips.find((item) => item.id === id);
    if (chip?.pendingIds.length) {
      setRemoved((previous) => new Set([...previous, ...chip.pendingIds]));
    }
  }

  if (busy) return <div className="work-verification-loading" role="status">
    <Spin size="large" />
    <p>جارٍ التحقق من المهارات التي أضفتها...</p>
  </div>;

  return (
    <>
      <div className="work-review-content">
        {(busy || review.detail.isPending || review.candidates.isPending) && (
          <p role="status" className="small">جارٍ تحميل العمل والمهارات…</p>
        )}
        {review.reviewError && <p role="alert" className="small">{review.reviewError}</p>}
        {unavailable && (
          <div role="alert">
            <p className="small">تعذّر عرض العمل أو المهارات. حاول مرة أخرى.</p>
            <Button small variant="secondary" icon={false} disabled={busy}
              onClick={() => void Promise.all([review.detail.refetch(), review.candidates.refetch()])}>
              إعادة المحاولة
            </Button>
          </div>
        )}
        {ready && (
          <>
            <WorkConceptChips
              items={chips}
              disabled={busy}
              onRemove={removePending}
            />
            {!canExtract && kept.length === 0 && (
              <p className="small">
                {roadmapSkill && candidates.length === 0
                  ? `لم يظهر اقتراح مطابق لمهارة ${roadmapSkill} من الخادم. لم يتم تأكيد مهارة أخرى.`
                  : pending.length
                  ? "أزلت كل المهارات المقترحة. احفظ اختياراتك لاستبعادها."
                  : "لا توجد مهارات جديدة بانتظار المراجعة."}
              </p>
            )}
          </>
        )}
      </div>
      <div className="work-editor-actions">
        <Button small variant="secondary" icon={false} disabled={busy} onClick={review.closeReview}>
          لاحقًا
        </Button>
        {ready && canExtract && (
          <Button small icon={false} loading={busy} onClick={() => review.retryExtraction(work)}>
            إعادة المحاولة
          </Button>
        )}
        {ready && !canExtract && (pending.length > 0 || review.reviewError) && (
          <Button small icon="check" loading={busy}
            onClick={() => review.decisions(candidateChoices(pending, removed))}>
            {pending.length > 0 ? "حفظ المهارات" : "إعادة المحاولة"}
          </Button>
        )}
      </div>
    </>
  );
}
