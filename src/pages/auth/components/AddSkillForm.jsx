import { Form } from "antd";
import Button from "../../../shared/components/Button.jsx";
import { SkillEntry, SkillEntryInput } from "../../../shared/components/skills/SkillEntry.jsx";
import { skillKey } from "../services/demoExtraction.js";

export default function AddSkillForm({ form, onAdd, selected, disabled = false }) {
  return (
    <Form form={form} onFinish={onAdd} className="skill-entry-form !mt-3">
      <SkillEntry>
        <Form.Item
          name="skill"
          validateFirst
          className="skill-entry-form-item"
          rules={[
            { required: true, whitespace: true, message: "اكتب اسم مهارة." },
            {
              pattern: /^(?=.*[A-Za-z])[ -~]+$/,
              message: "اكتب اسم المهارة بالإنجليزية، مثل JavaScript أو C++.",
            },
            {
              validator: async (_, value) => {
                if (value && selected.some((name) => skillKey(name) === skillKey(value))) {
                  throw new Error("المهارة موجودة بالفعل.");
                }
              },
            },
          ]}
        >
          <SkillEntryInput
            placeholder="أضف مهارة تقنية، مثل Git"
            aria-label="اسم المهارة"
            dir="auto"
            maxLength={60}
            disabled={disabled}
            className="max-md:!text-base"
          />
        </Form.Item>
        <Button htmlType="submit" variant="secondary" icon="plus" disabled={disabled} className="max-md:!min-h-11">
          إضافة
        </Button>
      </SkillEntry>
    </Form>
  );
}
