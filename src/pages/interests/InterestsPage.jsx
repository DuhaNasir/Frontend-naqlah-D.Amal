
import { useRef } from "react";
import { Alert, Progress, Radio } from "antd";
import Button from "../../shared/components/Button.jsx";
import Stepper from "../../shared/components/Stepper.jsx";
import Notice from "../../shared/components/Notice.jsx";
import { careerPaths } from "../careers/services/careerCatalog.js";
import useInterestQuestionnaire from "./hooks/useInterestQuestionnaire.js";

const questions = careerPaths.flatMap((career) => career.questions);

export default function InterestsPage() {
  const { interests, setAnswer, submit, missing, answered } =
    useInterestQuestionnaire();
  const refs = useRef({});
  return (
    <div className="max-w-3xl mx-auto">
      <Stepper step={4} />
      <div className="onboard-heading">
        <div
          className="eyebrow"
          style={{ justifyContent: "center", color: "var(--purple)" }}
        >
          لم تحدد مجالًا بعد؟ لنستكشف اهتماماتك.
        </div>
        <h1>أي الأنشطة أقرب إليك؟</h1>
<p>أكمل الأسئلة الـ{questions.length} لعرض المسارات. لا توجد إجابة صحيحة أو خاطئة.</p>      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const first = submit();
          if (first) {
            refs.current[first]?.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
            refs.current[first]
              ?.querySelector("input")
              ?.focus({ preventScroll: true });
          }
        }}
      >
        <div className="survey-progress">
          <div className="spread">
            <strong>استبيان الاهتمامات</strong>
<span>{answered} من {questions.length} سؤالًا</span>          </div>
          <Progress
percent={Math.round((answered / questions.length) * 100)}            showInfo={false}
            strokeColor="var(--purple)"
          />
        </div>
        <Notice icon="heart" className="interest-notice">
        قيّم اهتمامك بكل نشاط من 1 إلى 5 (1 = اهتمام منخفض، 5 = اهتمام مرتفع).
       يجب الإجابة عن جميع الأسئلة. إذا لم تفهم نشاطًا، اختر «لا أفهم هذا
       النشاط»، ولن تدخل هذه الإجابة في حساب نسبة اهتمامك بالمسار.
        </Notice>
        {missing.length > 0 && (
          <Alert
            className="mt16"
            type="error"
            showIcon
            title={`أجب عن جميع الأسئلة قبل عرض النتائج. تبقى ${missing.length} أسئلة.`}
          />
        )}
        {questions.map((question, index) => (
          <section
            key={question.id}
            className={`interests-question ${missing.includes(question.id) ? "question-error" : ""}`}
            ref={(element) => {
              refs.current[question.id] = element;
            }}
          >
            <h3 id={`question-${question.id}`}>
              <span className="question-n">
                {String(index + 1).padStart(2, "0")}
              </span>
              {question.text}
            </h3>

<details className="question-example">
  <summary
    style={{
      cursor: "pointer",
      color: "var(--purple)",
      fontWeight: 600,
      listStyle: "none",
    }}
  >
    💡 عرض مثال من الواقع
  </summary>

  <p style={{ marginTop: 10, lineHeight: 1.9 }}>
    {question.example}
  </p>
</details>

{missing.includes(question.id) && (
  <p
    style={{
      color: "#dc2626",
      fontSize: "13px",
      marginBottom: "12px",
    }}
  >
    يرجى الإجابة على هذا السؤال قبل عرض النتائج.
  </p>
)}
            <Radio.Group
              className="survey-radios"
              aria-labelledby={`question-${question.id}`}
              aria-required="true"
              name={`interest-${question.id}`}
              value={interests[question.id]}
              onChange={(event) => setAnswer(question.id, event.target.value)}
            >
              <div className="ratings">
                {[1, 2, 3, 4, 5].map((value) => (
                  <Radio
                    key={value}
                    value={value}
                    className={`rating ${interests[question.id] === value ? "selected" : ""}`}
                  >
                    {value}
                  </Radio>
                ))}
              </div>
              <div className="rating-labels">
                <span>لا يثير اهتمامي</span>
                <span>يثير اهتمامي جدًا</span>
              </div>
              <Radio value={0} className="unknown">
                لا أفهم هذا النشاط
              </Radio>
            </Radio.Group>
          </section>
        ))}
        <div className="actions">
          <Button to="/careers" variant="ghost" icon={false}>
            رجوع لسؤال المجال
          </Button>
          <Button htmlType="submit">عرض نتائج المسارات</Button>
        </div>
        <p className="small mt16">
          تظهر نسبتا المهارات والاهتمامات منفصلتين. يُرتب العرض بالمهارات
          المؤكدة إن وجدت، وبالاهتمامات عند عدم وجودها.
        </p>
      </form>
    </div>
  );
}
