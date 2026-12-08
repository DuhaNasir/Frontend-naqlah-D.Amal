import { Checkbox } from "antd";
import SkillItem from "./SkillItem.jsx";

export default function SkillExtractionPanel({
  skills,
  selected = [],
  onChange,
  checkboxAtEnd = false,
  disabled = false,
  hiddenSource,
  status = "candidate",
  empty = "لا توجد مهارات في هذه المجموعة.",
}) {
  if (!skills.length)
    return (
      <div className="empty">
        <p>{empty}</p>
      </div>
    );
  if (status !== "candidate" || !onChange)
    return (
      <div className="chips">
        {skills.map((skill) => (
          <SkillItem
            key={typeof skill === "string" ? skill : skill.name}
            name={typeof skill === "string" ? skill : skill.name}
            status={status}
          />
        ))}
      </div>
    );
  return (
    <div className="skill-list">
      {skills.map((skill) => {
        const id = skill.id ?? skill.name;
        const checked = selected.includes(id);
        return (
          <div
            key={id}
            className={`skill-review ${checked ? "checked" : ""}`}
            dir={checkboxAtEnd ? "ltr" : undefined}
          >
            {checkboxAtEnd ? (
              <span className="name flex-1 min-w-0 break-all text-left">{skill.name}</span>
            ) : (
              <Checkbox
                checked={checked}
                disabled={disabled}
                onChange={(event) => onChange(id, event.target.checked)}
              >
                <span className="name">{skill.name}</span>
              </Checkbox>
            )}
            {(!hiddenSource || skill.source !== hiddenSource) && (
              <span className="source" dir={checkboxAtEnd ? "auto" : undefined}>
                {skill.source || "مرشحة"}
              </span>
            )}
            {!checkboxAtEnd && checked && (
              <span className="check-state">للتأكيد</span>
            )}
            {checkboxAtEnd && (
              <Checkbox
                className="skill-review-checkbox"
                aria-label={`تأكيد المهارة: ${skill.name}`}
                checked={checked}
                disabled={disabled}
                onChange={(event) => onChange(id, event.target.checked)}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
