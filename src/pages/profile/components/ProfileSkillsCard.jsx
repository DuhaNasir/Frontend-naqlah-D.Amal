import { useState } from "react";
import { App, Form, Modal } from "antd";
import Badge from "../../../shared/components/Badge.jsx";
import Button from "../../../shared/components/Button.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import SkillItem from "../../../shared/components/skills/SkillItem.jsx";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { canonicalSkill, manualSkillSource, skillKey } from "../../auth/services/demoExtraction.js";
import {
  createProfileSkillDraft,
  getLiveProfileSkillChanges,
  getLiveWorkBackedRemovals,
  getMockWorkBackedRemovals,
  getProfileSkillChanges,
  reconcileLiveProfileSkillDraft,
} from "../services/profileSkillDraft.js";
import { mockAuthEnabled } from "../../auth/services/authMode.js";
import AddSkillForm from "../../auth/components/AddSkillForm.jsx";
import { addConfirmedSkill, removeConfirmedSkill } from "../../../shared/api/studentSkills.js";
import { getCandidates } from "../../auth/api/liveCvApi.js";
import { refreshConfirmedSkillQueries } from "../../../shared/api/confirmedSkillCache.js";
import { useQueryClient } from "@tanstack/react-query";
import "./profile-skills.css";

export default function ProfileSkillsCard() {
  const { state, patch, confirmedSkills, apiRequest, studentQueryKey } = useNaqlah();
  const client = useQueryClient();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState([]);
  const [saving, setSaving] = useState(false);
  const [syncRequired, setSyncRequired] = useState(false);
  const confirmed = mockAuthEnabled
    ? state.confirmed.map((name) => ({ id: skillKey(name), name }))
    : confirmedSkills.data ?? [];

  const open = () => {
    setDraft(mockAuthEnabled ? createProfileSkillDraft(state) :
      (confirmedSkills.data ?? []).map(({ id, name }) => ({ name, id, selected: true, initiallySelected: true })));
    setEditing(true);
  };

  const close = () => {
    form.resetFields();
    setEditing(false);
  };

  const removeDraftSkill = (skill) => setDraft((current) => skill.initiallySelected
    ? current.map((entry) => entry.id === skill.id ? { ...entry, selected: false } : entry)
    : current.filter((entry) => entry !== skill));

  const addSkill = ({ skill }) => {
    const name = canonicalSkill(skill);
    const key = skillKey(name);
    setDraft((current) => current.some((row) => skillKey(row.name) === key)
      ? current.map((row) => skillKey(row.name) === key ? { ...row, selected: true } : row)
      : [...current, { name, source: manualSkillSource, initiallySelected: false, selected: true }]);
    form.resetFields();
  };

  const save = () => {
    if (saving || syncRequired) return;
    if (!draft.some(({ initiallySelected, selected }) => initiallySelected !== selected)) {
      close();
      return;
    }
    if (!mockAuthEnabled) {
      void saveLive();
      return;
    }
    const workBacked = getMockWorkBackedRemovals(state, draft);
    try {
      patch((previous) => getProfileSkillChanges(previous, draft), { persist: true });
    } catch {
      message.error("تعذّر حفظ المهارات في هذا المتصفح. حاول مرة أخرى.");
      return;
    }
    if (workBacked.length) {
      message.info(`بقيت ${workBacked.map(({ name }) => name).join("، ")} مؤكدة لارتباطها بعمل تطبيقي.`);
    }
    message.success("حُفظت المهارات محليًا في هذا المتصفح.");
    close();
  };

  async function saveLive() {
    setSaving(true);
    let mutationsComplete = false;
    try {
      const { removed, added } = getLiveProfileSkillChanges(draft);
      let workBacked = [];
      if (removed.length) {
        let candidates;
        try {
          candidates = await getCandidates(apiRequest);
        } catch {
          message.error("تعذّر التحقق من المهارات المرتبطة بالأعمال. لم تُحذف أي مهارة؛ حاول مرة أخرى.");
          return;
        }
        workBacked = getLiveWorkBackedRemovals(removed, candidates);
      }
      const protectedIds = new Set(workBacked.map(({ id }) => String(id)));
      for (const skill of removed) {
        if (!protectedIds.has(String(skill.id))) await removeConfirmedSkill(apiRequest, skill.id);
      }
      for (const skill of added) await addConfirmedSkill(apiRequest, skill.name);
      mutationsComplete = true;
      await refreshConfirmedSkillQueries(client, studentQueryKey, apiRequest);
      setSyncRequired(false);
      if (workBacked.length) {
        message.info(`بقيت ${workBacked.map(({ name }) => name).join("، ")} مؤكدة لارتباطها بعمل تطبيقي.`);
      }
      if (removed.length !== workBacked.length || added.length) message.success("تم حفظ المهارات المؤكدة.");
      close();
    } catch {
      setSyncRequired(true);
      try {
        await refreshDraftFromServer();
        setSyncRequired(false);
        if (mutationsComplete) {
          message.success("تم حفظ المهارات المؤكدة.");
          close();
        } else {
          message.error("لم تُحفظ كل التغييرات. تمت مزامنة القائمة ويمكنك متابعة الحفظ.");
        }
      } catch {
        message.error("تعذّر التحقق من حالة المهارات. أعد مزامنتها قبل محاولة الحفظ مجددًا.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function refreshDraftFromServer() {
    const [serverSkills] = await refreshConfirmedSkillQueries(client, studentQueryKey, apiRequest);
    if (!Array.isArray(serverSkills)) throw new Error("Confirmed skills could not be refreshed");
    setDraft((current) => reconcileLiveProfileSkillDraft(current, serverSkills));
  }

  async function retrySync() {
    if (saving) return;
    setSaving(true);
    try {
      await refreshDraftFromServer();
      setSyncRequired(false);
      message.success("تمت مزامنة المهارات. يمكنك مراجعة التغييرات وحفظها.");
    } catch {
      message.error("تعذّرت مزامنة المهارات. حاول مرة أخرى.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="profile-section profile-confirmed-skills" aria-labelledby="profile-skills-title">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 id="profile-skills-title">المهارات</h3>
          <Badge color="teal" icon="check">
            {confirmed.length}
          </Badge>
        </div>
        {(
          <button
            type="button"
            className="icon-btn profile-edit-control"
            aria-label="تعديل المهارات"
            onClick={open}
          >
            <Icon name="edit" size={18} />
          </button>
        )}
      </div>

      {!mockAuthEnabled && confirmedSkills.isError && (
        <div className="small" role="alert">
          تعذّر تحميل المهارات .
          <Button small variant="secondary" onClick={() => void confirmedSkills.refetch()}>إعادة المحاولة</Button>
        </div>
      )}
      {!mockAuthEnabled && confirmedSkills.isPending && <p role="status" className="small">جاري تحميل المهارات </p>}
      {confirmed.length
        ? (
            <ul className="chips profile-skill-tags !gap-2">
              {confirmed.map(({ id, name }) => (
                <li key={id} className="min-w-0 max-w-full">
                  <SkillItem name={name} showStatusLabel={false} />
                </li>
              ))}
            </ul>
          )
        : (mockAuthEnabled || confirmedSkills.isSuccess) && <p className="small">لا توجد مهارات مؤكدة حتى الآن.</p>}
      <Modal
        title="تعديل المهارات"
        open={editing}
        onCancel={() => { if (!saving) close(); }}
        closable={!saving}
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
            <Button variant="secondary" icon={false} small disabled={saving} className="max-md:!min-h-11" onClick={close}>
              إلغاء
            </Button>
            {syncRequired ? (
              <Button variant="secondary" icon={false} small loading={saving} disabled={saving} className="max-md:!min-h-11" onClick={retrySync}>
                إعادة المزامنة
              </Button>
            ) : (
              <Button icon="check" small loading={saving} disabled={saving || (!mockAuthEnabled && !apiRequest)} className="max-md:!min-h-11" onClick={save}>
                حفظ المهارات
              </Button>
            )}
          </div>
        }
      >
        <div className="profile-skill-editor">
          <p className="small">أضف المهارات التي تتقنها أو أزل المهارات التي لم تعد ترغب بإظهارها في ملفك.</p>
          {draft.some(({ selected }) => selected) ? (
            <ul className="profile-skill-draft-chips">
              {draft.filter(({ selected }) => selected).map((skill) => (
                <li key={skill.id ?? skillKey(skill.name)}>
                  <SkillItem
                    name={skill.name}
                    status={skill.initiallySelected ? "confirmed" : "editable"}
                    showStatusLabel={false}
                    className="skill-item-compact"
                    removable
                    disabled={saving}
                    removeLabel={`إزالة مهارة ${skill.name}`}
                    onRemove={() => removeDraftSkill(skill)}
                  />
                </li>
              ))}
            </ul>
          ) : <p className="small">لا توجد مهارات في المسودة.</p>}
        </div>
        <div className="profile-skill-add">
          <AddSkillForm form={form} onAdd={addSkill} disabled={saving} selected={draft.filter((row) => row.selected).map(({ name }) => name)} />
        </div>
      </Modal>
    </section>
  );
}
