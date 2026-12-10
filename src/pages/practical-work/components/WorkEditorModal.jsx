import { useRef, useState } from "react";
import { Checkbox, Form, Input, Modal, Select } from "antd";
import Button from "../../../shared/components/Button.jsx";
import SkillItem from "../../../shared/components/skills/SkillItem.jsx";
import { SkillEntry, SkillEntryInput } from "../../../shared/components/skills/SkillEntry.jsx";
import { skillKey } from "../../auth/services/demoExtraction.js";
import { associatedWorkSkills, conceptDraftError, conceptEntryError, workEditorFields, workTypes } from "../services/workEditorValues.js";
import WorkConceptChips from "./WorkConceptChips.jsx";
import WorkEditorReview from "./WorkEditorReview.jsx";
import WorkEditorSteps from "./WorkEditorSteps.jsx";

const detailFields = ["title", "type", "description"];

function ConceptInput({ value, onChange, id, live, disabled, associatedSkills = [], ...inputProps }) {
  const { items = [], draft = "" } = value ?? {};
  const [error, setError] = useState("");
  const input = useRef(null);
  const instructionId = `${id}_instruction`;
  const errorId = `${id}_draft_error`;
  const describedBy = [inputProps["aria-describedby"], instructionId, error && errorId].filter(Boolean).join(" ");

  function addConcept() {
    const name = draft.trim();
    input.current?.focus();
    const problem = conceptEntryError(name, items, live);
    setError(problem ?? "");
    if (!problem) onChange({ items: [...items, name], draft: "" });
  }

  return (
    <div>
      <p id={instructionId} className="work-concept-instruction">
        أضف المهارات التي استخدمتها في عملك باللغة الإنجليزية.
      </p>
      <WorkConceptChips
        className="work-editable-skill-chips"
        items={items.map((name) => ({ id: name, name, status: "editable", removable: true }))}
        disabled={disabled}
        onRemove={(id) => onChange({ items: items.filter((name) => name !== id), draft })}
      />
      <SkillEntry className="work-concept-entry">
        <SkillEntryInput
          {...inputProps}
          id={id}
          ref={input}
          dir="auto"
          aria-label="اسم المهارة"
          placeholder="أضف مهارة تقنية، مثل Git"
          maxLength={live ? 255 : 500}
          disabled={disabled}
          value={draft}
          status={error ? "error" : undefined}
          aria-invalid={error ? true : inputProps["aria-invalid"]}
          aria-describedby={describedBy || undefined}
          onChange={(event) => {
            onChange({ items, draft: event.target.value });
            setError("");
          }}
          onPressEnter={(event) => {
            event.preventDefault();
            addConcept();
          }}
        />
        <Button htmlType="button" variant="secondary" icon="plus" onClick={addConcept} disabled={disabled}>
          إضافة
        </Button>
      </SkillEntry>
      {error && <p className="work-concept-error small" id={errorId} role="alert">{error}</p>}
      {associatedSkills.length > 0 && (
        <section className="work-associated-skills" aria-label="مهارات مرتبطة بهذا العمل">
          <p className="small muted">مهارات مرتبطة بهذا العمل</p>
          <ul className="chips work-concept-chips">
            {associatedSkills.map(({ id: skillId, name, candidates }) => (
              <li className="min-w-0 max-w-full" key={skillId}>
                <SkillItem
                  name={name}
                  status={candidates.some(({ status }) => status === "confirmed") ? "confirmed" : "pending"}
                  showStatusLabel={false}
                  className="skill-item-compact"
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function WorkEditorForm({ editing, suggestedDetails, roadmapSkill, onSave, onClose, live, busy, error }) {
  const [step, setStep] = useState(1);
  const initial = editing ? workEditorFields(editing) : undefined;
  const initialValues = initial && roadmapSkill
    ? {
      ...initial,
      concepts: {
        ...initial.concepts,
        items: initial.concepts.items.some((name) => skillKey(name) === skillKey(roadmapSkill))
          ? initial.concepts.items
          : [...initial.concepts.items, roadmapSkill],
      },
    }
    : initial;
  const typeOptions = initial && !workTypes.some(({ value }) => value === initial.type)
    ? [...workTypes, { value: initial.type, label: "نوع غير مدرج", disabled: true }]
    : workTypes;

  function submit({ concepts, ...values }) {
    if (step === 1) {
      setStep(2);
      return;
    }
    if (conceptDraftError(concepts)) return;
    if (live) {
      onSave({ ...values, concepts: concepts.items, conceptDraft: concepts.draft });
      return;
    }
    const oldItems = initial?.concepts.items;
    const unchanged = oldItems?.length === concepts.items.length &&
      oldItems.every((name, index) => name === concepts.items[index]);
    onSave(unchanged ? values : { ...values, concepts: concepts.items.join(", ") });
  }

  return (
    <>
      <WorkEditorSteps activeStep={step} />
      {error && <p className="small" role="alert">{error}</p>}
      <Form
        className="work-editor-form"
        layout="vertical"
        disabled={busy}
        initialValues={initialValues ?? {
          ...suggestedDetails,
          type: suggestedDetails.title ? "مشروع" : undefined,
        }}
        requiredMark={false}
        onFinish={submit}
        onFinishFailed={({ errorFields }) => {
          if (errorFields.some(({ name }) => detailFields.includes(name[0]))) setStep(1);
        }}
      >
        <Form.Item
          hidden={step !== 1}
          name="title"
          label="عنوان العمل"
          rules={[
            { required: true, whitespace: true, max: live ? 255 : 120, message: `أدخل عنوانًا لا يتجاوز ${live ? 255 : 120} حرفًا.` },
          ]}
        >
          <Input dir="auto" placeholder="مثال: تطبيق لإدارة المهام" maxLength={live ? 255 : 120} />
        </Form.Item>
        <Form.Item
          hidden={step !== 1}
          name="type"
          label="نوع العمل"
          rules={[{ required: true, message: "اختر نوع العمل." }]}
        >
          <Select
            className="work-type-select"
            options={typeOptions}
            placeholder="اختر نوع العمل"
            styles={{ input: { minHeight: 0 } }}
          />
        </Form.Item>
        <Form.Item hidden={step !== 1} name="description" label="وصف العمل (اختياري)">
          <Input.TextArea rows={3} dir="auto" placeholder="اكتب وصفًا مختصرًا للعمل." />
        </Form.Item>
        <Form.Item
          hidden={step !== 2}
          name="concepts"
          validateTrigger={[]}
          rules={[{
            required: true,
            validator: async (_, value) => {
              if (step === 1) return;
              const problem = conceptDraftError(value);
              if (problem) throw new Error(problem);
            },
          }]}
        >
          <ConceptInput live={live} disabled={busy}
            associatedSkills={live && editing ? associatedWorkSkills(editing) : []} />
        </Form.Item>
        {!editing && suggestedDetails.linkActivity && (
          <Form.Item hidden={step !== 2} name="linkActivity" valuePropName="checked">
            <Checkbox>تسجيل هذا العمل كتطبيق لنشاط الخطة الحالي.</Checkbox>
          </Form.Item>
        )}
        <div className="work-editor-actions">
          {step === 1 && (
            <Button htmlType="button" variant="secondary" icon={false} small disabled={busy} onClick={onClose}>
              إلغاء
            </Button>
          )}
          {step === 2 && (
            <Button htmlType="button" variant="secondary" icon={false} small className="work-editor-back"
              disabled={busy} onClick={() => setStep(1)}>
              السابق
            </Button>
          )}
          <Button htmlType="submit" icon={false} small loading={busy}>
            {step === 1 ? "التالي" : editing ? "حفظ التعديلات" : "حفظ العمل"}
          </Button>
        </div>
      </Form>
    </>
  );
}

export default function WorkEditorModal({ open, editing, suggestedDetails, roadmapSkill, onClose, onSave, live = false, busy = false, error, review }) {
  return (
    <Modal
      title={review ? "مراجعة المهارات" : editing ? "بيانات العمل" : "إضافة عمل"}
      open={open || Boolean(review)}
      width="min(36rem, calc(100% - 24px))"
      onCancel={review ? review.closeReview : onClose}
      closable={!busy}
      keyboard={!busy}
      mask={{ closable: !busy }}
      footer={null}
      centered
      destroyOnHidden
      classNames={{
        root: "practical-work-modal",
        container: "work-editor-container",
        header: "work-editor-header",
        body: "work-editor-body",
      }}
    >
      {review ? (
        <WorkEditorReview key={review.reviewId} review={review} roadmapSkill={roadmapSkill} />
      ) : (
        <WorkEditorForm
          key={editing?.id ?? suggestedDetails.title ?? "add"}
          editing={editing}
          suggestedDetails={suggestedDetails}
          roadmapSkill={roadmapSkill}
          onSave={onSave}
          onClose={onClose}
          live={live}
          busy={busy}
          error={error}
        />
      )}
    </Modal>
  );
}
