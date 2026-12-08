import SkillItem from "../../../shared/components/skills/SkillItem.jsx";

export default function WorkConceptChips({ items, onRemove, disabled = false, className = "" }) {
  if (!items.length) return null;

  return (
    <ul className={`chips work-concept-chips ${className}`.trim()}>
      {items.map(({ id, name, status, removable, pendingIds }) => (
        <li key={id} className="min-w-0 max-w-full">
          <SkillItem
            name={name}
            status={status ?? "editable"}
            showStatusLabel={false}
            className="skill-item-compact"
            removable={Boolean(onRemove && removable)}
            disabled={disabled}
            removeLabel={status === "confirmed"
              ? `استبعاد المهارة المقترحة فقط: ${name}`
              : status === "pending" ? `إزالة المهارة المقترحة: ${name}` : `إزالة ${name}`}
            removeTitle={status === "confirmed" && pendingIds?.length ? "سيُستبعد المقترح فقط" : undefined}
            onRemove={() => onRemove?.(id)}
          />
        </li>
      ))}
    </ul>
  );
}
