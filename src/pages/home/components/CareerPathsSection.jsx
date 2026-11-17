
import { Link } from "react-router-dom";
import Button from "../../../shared/components/Button.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import { careerPaths } from "../../careers/services/careerCatalog.js";

export default function CareerPathsSection({ logged }) {
  const displayedPaths = careerPaths.slice(0, 3);

  return (
    <section className="landing-wrap landing-section" id="paths">

      <div className="landing-section-head paths-section-head">

        {/* العنوان والوصف على اليمين */}
        <div className="paths-heading">
          <div className="eyebrow">
            أي اتجاه يثير فضولك؟
          </div>

          <h2>
            مسارات مختلفة.
            <br />
            والقرار يبدأ منك.
          </h2>

          <p className="paths-description">
            تعرّف على مجالات تقنية تستطيع استكشافها.
            اختيارك قابل للتغيير، وخطتك تتحرك معه.
          </p>
        </div>

        {/* زر جميع المسارات على اليسار */}
        <div className="paths-action " >
          <Button
            to="/careers"
            variant="secondary"
            small
          >
            استعراض جميع المسارات
          </Button>
        </div>

      </div>

      {/* ثلاثة مسارات + بطاقة الاستكشاف */}
      <div className="landing-paths landing-paths-preview">

        {displayedPaths.map((career, index) => (
          <Link
            key={career.id}
            to={`/careers/${career.id}`}
            className="landing-path"
          >
            <div className="spread">
              <span
                className={`float-icon ${
                  index === 1
                    ? "purple"
                    : index === 2
                      ? "teal"
                      : ""
                }`}
              >
                <Icon name={career.icon} size={21} />
              </span>

              <Icon name="arrow" size={18} />
            </div>

            <h3>{career.name}</h3>

            <span className="career-en">
              {career.en}
            </span>

            <p>{career.desc}</p>

            <span className="text-link">
              تعرّف على المسار
              <Icon name="chevron" size={14} />
            </span>
          </Link>
        ))}

        {/* بطاقة الطالب الذي لم يحدد مساره */}
        <article className="landing-path path-invitation">
          <span className="float-icon">
            <Icon name="spark" size={22} />
          </span>

          <h3>لم تحدد مجالك بعد؟</h3>

          <p>
            أكمل استبيان الاهتمامات بعد التسجيل،
            وقارن خياراتك بوضوح.
          </p>

          <Button
            to={logged ? "/careers" : "/auth"}
            small
          >
            ابدأ الاستكشاف
          </Button>
        </article>

      </div>

    </section>
  );
}
