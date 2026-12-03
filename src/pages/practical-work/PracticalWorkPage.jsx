import PageHeader from "../../shared/components/PageHeader.jsx";
import RegisteredWorks from "./components/RegisteredWorks.jsx";
import WorkEditorModal from "./components/WorkEditorModal.jsx";
import { usePracticalWork } from "./hooks/usePracticalWork.js";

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
    <div className="practical-work-page contents max-md:[&_.page-heading]:mb-4 max-md:[&_.page-heading_h1]:text-2xl max-md:[&_.page-heading_h1]:leading-snug max-md:[&_.page-heading_p]:leading-normal">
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
