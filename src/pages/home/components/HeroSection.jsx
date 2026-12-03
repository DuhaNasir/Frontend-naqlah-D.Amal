import Button from "../../../shared/components/Button.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import JourneyPreview from "../JourneyPreview.jsx";
export default function HeroSection({ logged }) {
  return (
    <section className="landing-hero landing-wrap" id="home-hero">
      <div className="landing-hero-copy">
        <div className="eyebrow">من دراستك، إلى اتجاه مهني أوضح</div>
        <h1>
مهارة اليوم،
          <br />
          <span>نَقلة الغد.</span>
        </h1>
        <p>
         افهم مهاراتك، واكتشف ما تحتاجه، واختر مسارك التقني، ثم طوّر مهاراتك بخطة تعلّم واضحة وتطبيقات عملية تقرّبك من سوق العمل.
        </p>
        <div className="row wrap mt32">
          <Button to={logged ? "/dashboard" : "/auth"}>
            {logged ? "متابعة رحلتي" : "سجّل وابدأ نَقلتك"}
          </Button>
          <Button
            to="/?section=how-it-works"
            variant="secondary"
            icon="chevron"
          >
            كيف تعمل نَقلة؟
          </Button>
        </div>
       
      </div>
      <JourneyPreview />
    </section>
  );
}
