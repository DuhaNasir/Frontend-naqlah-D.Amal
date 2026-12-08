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
          تعذّر التأكد من نتيجة حفظ سابق أو الوصول إلى تخزين المتصفح. راجع الأعمال المسجلة قبل إنشاء عمل آخر.
        </p>
      )}
      {live.error && !live.editorOpen && <p role="alert" className="small">{live.error}</p>}
      {live.list.isPending && <p role="status">جاري تحميل الأعمال…</p>}
      {(live.list.isError || live.candidates.isError) && (
        <>
          <p role="alert">تعذّر تحميل الأعمال أو مهاراتها.</p>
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
          title="حوّل ما تعلمته إلى دليل عملي."
          subtitle="وثّق مشاريعك وأعمالك التطبيقية، وحدّد المفاهيم والتقنيات التي استخدمتها فيها."
        />
      </div>
      {children}
    </div>
  );
}
