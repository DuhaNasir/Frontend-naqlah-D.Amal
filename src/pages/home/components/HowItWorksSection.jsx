
import Icon from "../../../shared/components/Icon.jsx";

export default function HowItWorksSection({ steps }) {
  return (
    <section className="how-section" id="how-it-works">
      <div className="landing-wrap landing-section">

        <div className="landing-section-head">
          <div>
            <div className="eyebrow">كيف تعمل نَقلة؟</div>
            <h2>
رحلتك تبدأ بخطوات واضحة.
           
            </h2>
          </div>

          <p>
من بناء ملفك التقني إلى اختيار مسارك والحصول على خطة تعلّم تناسب نقطة بدايتك.          </p>
        </div>

        <div className="how-steps">
          {steps.map(
            ([icon, title, description], index) => (
              <article key={title}>

                <div className="how-step-number">
                  <span className="ltr">
                    0{index + 1}
                  </span>
                  <Icon name={icon} size={22} />
                </div>

                <h3>{title}</h3>

                <p>{description}</p>

              </article>
            )
          )}
        </div>

        

      </div>
    </section>
  );
}
