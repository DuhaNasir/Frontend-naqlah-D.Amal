
import Icon from "../../../shared/components/Icon.jsx";

export default function BenefitsSection({ benefits }) {
  return (
    <section className="benefits-section" id="benefits">
      <div className="landing-wrap landing-section">

        <div
          className="landing-section-head"
          style={{
            display: "block",
            textAlign: "right",
          }}
        >
          <div>
            <div className="eyebrow">لماذا نَقلة؟</div>

            <h2>
              تعلّمت الكثير.
              <br />
              لكن هل تعرف ما يحتاجه سوق العمل؟
            </h2>

            <p
  style={{
    width: "100%",
    maxWidth: "none",
    whiteSpace: "normal",
    overflowWrap: "break-word",
    marginTop: "24px",
    textAlign: "right",
  }}
>
  ما تتعلّمه في الجامعة هو نقطة البداية.
  تساعدك نَقلة على معرفة ما يحتاجه مسارك المهني،
  وتحديد المهارات التي تطوّرها لتقترب من سوق العمل
  بخطوات أوضح.
</p>
          </div>
        </div>

        <div className="benefits-grid">
          {benefits.map(
            ([icon, title, description], index) => (
              <article key={title}>

                <span className="benefit-count ltr">
                  0{index + 1}
                </span>

                <span
                  className={`float-icon ${
                    index === 1
                      ? "purple"
                      : index === 3
                        ? "teal"
                        : ""
                  }`}
                >
                  <Icon name={icon} size={23} />
                </span>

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
