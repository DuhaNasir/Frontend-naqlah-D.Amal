import Button from "../../shared/components/Button.jsx";
import { mockAuthEnabled } from "../auth/services/authMode.js";
import { useLivePracticalWork } from "./hooks/useLivePracticalWork.js";
import PageHeader from "../../shared/components/PageHeader.jsx";
import RegisteredWorks from "./components/RegisteredWorks.jsx";
import WorkEditorModal from "./components/WorkEditorModal.jsx";
import { usePracticalWork } from "./hooks/usePracticalWork.js";
import "./practical-work-page.css";

export default function PracticalWorkPage() {
  return mockAuthEnabled ? <MockPracticalWork /> : <LivePracticalWork />;
}

function LivePracticalWork() {
  const live = useLivePracticalWork();
  return (
    <WorkPageFrame>
      {live.createBlocked && (
        <p role="alert" className="small mb-3">
          لم نتمكن من التحقق من اكتمال إضافة العمل السابقة. راجع قائمة الأعمال قبل محاولة الإضافة مرة أخرى.
        </p>
      )}
      {live.error && !live.editorOpen && <p role="alert" className="small">{live.error}</p>}
      {live.list.isPending && <p role="status">جارٍ تحميل الأعمال التطبيقية…</p>}
      {(live.list.isError || live.candidates.isError) && (
        <>
          <p role="alert">تعذّر عرض الأعمال أو المهارات. حاول مرة أخرى.</p>
          <Button small variant="secondary"
            onClick={() => void Promise.all([live.list.refetch(), live.candidates.refetch()])}>
            إعادة المحاولة
          </Button>
        </>
      )}
      {live.list.data && (
        <RegisteredWorks
          works={live.works}
          onAdd={live.createBlocked ? undefined : live.openAdd}
          onEdit={live.openEdit} onRemove={live.remove} onResumeReview={live.resumeReview}
          deleting={live.deleting} busy={live.busy}
        />
      )}
      <WorkEditorModal
        live open={live.editorOpen} editing={live.editing}
        roadmapSkill={live.roadmapSkill}
        suggestedDetails={live.suggestedDetails}
        onClose={live.closeEditor} onSave={live.save}
        busy={live.busy} error={live.error}
        review={live.reviewId ? live : undefined}
      />
    </WorkPageFrame>
  );
}

function MockPracticalWork() {
  const {
    works,
    confirmed,
    editorOpen,
    editing,
    suggestedDetails,
    openAdd,
    openEdit,
    closeEditor,
    save,
    remove,
  } = usePracticalWork();

  return (
    <WorkPageFrame>
      <RegisteredWorks
        works={works}
        confirmed={confirmed}
        onAdd={openAdd}
        onEdit={openEdit}
        onRemove={remove}
      />
      <WorkEditorModal
        open={editorOpen}
        editing={editing}
        suggestedDetails={suggestedDetails}
        onClose={closeEditor}
        onSave={save}
      />
    </WorkPageFrame>
  );
}

function WorkPageFrame({ children }) {
  return (
    <div className="practical-work-page mx-auto max-w-[920px] pt-3 md:pt-4">
      <div className="mx-auto max-w-[40rem] text-balance">
        <PageHeader
          align="center"
          title="أضف أعمالك التطبيقية إلى ملفك المهاري."
          subtitle="وثّق مشاريعك والمهارات التي استخدمتها في كل عمل."
        />
      </div>
      {children}
    </div>
  );
}
