import { useEffect, useRef, useState } from "react";
import { App, Avatar, Form, Input, Select, Upload } from "antd";
import Button from "../../../shared/components/Button.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { getCareer } from "../../careers/services/careerCatalog.js";

const majorOptions = [
  "علوم الحاسب",
  "الذكاء الاصطناعي",
  "هندسة البرمجيات",
  "نظم المعلومات",
].map((value) => ({ value, label: value }));

function StudentAvatar({ avatar, name }) {
  return (
    <Avatar
      src={avatar || undefined}
      size={68}
      shape="square"
      className="shrink-0"
      style={{
        borderRadius: 18,
        background: "#dbeafe",
        color: "var(--blue)",
        fontSize: 27,
      }}
    >
      {name?.[0] || "ن"}
    </Avatar>
  );
}

function PersonalEditor({ profile, onSave, onCancel }) {
  const [avatar, setAvatar] = useState(profile.avatar);
  const [reading, setReading] = useState(false);
  const reader = useRef(null);
  const { message } = App.useApp();

  useEffect(() => () => {
    const pending = reader.current;
    reader.current = null;
    pending?.abort();
  }, []);

  const readAvatar = (file) => {
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) {
      message.error("اختر صورة أصغر من 2 MB لهذه التجربة.");
      return Upload.LIST_IGNORE;
    }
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
    return Upload.LIST_IGNORE;
  };

  const removeAvatar = () => {
    const pending = reader.current;
    reader.current = null;
    pending?.abort();
    setReading(false);
    setAvatar("");
  };

  return (
    <Form
      name="profile-personal"
      layout="vertical"
      initialValues={{ name: profile.name, major: profile.major || undefined, email: profile.email }}
      onFinish={({ name, major, email }) => {
        if (!reader.current) onSave({ name: name.trim(), major, email: email.trim(), avatar });
      }}
      requiredMark={false}
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <StudentAvatar avatar={avatar} name={profile.name} />
        <div className="flex flex-wrap gap-2">
          <Upload beforeUpload={readAvatar} showUploadList={false} accept="image/*">
            <Button variant="secondary" small icon="upload" className="max-md:!min-h-11">
              تغيير الصورة
            </Button>
          </Upload>
          {(avatar || reading) && (
            <Button variant="ghost" small icon={false} className="max-md:!min-h-11" onClick={removeAvatar}>
              إزالة الصورة
            </Button>
          )}
        </div>
      </div>
      <Form.Item
        name="name"
        label="الاسم الكامل"
        rules={[
          { required: true, whitespace: true, max: 60, message: "أدخل اسمًا لا يتجاوز 60 حرفًا." },
        ]}
      >
        <Input maxLength={60} autoComplete="name" />
      </Form.Item>
      <Form.Item
        name="major"
        label="التخصص"
        rules={[{ required: true, message: "اختر تخصصك." }]}
      >
        <Select placeholder="اختر تخصصك" options={majorOptions} />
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
        <Input dir="ltr" inputMode="email" autoComplete="email" />
      </Form.Item>
      <div className="flex flex-wrap gap-2">
        <Button htmlType="submit" small icon="check" className="max-md:!min-h-11" disabled={reading}>
          حفظ
        </Button>
        <Button variant="secondary" small icon={false} className="max-md:!min-h-11" onClick={onCancel}>
          إلغاء
        </Button>
      </div>
    </Form>
  );
}

export default function ProfilePersonalCard() {
  const { state, patch } = useNaqlah();
  const [editing, setEditing] = useState(false);
  const { message } = App.useApp();

  const save = (details) => {
    try {
      patch(details, { persist: true });
    } catch {
      message.error("تعذّر حفظ معلوماتك في هذا المتصفح. حاول مرة أخرى.");
      return;
    }
    setEditing(false);
    message.success("حُفظت معلوماتك محليًا في هذا المتصفح.");
  };

  return (
    <section className="card profile-personal-card min-w-0" aria-label="المعلومات الشخصية">
      {editing ? (
        <PersonalEditor profile={state} onSave={save} onCancel={() => setEditing(false)} />
      ) : (
        <div className="relative">
          <div className="profile-head pe-12">
            <StudentAvatar avatar={state.avatar} name={state.name} />
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <h2>{state.name || "طالب نقلة"}</h2>
              <p>{state.major || "تخصص حاسب"}</p>
            </div>
          </div>
          <p className="small mt-3 [overflow-wrap:anywhere]">
            <bdi>{state.email || "لم يُضف بريد إلكتروني"}</bdi>
          </p>
          <button
            type="button"
            className="icon-btn absolute end-0 top-0 !size-11"
            aria-label="تعديل المعلومات الشخصية"
            onClick={() => setEditing(true)}
          >
            <Icon name="edit" size={18} />
          </button>
        </div>
      )}
      <div className="divider" />
      <section>
        <h3>مسارك الحالي</h3>
        <p className="small mt8">{getCareer(state.path)?.name || "لم تختر مسارًا بعد"}</p>
        <div className="mt16">
          <Button to="/careers" small variant="secondary" className="max-md:!min-h-11">
            تغيير المسار
          </Button>
        </div>
      </section>
    </section>
  );
}
