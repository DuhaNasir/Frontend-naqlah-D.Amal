import { Avatar } from "antd";
import Button from "../../../shared/components/Button.jsx";

export default function HomeReturnBanner({ name, avatar }) {
  return (
    <div className="home-return">
      <div className="row">
        <Avatar
          src={avatar || undefined}
          style={{ background: "#dbeafe", color: "var(--blue)" }}
        >
          {name?.[0] || "ن"}
        </Avatar>
        <div>
          <strong>
            أهلًا بعودتك، {name?.split(" ")[0] || "طالبنا"}.
          </strong>
          <p className="small">مسارك وإنجازك محفوظان. تابع من حيث توقفت.</p>
        </div>
      </div>
      <Button to="/dashboard" icon="grid">
        الذهاب إلى لوحة التحكم
      </Button>
    </div>
  );
}
