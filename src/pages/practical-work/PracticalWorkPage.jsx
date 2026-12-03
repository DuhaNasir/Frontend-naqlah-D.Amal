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
    <div className="practical-work-page">
      <PageHeader
        title="حوّل ما تعلمته إلى دليل عملي."
        subtitle="وثّق أعمالك التطبيقية، مثل اللابات والواجبات والمشاريع، وأضف المفاهيم والتقنيات التي استخدمتها في كل عمل."
      />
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
