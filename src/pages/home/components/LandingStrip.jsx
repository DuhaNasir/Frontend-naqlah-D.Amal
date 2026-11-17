import Icon from "../../../shared/components/Icon.jsx";

export default function LandingStrip() {
  return (
    <div className="landing-strip">
      <div className="landing-wrap">
        <span>
          <strong className="ltr">07</strong>مسارات تقنية أمامك
        </span>
        <span>
          <Icon name="target" />
حدد المهارات التي تنقصك
        </span>
        <span>
          <Icon name="route" />
خطة تعلّم تناسب تقدّمك        </span>
      </div>
    </div>
  );
}
