import Icon from "../Icon.jsx";
import "./skill-item.css";
const labels = {
  candidate: "مرشحة",
  confirmed: "مؤكدة",
  pending: "مقترحة",
  covered: "غطّاها مقرر",
  missing: "ناقصة",
};

export default function SkillItem({
  name,
  status = "confirmed",
  statusLabel,
  showStatusLabel = true,
  className = "",
  trailingAction = null,
  removable = false,
  onRemove,
  removeLabel,
  removeTitle,
  disabled = false,
  indicator,
}) {
  const icon = indicator ?? (status === "confirmed" || status === "recognized"
    ? "check"
    : status === "pending" ? "clock" : null);

  return (
    <span className={`skill-chip ${status} ${className}`.trim()}>
      <span dir="ltr">{name}</span>
      {showStatusLabel && (statusLabel || labels[status]) && <span>· {statusLabel ?? labels[status]}</span>}
      {icon && <Icon name={icon} size={11} />}
      {removable && onRemove && (
        <button
          type="button"
          className="skill-chip-remove"
          aria-label={removeLabel ?? `إزالة ${name}`}
          title={removeTitle}
          disabled={disabled}
          onClick={onRemove}
        >
          <Icon name="close" size={14} />
        </button>
      )}
      {trailingAction}
    </span>
  );
}
