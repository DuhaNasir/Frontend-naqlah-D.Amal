export default function AboutSection() {
  return (
    <section
      className="landing-wrap landing-section about-section"
      id="about"
    >
      <div>
        <div className="eyebrow">عن نَقلة</div>
        <h2>
          تعلمت الكثير.
          <br />
          لكن من أين تبدأ مهنيًا؟
        </h2>
        <p className="mt24">
نَقلة منصة إرشاد مهني لطلاب تخصصات الحاسب في المملكة العربية السعودية، تساعدك على فهم مهاراتك، واستكشاف المسارات التقنية، ومعرفة المهارات التي تحتاج إلى تطويرها للاستعداد لسوق العمل.

        </p>
        <p className="mt16">
          هدفنا أن تصبح الخطوة لتالية واضحة: مسار تستكشفه، ومهارة تبنيها،
          وعمل تطبيقي تتقدم به.
        </p>
      </div>
      <div className="about-questions">
        {[
          ["ما المهارات التي أمتلكها؟", "اجمع مهاراتك وراجعها لتعرف ما يمكنك البناء عليه."],
          ["ما الذي أحتاج إلى تعلّمه؟", "تعرّف على متطلبات مسارك والمهارات التي تحتاج إلى تطويرها."],
          ["كيف أبدأ بالتقدّم؟", "اتبع خطة تعلّم واضحة، وطبّق ما تتعلّمه عمليًا."],
        ].map(([title, description], index) => (
          <div key={title}>
            <span>0{index + 1}</span>
            <h3>{title}</h3>
            <p>{description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
