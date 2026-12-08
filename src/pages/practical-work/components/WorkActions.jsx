import { useRef, useState } from "react";
import { Dropdown, Popconfirm } from "antd";
import Icon from "../../../shared/components/Icon.jsx";

export default function WorkActions({ work, onEdit, onRemove, onResumeReview, busy, deleting }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const trigger = useRef(null);

  const menu = {
    items: [
      { key: "edit", label: "تعديل العمل", icon: <Icon name="edit" size={16} /> },
      ...(onResumeReview ? [{
        key: "review", label: "مراجعة المهارات", icon: <Icon name="check" size={16} />,
      }] : []),
      { key: "delete", label: "حذف العمل", icon: <Icon name="close" size={16} />, danger: true },
    ],
    onClick: ({ key }) => {
      setMenuOpen(false);
      if (key === "edit") onEdit(work);
      else if (key === "review") onResumeReview(work.id);
      else setConfirming(true);
    },
  };

  return (
    <Popconfirm
      open={confirming}
      onOpenChange={(open) => { if (!open) setConfirming(false); }}
      title="هل تريد حذف هذا العمل؟"
      description={(
        <span className="block max-w-56 [overflow-wrap:anywhere]">
          <bdi dir="auto">{work.title}</bdi>
          <span className="mt-1 block">قد تبقى المهارات المرتبطة به في ملفك بعد الحذف.</span>
        </span>
      )}
      okText="حذف العمل"
      cancelText="إلغاء"
      okButtonProps={{ danger: true, loading: deleting, className: "max-md:!min-h-11" }}
      cancelButtonProps={{ autoFocus: true, className: "max-md:!min-h-11" }}
      onCancel={() => trigger.current?.focus()}
      onConfirm={() => onRemove(work.id)}
    >
      <span className="inline-flex shrink-0">
        <Dropdown
          autoFocus
          disabled={busy || confirming}
          menu={menu}
          trigger={["click"]}
          open={menuOpen && !busy}
          onOpenChange={setMenuOpen}
        >
          <button
            ref={trigger}
            type="button"
            className="work-actions-trigger"
            aria-label={`إجراءات العمل: ${work.title}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen && !busy}
            disabled={busy}
          >
            <span aria-hidden="true">⋯</span>
          </button>
        </Dropdown>
      </span>
    </Popconfirm>
  );
}
