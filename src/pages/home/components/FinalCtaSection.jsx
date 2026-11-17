import Button from "../../../shared/components/Button.jsx";

export default function FinalCtaSection({ logged }) {
  return (
    <section className="landing-wrap landing-final">
      <div>
        <div className="eyebrow">خطوة صغيرة، باتجاه أوضح</div>
        <h2>
          ابدأ بما تعرفه.
          <br />
          وابنِ ما تحتاجه.
        </h2>
        <p>سيرتك، مهاراتك، وفضولك؛ نقطة بداية تكفي.</p>
      </div>
      <div>
        <Button to={logged ? "/dashboard" : "/auth"}>
          {logged ? "الذهاب إلى لوحة التحكم" : "أنشئ حسابك وابدأ"}
        </Button>
        
      </div>
    </section>
  );
}
