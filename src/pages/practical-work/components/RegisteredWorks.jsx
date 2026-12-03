import { Popconfirm } from "antd";
import Button from "../../../shared/components/Button.jsx";
import EmptyState from "../../../shared/components/EmptyState.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import SkillItem from "../../../shared/components/skills/SkillItem.jsx";
import { skillKey } from "../../auth/services/demoExtraction.js";

export default function RegisteredWorks({ works, confirmed, onAdd, onEdit, onRemove }) {
  const confirmedKeys = new Set(confirmed.map(skillKey));

  return (
    <section className="card work-list-card">
      <div className="section-heading work-list-heading">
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
          <div className="activity-row work-list-item" key={work.id}>
            <div className="work-item-content">
              <span className="float-icon work-item-icon">
                <Icon name="briefcase" size={18} />
              </span>
              <div className="work-item-details">
                <h3 dir="auto">{work.title}</h3>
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
            <div className="work-item-actions">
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
