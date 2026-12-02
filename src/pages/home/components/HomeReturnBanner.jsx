import { Avatar } from "antd";
import Button from "../../../shared/components/Button.jsx";
import Icon from "../../../shared/components/Icon.jsx";

export default function HomeReturnBanner() {
  return (
    <div className="home-return">
      <div className="row">
        <Avatar
          aria-hidden="true"
          style={{ background: "#dbeafe", color: "var(--blue)" }}
        >
          <Icon name="route" size={18} />
        </Avatar>
        <div>
          <strong>أهلًا بعودتك.</strong>
        </div>
      </div>
      <Button to="/dashboard" icon="grid">
        الذهاب إلى لوحة التحكم
      </Button>
    </div>
  );
}
