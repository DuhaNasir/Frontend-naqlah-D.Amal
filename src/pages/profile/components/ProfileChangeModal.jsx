import { Modal } from "antd";
import "./profile-skills.css";

export default function ProfileChangeModal({ title, onCancel, footer, children }) {
  return (
    <Modal
      title={title}
      open
      centered
      onCancel={onCancel}
      classNames={{
        root: "profile-skills-modal",
        container: "max-md:!p-4",
        header: "pe-10",
        close: "max-md:!size-11",
        body: "max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain",
      }}
      footer={<div className="flex flex-wrap justify-end gap-2">{footer}</div>}
    >
      {children}
    </Modal>
  );
}
