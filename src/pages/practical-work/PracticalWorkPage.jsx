import PageHeader from "../../shared/components/PageHeader.jsx";
import RegisteredWorks from "./components/RegisteredWorks.jsx";
import WorkEditorModal from "./components/WorkEditorModal.jsx";
import { usePracticalWork } from "./hooks/usePracticalWork.js";
import "./practical-work-page.css";

export default function PracticalWorkPage() {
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
    <div className="practical-work-page mx-auto max-w-[920px] pt-3 md:pt-4">
      <div className="mx-auto max-w-[40rem] text-balance">
        <PageHeader
          align="center"
          title="حوّل ما تعلمته إلى دليل عملي."
          subtitle="وثّق مشاريعك وأعمالك التطبيقية، وحدّد المفاهيم والتقنيات التي استخدمتها فيها."
        />
      </div>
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
    </div>
  );
}
