import { useState } from "react";
import { App, Radio } from "antd";
import Button from "../../../shared/components/Button.jsx";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { careerPaths } from "../../careers/services/careerCatalog.js";
import { selectCareer } from "../../careers/services/careerSelection.js";
import ProfileChangeModal from "./ProfileChangeModal.jsx";

export default function ChangeCareerModal({ onClose }) {
  const { state, patch } = useNaqlah();
  const [selected, setSelected] = useState(state.path);
  const { message } = App.useApp();
  const canSave = selected !== state.path && careerPaths.some(({ id }) => id === selected);

  const save = () => {
    if (!canSave) return;
    try {
      patch(selectCareer(selected), { persist: true });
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
        <Button variant="secondary" icon={false} onClick={onClose}>إلغاء</Button>
        <Button icon="check" disabled={!canSave} onClick={save}>تأكيد التغيير</Button>
      </>
    }>
      <Radio.Group
        className="grid w-full gap-2"
        aria-label="المسارات المهنية"
        value={selected}
        onChange={(event) => setSelected(event.target.value)}
      >
        {careerPaths.map(({ id, name }) => (
          <Radio className="!m-0 min-h-11 items-center rounded-control border border-border px-3 py-2" key={id} value={id}>
            {name}
            {state.path === id && <span className="ms-2 text-xs text-muted">المسار الحالي</span>}
          </Radio>
        ))}
      </Radio.Group>
    </ProfileChangeModal>
  );
}
