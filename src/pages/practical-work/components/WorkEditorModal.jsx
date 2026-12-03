import { useRef, useState } from "react";
import { Checkbox, Form, Input, Modal, Select } from "antd";
import Button from "../../../shared/components/Button.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import { skillKey } from "../../auth/services/demoExtraction.js";
import { englishConceptsPattern } from "../services/workService.js";

const workTypes = ["مشروع", "لاب", "واجب"].map((value) => ({ value, label: value }));
const conceptSeparator = /[,،;\n]/;

function loadConcepts(work) {
  const saved = work.concepts ?? (work.skills ?? []).join(", ");
  const concepts = new Map();
  for (const entry of saved.split(conceptSeparator)) {
    const name = entry.trim();
    const key = skillKey(name);
    if (name && !concepts.has(key)) concepts.set(key, name);
  }
  return [...concepts.values()];
}

function ConceptInput({ value = [], onChange, id, ...inputProps }) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const input = useRef(null);
  const errorId = `${id}_draft_error`;
  const describedBy = [inputProps["aria-describedby"], error && errorId]
    .filter(Boolean)
    .join(" ");

  const addConcept = () => {
    const name = draft.trim();
    input.current?.focus();
    if (!name) {
      setError("اكتب اسم المفهوم أو التقنية.");
      return;
    }
    if (!englishConceptsPattern.test(name)) {
      setError("يرجى كتابة أسماء المفاهيم والتقنيات باللغة الإنجليزية فقط.");
      return;
    }
    if (conceptSeparator.test(name)) {
      setError("أضف مفهومًا واحدًا في كل مرة.");
      return;
    }
    const key = skillKey(name);
    if (value.some((concept) => skillKey(concept) === key)) {
      setError("هذا المفهوم مضاف بالفعل.");
      return;
    }
    onChange([...value, name]);
    setDraft("");
    setError("");
  };

  return (
    <div>
      <div className="flex items-center gap-2">
        <Input
          {...inputProps}
          id={id}
          ref={input}
          className="min-w-0 flex-1"
          dir="auto"
          placeholder="أضف مفهومًا أو تقنية، مثل React"
          maxLength={500}
          value={draft}
          status={error ? "error" : undefined}
          aria-invalid={error ? true : inputProps["aria-invalid"]}
          aria-describedby={describedBy || undefined}
          onChange={(event) => {
            setDraft(event.target.value);
            setError("");
          }}
          onPressEnter={(event) => {
            event.preventDefault();
            addConcept();
          }}
        />
        <Button
          htmlType="button"
          variant="secondary"
          icon="plus"
          className="shrink-0 max-md:!min-h-11 max-md:!px-3 max-md:!py-2 max-md:[&_.button-content]:gap-1.5"
          onClick={addConcept}
        >
          إضافة
        </Button>
      </div>
      {error && <p className="small mt-1 !text-[var(--red)]" id={errorId} role="alert">{error}</p>}
      {value.length > 0 && (
        <ul className="chips mt-2">
          {value.map((name) => (
            <li key={skillKey(name)} className="badge max-w-full">
              <bdi dir="ltr" className="min-w-0 [overflow-wrap:anywhere]">{name}</bdi>
              <button
                type="button"
                aria-label={`إزالة ${name}`}
                className="shrink-0 rounded p-1 hover:bg-slate-200 max-md:flex max-md:size-7 max-md:items-center max-md:justify-center"
                onClick={() => onChange(value.filter((concept) => concept !== name))}
              >
                <Icon name="close" size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function WorkEditorModal({ open, editing, suggestedDetails, onClose, onSave }) {
  const initialConcepts = editing ? loadConcepts(editing) : [];
  const keepExistingConcepts = (concepts = []) => editing &&
    concepts.length === initialConcepts.length &&
    concepts.every((concept, index) => concept === initialConcepts[index]);

  return (
    <Modal
      title={editing ? "تعديل العمل التطبيقي" : "إضافة عمل تطبيقي"}
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      destroyOnHidden
      classNames={{
        root: "practical-work-modal",
        container: "max-md:!p-4",
        header: "max-md:pe-10",
        title: "max-md:text-lg max-md:leading-snug",
        close: "max-md:!size-11 max-md:!top-1 max-md:!end-1",
        body: "max-md:!max-h-[calc(100dvh-5rem)] max-md:overscroll-contain",
      }}
      styles={{ body: { maxHeight: "calc(100dvh - 120px)", overflowY: "auto" } }}
    >
      {!editing && (
        <p className="small mb-4 max-md:mb-3 max-md:text-sm max-md:leading-normal">
          أضف عملًا أنجزته، سواء كان لابًا أو واجبًا أو مشروعًا، واكتب أسماء المفاهيم والتقنيات التي استخدمتها باللغة الإنجليزية.
        </p>
      )}
      <Form
        key={editing?.id ?? suggestedDetails.title ?? "add"}
        className="[&_.ant-form-item]:mb-4 max-md:[&_.ant-form-item]:mb-3 max-md:[&_.ant-form-item-label]:!pb-1 max-md:[&_.ant-form-item-extra]:leading-normal max-md:[&_input.ant-input]:min-h-11 max-md:[&_input.ant-input]:text-base max-md:[&_.ant-select]:h-11 max-md:[&_.ant-select]:min-h-11"
        layout="vertical"
        onFinish={({ concepts, ...values }) => {
          onSave(keepExistingConcepts(concepts)
            ? values
            : { ...values, concepts: concepts.join(", ") });
        }}
        initialValues={editing
          ? {
              title: editing.title,
              type: editing.type,
              concepts: initialConcepts,
            }
          : {
              ...suggestedDetails,
              type: suggestedDetails.title ? "مشروع" : undefined,
            }}
        requiredMark={false}
      >
        {!editing && suggestedDetails.linkActivity && (
          <Form.Item name="linkActivity" valuePropName="checked">
            <Checkbox>تسجيل هذا العمل كتطبيق لنشاط الخطة الحالي.</Checkbox>
          </Form.Item>
        )}
        <Form.Item
          name="title"
          label="عنوان العمل"
          rules={[
            { required: true, whitespace: true, message: "اكتب عنوان العمل." },
          ]}
        >
          <Input placeholder="مثل: تطبيق لإدارة المهام" maxLength={120} />
        </Form.Item>
        <Form.Item
          name="type"
          label="نوع العمل"
          rules={[{ required: true, message: "اختر نوع العمل." }]}
        >
          <Select options={workTypes} />
        </Form.Item>
        <Form.Item
          name="concepts"
          label="المفاهيم والتقنيات التي طبقتها"
          extra="أضف المفاهيم والتقنيات التي استخدمتها واحدًا تلو الآخر، باللغة الإنجليزية فقط."
          rules={[{
            required: true,
            validator: async (_, concepts) => {
              if (keepExistingConcepts(concepts)) return;
              if (!concepts?.some((name) => englishConceptsPattern.test(name))) {
                throw new Error("أضف مفهومًا أو تقنية واحدة على الأقل.");
              }
            },
          }]}
        >
          <ConceptInput />
        </Form.Item>
        <Button htmlType="submit" className="full max-md:!min-h-11 max-md:!py-2">
          {editing ? "حفظ التعديلات" : "حفظ العمل"}
        </Button>
      </Form>
    </Modal>
  );
}
