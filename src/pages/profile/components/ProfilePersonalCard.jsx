import { useEffect, useRef, useState } from "react";
import { App, Avatar, Form, Input, Select } from "antd";
import Button from "../../../shared/components/Button.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";

const majorOptions = [
  "علوم الحاسب",
  "الذكاء الاصطناعي",
  "هندسة البرمجيات",
  "نظم المعلومات",
].map((value) => ({ value, label: value }));

const personalFormId = "profile-personal";

export default function ProfilePersonalCard({ children }) {
  const { state, patch } = useNaqlah();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [editing, setEditing] = useState(false);
  const [avatar, setAvatar] = useState(state.avatar);
  const [reading, setReading] = useState(false);
  const avatarInput = useRef(null);
  const reader = useRef(null);
  const personalValues = { name: state.name, major: state.major || undefined, email: state.email };

  useEffect(() => () => {
    const pending = reader.current;
    reader.current = null;
    pending?.abort();
  }, []);

  const startEditing = () => {
    form.resetFields();
    setAvatar(state.avatar);
    setEditing(true);
  };

  const abortAvatarRead = () => {
    const pending = reader.current;
    reader.current = null;
    pending?.abort();
    setReading(false);
  };

  const changeAvatar = (event) => {
    const [file] = event.currentTarget.files;
    event.currentTarget.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) {
      message.error("اختر صورة أصغر من 2 MB لهذه التجربة.");
      return;
    }
    if (!editing) startEditing();
    const previous = reader.current;
    const next = new FileReader();
    reader.current = next;
    previous?.abort();
    setReading(true);
    next.onloadend = () => {
      if (reader.current !== next) return;
      reader.current = null;
      setReading(false);
      if (typeof next.result === "string") {
        setAvatar(next.result);
      } else {
        message.error("تعذّرت قراءة الصورة. اختر صورة أخرى.");
      }
    };
    next.readAsDataURL(file);
  };

  const cancel = () => {
    abortAvatarRead();
    form.resetFields();
    setEditing(false);
  };

  const save = ({ name, major, email }) => {
    if (!editing || reader.current) return;
    const details = { name: name.trim(), major, email: email.trim(), avatar };
    try {
      patch(details, { persist: true });
    } catch {
      message.error("تعذّر حفظ معلوماتك في هذا المتصفح. حاول مرة أخرى.");
      return;
    }
    form.setFieldsValue({ name: details.name, major, email: details.email });
    setEditing(false);
    message.success("حُفظت معلوماتك محليًا في هذا المتصفح.");
  };

  const activeAvatar = editing ? avatar : state.avatar;

  return (
    <section className="card profile-main-card min-w-0 !p-4 md:!p-6 lg:!p-8" aria-label="الملف الشخصي">
      <section className="profile-personal" aria-label="المعلومات الشخصية">
        <div className="relative mb-6 flex justify-center md:mb-7 lg:mb-8 [&>button]:absolute [&>button]:end-0 [&>button]:top-0">
          <div className="relative size-[var(--profile-avatar-size)] shrink-0">
            <Avatar
              src={activeAvatar || undefined}
              shape="square"
              className="profile-avatar-photo"
            >
              {state.name?.[0] || "ن"}
            </Avatar>
            <input
              id="profile-avatar-file"
              ref={avatarInput}
              type="file"
              accept="image/*"
              onChange={changeAvatar}
              hidden
            />
            <button
              type="button"
              className="profile-avatar-camera"
              aria-label="تغيير الصورة"
              onClick={() => avatarInput.current?.click()}
            >
              <Icon name="upload" size={16} />
            </button>
          </div>
          {editing && (avatar || reading) && (
            <button
              type="button"
              className="icon-btn profile-edit-control"
              aria-label="إزالة الصورة"
              onClick={() => {
                abortAvatarRead();
                setAvatar("");
              }}
            >
              <Icon name="close" size={17} />
            </button>
          )}
          {!editing && (
            <button
              type="button"
              className="icon-btn profile-edit-control"
              aria-label="تعديل المعلومات الشخصية"
              aria-controls={personalFormId}
              onClick={startEditing}
            >
              <Icon name="edit" size={18} />
            </button>
          )}
        </div>
        <Form
          form={form}
          name={personalFormId}
          layout="vertical"
          className="profile-personal-fields mx-auto grid max-w-[34rem] grid-cols-1 gap-4 md:gap-[18px] lg:gap-5"
          initialValues={personalValues}
          onFinish={save}
          scrollToFirstError={{ focus: true }}
          requiredMark={false}
        >
          <Form.Item
            name="name"
            label="الاسم الكامل"
            rules={[
              { required: true, whitespace: true, max: 60, message: "أدخل اسمًا لا يتجاوز 60 حرفًا." },
            ]}
          >
            <Input readOnly={!editing} maxLength={60} autoComplete="name" />
          </Form.Item>
          <Form.Item
            name="email"
            label="البريد الإلكتروني"
            rules={[
              {
                required: true,
                type: "email",
                transform: (value) => value?.trim(),
                message: "أدخل بريدًا إلكترونيًا صحيحًا.",
              },
            ]}
          >
            <Input readOnly={!editing} dir="ltr" inputMode="email" autoComplete="email" />
          </Form.Item>
          <Form.Item
            name="major"
            label="التخصص الجامعي"
            rules={[{ required: true, message: "اختر تخصصك." }]}
          >
            {editing ? <Select placeholder="اختر تخصصك" options={majorOptions} /> : <Input readOnly />}
          </Form.Item>
        </Form>
      </section>
      {children}
      {editing && (
        <div className="profile-personal-actions flex flex-wrap gap-2">
          <Button htmlType="submit" form={personalFormId} small icon="check" disabled={reading}>
            حفظ
          </Button>
          <Button variant="secondary" small icon={false} onClick={cancel}>
            إلغاء
          </Button>
        </div>
      )}
    </section>
  );
}
