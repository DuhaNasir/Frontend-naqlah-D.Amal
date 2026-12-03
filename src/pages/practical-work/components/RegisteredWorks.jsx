import { Popconfirm } from "antd";
import Button from "../../../shared/components/Button.jsx";
import EmptyState from "../../../shared/components/EmptyState.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import SkillItem from "../../../shared/components/skills/SkillItem.jsx";
import { skillKey } from "../../auth/services/demoExtraction.js";

export default function RegisteredWorks({ works, confirmed, onAdd, onEdit, onRemove }) {
  const confirmedKeys = new Set(confirmed.map(skillKey));

  return (
    <section className="card work-list-card !p-4 md:!p-6 lg:!p-8">
      <div className="work-list-heading mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 md:mb-4">
        <h3>أعمالك المسجلة</h3>
        <Button
          icon="plus"
          className="work-list-action"
          onClick={onAdd}
        >
          إضافة عمل
        </Button>
      </div>
      {works.length ? (
        works.map((work) => (
          <div className="activity-row work-list-item !flex-wrap !items-center !gap-x-4 !gap-y-3 !border-[#e5e7eb] !py-3 last:!pb-0 md:!py-4 md:last:!pb-0" key={work.id}>
            <div className="flex min-w-0 flex-[1_1_18rem] items-start gap-3">
              <span className="float-icon !size-8 shrink-0 !rounded-control md:!size-9">
                <Icon name="briefcase" size={18} />
              </span>
              <div className="work-item-details min-w-0 [overflow-wrap:anywhere]">
                <h3 className="text-[16px]" dir="auto">{work.title}</h3>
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
            <div className="ms-auto flex flex-wrap gap-2">
              <Button
                variant="secondary"
                icon="edit"
                small
                className="work-list-action"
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
                okButtonProps={{ danger: true, className: "max-md:!min-h-11" }}
                cancelButtonProps={{ className: "max-md:!min-h-11" }}
                onConfirm={() => onRemove(work.id)}
              >
                <Button variant="ghost" icon="close" small className="work-list-action !text-[var(--red)]">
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
