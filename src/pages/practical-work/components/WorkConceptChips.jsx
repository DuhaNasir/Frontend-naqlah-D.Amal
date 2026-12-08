import Icon from "../../../shared/components/Icon.jsx";

const labels = { pending: "مرشحة", confirmed: "مؤكدة" };

export default function WorkConceptChips({ items, onRemove, disabled = false }) {
  if (!items.length) return null;

  return (
    <ul className="chips work-concept-chips">
      {items.map(({ id, name, status, removable, pendingIds }) => (
        <li key={id} className={`badge work-concept-chip${status ? ` work-concept-chip-${status}` : ""}`}>
          <bdi dir="ltr">{name}</bdi>
          {labels[status] && (
            <span className="work-concept-status">
              {labels[status]}{status === "confirmed" && pendingIds?.length > 0 && " · ترشيح معلّق"}
            </span>
          )}
          {onRemove && removable && (
            <button
              disabled={disabled}
              type="button"
              aria-label={status === "confirmed"
                ? `استبعاد الترشيح المعلّق للمهارة المؤكدة: ${name}`
                : status === "pending" ? `إزالة المهارة المرشحة: ${name}` : `إزالة ${name}`}
              title={status === "confirmed" ? "استبعاد الترشيح المعلّق فقط" : undefined}
              className="work-concept-remove"
              onClick={() => onRemove(id)}
            >
              <Icon name="close" size={13} />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
