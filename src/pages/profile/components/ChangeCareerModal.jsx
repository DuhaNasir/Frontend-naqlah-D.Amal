import { useEffect, useState } from "react";
import { App, Radio } from "antd";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Button from "../../../shared/components/Button.jsx";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { mockAuthEnabled } from "../../auth/services/authMode.js";
import { careerOptionsQuery, careerSelectionQuery, saveCareerSelection } from "../api/careerSelectionApi.js";
import ProfileChangeModal from "./ProfileChangeModal.jsx";

export default function ChangeCareerModal({ onClose, careerSelection }) {
  const { state, patch, apiRequest, studentQueryKey } = useNaqlah();
  const client = useQueryClient();
  const options = useQuery(careerOptionsQuery(studentQueryKey, mockAuthEnabled ? null : apiRequest));
  const fetchedSelection = useQuery(careerSelectionQuery(studentQueryKey, mockAuthEnabled ? null : apiRequest));
  const selection = careerSelection ?? fetchedSelection;
  const [selected, setSelected] = useState(mockAuthEnabled ? state.path : null);
  const [saving, setSaving] = useState(false);
  const { message } = App.useApp();
  useEffect(() => { if (!mockAuthEnabled && selection.isSuccess) setSelected(selection.data); }, [selection.data, selection.isSuccess]);
  const paths = mockAuthEnabled ? [] : (options.data ?? []);
  const canSave = mockAuthEnabled
    ? selected !== state.path
    : selected != null && selected !== selection.data && paths.some(({ id }) => id === selected);

  const save = async () => {
    if (!canSave || saving) return;
    if (!mockAuthEnabled) {
      setSaving(true);
      try {
        const savedId = await saveCareerSelection(apiRequest, selected);
        client.setQueryData(selection.queryKey, savedId);
        message.success("حُفظ مسارك الجديد.");
        onClose();
      } catch {
        message.error("تعذّر حفظ المسار. حاول مرة أخرى.");
      } finally { setSaving(false); }
      return;
    }
    try {
      patch({ path: selected, started: true, onboarding: false }, { persist: true });
    } catch {
      message.error("تعذّر حفظ المسار في هذا المتصفح. حاول مرة أخرى.");
      return;
    }
    message.success("حُفظ مسارك الجديد. إنجازك السابق محفوظ.");
    onClose();
  };

  return (
    <ProfileChangeModal title="تغيير المسار" onCancel={onClose} footer={
      <>
        <Button variant="secondary" icon={false} onClick={onClose} disabled={saving}>إلغاء</Button>
        <Button icon="check" disabled={!canSave || saving || (!mockAuthEnabled && (options.isPending || options.isError || selection.isPending || selection.isError))} loading={saving} onClick={save}>تأكيد التغيير</Button>
      </>
    }>
      {!mockAuthEnabled && options.isError && <p role="alert">تعذّر تحميل المسارات المتاحة.</p>}
      {!mockAuthEnabled && selection.isError && <p role="alert">تعذّر تحميل المسار الحالي.</p>}
      {!mockAuthEnabled && options.isPending && <p role="status">جارٍ تحميل المسارات…</p>}
      {mockAuthEnabled ? <Radio.Group
        className="grid w-full gap-2"
        aria-label="المسارات المهنية"
        value={selected}
        onChange={(event) => setSelected(event.target.value)}
      >
        {paths.map(({ id, name }) => (
          <Radio className="!m-0 min-h-11 items-center rounded-control border border-border px-3 py-2" key={id} value={id}>
            {name}
            {(mockAuthEnabled ? state.path : selection.data) === id && <span className="ms-2 text-xs text-muted">المسار الحالي</span>}
          </Radio>
        ))}
      </Radio.Group> : <Radio.Group className="grid w-full gap-2" aria-label="المسارات المهنية" value={selected}
        onChange={(event) => setSelected(event.target.value)}>
        {paths.map(({ id, name }) => <Radio className="!m-0 min-h-11 items-center rounded-control border border-border px-3 py-2" key={id} value={id}>
          {name}{selection.data === id && <span className="ms-2 text-xs text-muted">المسار الحالي</span>}
        </Radio>)}
      </Radio.Group>}
    </ProfileChangeModal>
  );
}
