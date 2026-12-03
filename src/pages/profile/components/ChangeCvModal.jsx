import { useState } from "react";
import { App, Form, Steps } from "antd";
import Button from "../../../shared/components/Button.jsx";
import SkillExtractionPanel from "../../../shared/components/skills/SkillExtractionPanel.jsx";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import CvFilePicker from "../../auth/components/CvFilePicker.jsx";
import AddSkillForm from "../../auth/components/AddSkillForm.jsx";
import { useCvFileSelection } from "../../auth/hooks/useCvFileSelection.js";
import { canonicalSkill, manualSkillSource, skillKey } from "../../auth/services/demoExtraction.js";
import { replaceProfileCv } from "../services/replaceProfileCv.js";
import ProfileChangeModal from "./ProfileChangeModal.jsx";

export default function ChangeCvModal({ onClose }) {
  const { patch } = useNaqlah();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [fileName, setFileName] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [extracted, setExtracted] = useState(null);
  const [manual, setManual] = useState([]);
  const [selected, setSelected] = useState([]);
  const upload = useCvFileSelection(
    (name) => {
      setFileName(name);
      setExtracted(null);
      setManual([]);
      setSelected([]);
    },
    (skills) => {
      if (!extracted) {
        setExtracted(skills);
        setSelected(skills.map(({ name }) => name));
      }
      setReviewing(true);
    },
  );

  const save = () => {
    try {
      patch((state) => replaceProfileCv(state, fileName, extracted, selected, manual), { persist: true });
    } catch {
      message.error("تعذّر حفظ السيرة والمهارات في هذا المتصفح. حاول مرة أخرى.");
      return;
    }
    message.success("حُفظت السيرة الذاتية والمهارات محليًا.");
    onClose();
  };

  const addSkill = ({ skill }) => {
    const name = canonicalSkill(skill);
    if (!extracted.some((row) => skillKey(row.name) === skillKey(name))
      && !manual.some((entry) => skillKey(entry) === skillKey(name))) {
      setManual((current) => [...current, name]);
    }
    const existing = [...extracted.map((row) => row.name), ...manual]
      .find((entry) => skillKey(entry) === skillKey(name));
    setSelected((current) => current.some((entry) => skillKey(entry) === skillKey(name))
      ? current
      : [...current, existing ?? name]);
    form.resetFields();
  };

  return (
    <ProfileChangeModal title="السيرة الذاتية" onCancel={onClose} footer={
      reviewing ? (
        <>
          <Button variant="secondary" icon={false} onClick={() => setReviewing(false)}>رجوع</Button>
          <Button icon="check" onClick={save}>تأكيد وحفظ</Button>
        </>
      ) : (
        <>
          <Button variant="secondary" icon={false} onClick={onClose}>إلغاء</Button>
          <Button disabled={!fileName} loading={upload.loading} onClick={upload.review}>مراجعة المهارات</Button>
        </>
      )
    }>
      <Steps size="small" responsive={false} current={reviewing ? 1 : 0} className="mb-4"
        items={[{ title: "رفع السيرة الذاتية" }, { title: "مراجعة المهارات" }]} />
      {reviewing ? (
        <>
          <p className="small mb-3">تبقى المهارات المؤكدة من مصادر أخرى محفوظة.</p>
          <SkillExtractionPanel
            skills={[...extracted, ...manual.map((name) => ({ name, source: manualSkillSource }))]}
            selected={selected}
            hiddenSource={manualSkillSource}
            checkboxAtEnd
            onChange={(name, checked) => setSelected((current) =>
              checked ? [...current, name] : current.filter((entry) => entry !== name))}
          />
          <AddSkillForm form={form} onAdd={addSkill} selected={selected} />
        </>
      ) : (
        <div className="cv-upload-card">
          <CvFilePicker fileName={fileName} accept={upload.accept} removeFile={() => {
            upload.cancelReview();
            setFileName("");
          }} />
        </div>
      )}
    </ProfileChangeModal>
  );
}
