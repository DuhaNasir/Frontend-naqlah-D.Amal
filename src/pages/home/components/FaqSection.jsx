
import { Collapse } from "antd";

export default function FaqSection({ faqs }) {
  return (
    <section
      className="landing-wrap landing-section faq-section"
      id="faq"
    >

      <div>
        <div className="eyebrow">
          أسئلة شائعة
        </div>

        <h2>
          قبل أن تخطو،
          <br />
          قد تسأل.
        </h2>

        <p className="mt16">
          إجابات تساعدك على فهم رحلتك في نَقلة.
        </p>
      </div>

      <Collapse
        className="faq-collapse"
        ghost
        defaultActiveKey={["0"]}
        expandIconPlacement="end"
        items={faqs.map(([label, text], index) => ({
          key: String(index),
          label,
          children: <p>{text}</p>,
        }))}
      />

    </section>
  );
}
