import { useState } from "react";
import { App, Form, Modal } from "antd";
import Badge from "../../../shared/components/Badge.jsx";
import Button from "../../../shared/components/Button.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import SkillExtractionPanel from "../../../shared/components/skills/SkillExtractionPanel.jsx";
import SkillItem from "../../../shared/components/skills/SkillItem.jsx";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { canonicalSkill, manualSkillSource, skillKey } from "../../auth/services/demoExtraction.js";
import { createProfileSkillDraft, getProfileSkillChanges } from "../services/profileSkillDraft.js";
import AddSkillForm from "../../auth/components/AddSkillForm.jsx";
import "./profile-skills.css";

export default function ProfileSkillsCard() {
  const { state, patch } = useNaqlah();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState([]);

  const open = () => {
    setDraft(createProfileSkillDraft(state));
    setEditing(true);
  };

  const close = () => {
    form.resetFields();
    setEditing(false);
  };

  const changeSelection = (name, selected) => {
    setDraft((current) => current.map((skill) => skill.name === name ? { ...skill, selected } : skill));
  };

  const addSkill = ({ skill }) => {
    const name = canonicalSkill(skill);
    const key = skillKey(name);
    setDraft((current) => current.some((row) => skillKey(row.name) === key)
      ? current.map((row) => skillKey(row.name) === key ? { ...row, selected: true } : row)
      : [...current, { name, source: manualSkillSource, initiallySelected: false, selected: true }]);
    form.resetFields();
  };

  const save = () => {
    if (!draft.some(({ initiallySelected, selected }) => initiallySelected !== selected)) {
      close();
      return;
    }
    try {
      patch((previous) => getProfileSkillChanges(previous, draft), { persist: true });
    } catch {
      message.error("تعذّر حفظ المهارات في هذا المتصفح. حاول مرة أخرى.");
      return;
    }
    message.success("حُفظت المهارات محليًا في هذا المتصفح.");
    close();
  };

  return (
    <section className="profile-section profile-confirmed-skills" aria-labelledby="profile-skills-title">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 id="profile-skills-title">المهارات المؤكدة</h3>
          <Badge color="teal" icon="check">
            {state.confirmed.length}
          </Badge>
        </div>
        <button
          type="button"
          className="icon-btn profile-edit-control"
          aria-label="تعديل المهارات المؤكدة"
          onClick={open}
        >
          <Icon name="edit" size={18} />
        </button>
      </div>
      <p className="small profile-skill-description">
        راجعتها وأكدتها بنفسك؛ تدخل في حساب التطابق والفجوة.
      </p>
      {state.confirmed.length
        ? (
            <ul className="chips profile-skill-tags !gap-2">
              {state.confirmed.map((name) => (
                <li key={skillKey(name)} className="min-w-0 max-w-full">
                  <SkillItem name={name} showStatusLabel={false} />
                </li>
              ))}
            </ul>
          )
        : <p className="small">لا توجد مهارات مؤكدة حتى الآن.</p>}
      <Modal
        title="تعديل المهارات المؤكدة"
        open={editing}
        onCancel={close}
        centered
        destroyOnHidden
        classNames={{
          root: "profile-skills-modal",
          container: "max-md:!p-4",
          header: "pe-10",
          close: "max-md:!size-11 max-md:!top-1 max-md:!end-1",
          body: "max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain",
        }}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" icon={false} small className="max-md:!min-h-11" onClick={close}>
              إلغاء
            </Button>
            <Button icon="check" small className="max-md:!min-h-11" onClick={save}>
              حفظ المهارات
            </Button>
          </div>
        }
      >
        <div className="max-md:[&_.empty]:!p-3 max-md:[&_.skill-review]:!p-2 max-md:[&_.skill-review-checkbox]:!size-11">
          <SkillExtractionPanel
            skills={draft}
            hiddenSource={manualSkillSource}
            selected={draft.filter((skill) => skill.selected).map(({ name }) => name)}
            onChange={changeSelection}
            checkboxAtEnd
            empty="لا توجد مهارات مؤكدة حتى الآن."
          />
        </div>
        <AddSkillForm form={form} onAdd={addSkill} selected={draft.filter((row) => row.selected).map(({ name }) => name)} />
      </Modal>
    </section>
  );
}
