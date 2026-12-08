import { useRef, useState } from "react";
import { Checkbox, Form, Input, Modal, Select } from "antd";
import Button from "../../../shared/components/Button.jsx";
import { associatedWorkSkills, conceptDraftError, conceptEntryError, workEditorFields, workTypes } from "../services/workEditorValues.js";
import WorkConceptChips from "./WorkConceptChips.jsx";
import WorkEditorReview from "./WorkEditorReview.jsx";
import WorkEditorSteps from "./WorkEditorSteps.jsx";

const detailFields = ["title", "type", "description"];

function ConceptInput({ value, onChange, id, live, disabled, associatedSkills = [], ...inputProps }) {
  const { items = [], draft = "" } = value ?? {};
  const [error, setError] = useState("");
  const input = useRef(null);
  const errorId = `${id}_draft_error`;
  const describedBy = [inputProps["aria-describedby"], error && errorId].filter(Boolean).join(" ");

  function addConcept() {
    const name = draft.trim();
    input.current?.focus();
    const problem = conceptEntryError(name, items, live);
    setError(problem ?? "");
    if (!problem) onChange({ items: [...items, name], draft: "" });
  }

  return (
    <div>
      <div className="work-concept-entry">
        <Input
          {...inputProps}
          id={id}
          ref={input}
          dir="auto"
          placeholder="مثل React أو SQL"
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
      </div>
      {error && <p className="work-concept-error small" id={errorId} role="alert">{error}</p>}
      <WorkConceptChips
        items={items.map((name) => ({ id: name, name, removable: true }))}
        disabled={disabled}
        onRemove={(id) => onChange({ items: items.filter((name) => name !== id), draft })}
      />
      {associatedSkills.length > 0 && (
        <section className="mt-3" aria-label="مهارات مستخرجة مرتبطة بهذا العمل">
          <p className="small muted mb-2">مهارات مستخرجة مرتبطة بهذا العمل</p>
          <ul className="chips work-concept-chips">
            {associatedSkills.map(({ id: skillId, name, candidates }) => (
              <li className="badge work-concept-chip" key={skillId}>
                <bdi dir="auto">{name}</bdi>
                <span className="work-concept-status">
                  {[...new Set(candidates.map(({ status }) => status))].map((status) =>
                    status === "confirmed" ? "مؤكدة" : "مرشحة").join("، ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function WorkEditorForm({ editing, suggestedDetails, onSave, live, busy, error }) {
  const [step, setStep] = useState(1);
  const initial = editing ? workEditorFields(editing) : undefined;
  const typeOptions = initial && !workTypes.some(({ value }) => value === initial.type)
    ? [...workTypes, { value: initial.type, label: "نوع غير معروف", disabled: true }]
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
        initialValues={initial ?? {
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
            { required: true, whitespace: true, max: live ? 255 : 120, message: "اكتب عنوان العمل ضمن الحد المسموح." },
          ]}
        >
          <Input dir="auto" placeholder="مثل: تطبيق لإدارة المهام" maxLength={live ? 255 : 120} />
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
          <Input.TextArea rows={3} dir="auto" />
        </Form.Item>
        <Form.Item
          hidden={step !== 2}
          name="concepts"
          label="المفاهيم والتقنيات التي طبقتها"
          extra="أضف المفاهيم والتقنيات التي استخدمتها واحدًا تلو الآخر، باللغة الإنجليزية فقط."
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
          {step === 2 && (
            <Button htmlType="button" variant="secondary" className="work-editor-back"
              disabled={busy} onClick={() => setStep(1)}>
              السابق
            </Button>
          )}
          <Button htmlType="submit" icon={step === 1 ? "arrow" : "check"} loading={busy}>
            {step === 1 ? "التالي" : "حفظ العمل"}
          </Button>
        </div>
      </Form>
    </>
  );
}

export default function WorkEditorModal({ open, editing, suggestedDetails, onClose, onSave, live = false, busy = false, error, review }) {
  return (
    <Modal
      title={review ? "مراجعة مهارات العمل التطبيقي" : editing ? "تعديل العمل التطبيقي" : "إضافة عمل تطبيقي"}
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
        <WorkEditorReview key={review.reviewId} review={review} />
      ) : (
        <WorkEditorForm
          key={editing?.id ?? suggestedDetails.title ?? "add"}
          editing={editing}
          suggestedDetails={suggestedDetails}
          onSave={onSave}
          live={live}
          busy={busy}
          error={error}
        />
      )}
    </Modal>
  );
}
