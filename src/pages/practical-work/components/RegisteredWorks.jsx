import { Popconfirm } from "antd";
import Button from "../../../shared/components/Button.jsx";
import EmptyState from "../../../shared/components/EmptyState.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import SkillItem from "../../../shared/components/skills/SkillItem.jsx";
import { skillKey } from "../../auth/services/demoExtraction.js";

export default function RegisteredWorks({ works, confirmed, onAdd, onEdit, onRemove }) {
  const confirmedKeys = new Set(confirmed.map(skillKey));

  return (
    <section className="card mx-auto w-full max-w-[960px] !p-4 sm:!p-5 [&>.empty]:!p-4 [&_.ant-empty]:!my-0">
      <div className="section-heading !mb-3 flex-wrap gap-3">
        <h3>أعمالك المسجلة</h3>
        <Button icon="plus" onClick={onAdd}>
          إضافة عمل
        </Button>
      </div>
      {works.length ? (
        works.map((work) => (
          <div className="activity-row flex-wrap !py-3 last:!pb-0" key={work.id}>
            <div className="flex min-w-0 flex-[1_1_16rem] items-start gap-3">
              <span className="float-icon shrink-0">
                <Icon name="briefcase" size={18} />
              </span>
              <div className="min-w-0 break-words">
                <h3 className="text-base" dir="auto">{work.title}</h3>
                <p>
                  {work.type}
                  {work.course && ` · ${work.course}`}
                </p>
                <div className="chips mt8">
                  {(work.skills ?? []).map((skill) => {
                    const confirmed = confirmedKeys.has(skillKey(skill));
                    return (
                      <SkillItem
                        key={skill}
                        name={skill}
                        status={confirmed ? "confirmed" : "candidate"}
                        showStatusLabel={!confirmed}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="ms-auto flex shrink-0 flex-wrap gap-2">
              <Button
                variant="secondary"
                icon="edit"
                small
                className="!min-h-11"
                onClick={() => onEdit(work)}
              >
                تعديل
              </Button>
              <Popconfirm
                title="حذف العمل؟"
                description={
                  <span className="block max-w-56 [overflow-wrap:anywhere]">{work.title}</span>
                }
                okText="حذف"
                cancelText="إلغاء"
                okButtonProps={{ danger: true }}
                onConfirm={() => onRemove(work.id)}
              >
                <Button variant="ghost" icon="close" small className="!min-h-11 !text-[var(--red)]">
                  حذف
                </Button>
              </Popconfirm>
            </div>
          </div>
        ))
      ) : (
        <EmptyState
          title="لم تسجل أعمالًا بعد"
          description="ابدأ بشيء صغير طبّقته بالفعل."
        />
      )}
    </section>
  );
}
