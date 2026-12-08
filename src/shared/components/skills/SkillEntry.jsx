import { Input } from "antd";
import "./skill-entry.css";

export function SkillEntry({ children, className = "" }) {
  return <div className={`skill-entry ${className}`.trim()}>{children}</div>;
}

export function SkillEntryInput({ className = "", ...props }) {
  return <Input {...props} className={`skill-entry-input ${className}`.trim()} />;
}
