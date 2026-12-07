import { useRef } from "react";
import { Alert, Progress, Radio, Spin } from "antd";
import Button from "../../shared/components/Button.jsx";
import Stepper from "../../shared/components/Stepper.jsx";
import Notice from "../../shared/components/Notice.jsx";
import useInterestQuestionnaire from "./hooks/useInterestQuestionnaire.js";

export default function InterestsPage() {
  const {
    questions,
    interests,
    setAnswer,
    submit,
    missing,
    answered,
    loading,
    saving,
    draftSaving,
    draftError,
    retryDraft,
    error,
    loaded,
    retry,
  } = useInterestQuestionnaire();

  const refs = useRef({});

  return (
    <div className="max-w-3xl mx-auto">
      <Stepper step={4} />

      <div className="onboard-heading">
        <div
          className="eyebrow"
          style={{
            justifyContent: "center",
            color: "var(--purple)",
          }}
        >
          لم تحدد مجالًا بعد؟ لنستكشف اهتماماتك.
        </div>

        <h1>أي الأنشطة أقرب إليك؟</h1>

        {loaded && (
          <p>
            أكمل الأسئلة الـ{questions.length} لعرض المسارات.
            لا توجد إجابة صحيحة أو خاطئة.
          </p>
        )}
      </div>

      {loading && (
        <div style={{ textAlign: "center", padding: 40 }}>
          <Spin />
          <p className="mt16">جاري تحميل الاستبيان...</p>
        </div>
      )}

      {error && (
        <Alert
          className="mt16"
          type="error"
          showIcon
          title="حدث خطأ"
          description={error}
        />
      )}

      {!loading && !loaded && (
        <div className="actions">
          <Button onClick={retry}>
            إعادة المحاولة
          </Button>
          <Button to="/careers" variant="ghost" icon={false}>
            رجوع لسؤال المجال
          </Button>
        </div>
      )}

      {loaded && !loading && (
        <form
          onSubmit={async (event) => {
            event.preventDefault();

            const first = await submit();

            if (first !== null) {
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
              <span>
                {answered} من {questions.length} سؤالًا
              </span>
            </div>

            <Progress
              percent={
                questions.length
                  ? Math.round(
                      (answered / questions.length) * 100
                    )
                  : 0
              }
              showInfo={false}
              strokeColor="var(--purple)"
            />
          </div>

          <Notice icon="heart" className="interest-notice">
            قيّم اهتمامك بكل نشاط من 1 إلى 5
            (1 = اهتمام منخفض، 5 = اهتمام مرتفع).
            يجب الإجابة عن جميع الأسئلة.
            إذا لم تفهم نشاطًا، اختر «لا أفهم هذا النشاط»،
            ولن تدخل هذه الإجابة في حساب نسبة اهتمامك بالمسار.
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
              className={`interests-question ${
                missing.includes(question.id)
                  ? "question-error"
                  : ""
              }`}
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
                disabled={saving}
                onChange={(event) =>
                  setAnswer(question.id, event.target.value)
                }
              >
                <div className="ratings">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <Radio
                      key={value}
                      value={value}
                      className={`rating ${
                        interests[question.id] === value
                          ? "selected"
                          : ""
                      }`}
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
          {draftError ? (
  <Alert
    className="mt16"
    type="warning"
    showIcon
    title="تعذر حفظ الإجابات تلقائيًا"
    description="إجاباتك ما زالت موجودة. يرجى إعادة محاولة الحفظ."
    action={
      <button
        type="button"
        disabled={saving || draftSaving}
        onClick={retryDraft}
      >
        إعادة المحاولة
      </button>
    }
  />
) : (
  <p
    className="small mt16"
    role="status"
    style={{
      color: draftSaving || saving ? "#64748b" : "#16a34a",
    }}
  >
    {saving || draftSaving
      ? "جاري حفظ الإجابات..."
      : answered > 0
        ? "✓ تم حفظ الإجابات"
        : ""}
  </p>
)}
          <div className="actions">
{!saving && !draftSaving && !draftError && (              <Button to="/careers" variant="ghost" icon={false}>
                رجوع لسؤال المجال
              </Button>
            )}

            <Button htmlType="submit" disabled={saving}>
              {saving
                ? "جاري حفظ الإجابات..."
                : "عرض نتائج المسارات"}
            </Button>
          </div>

          <p className="small mt16">
            تظهر نسبتا المهارات والاهتمامات منفصلتين.
            يُرتب العرض بالمهارات المؤكدة إن وجدت،
            وبالاهتمامات عند عدم وجودها.
          </p>
        </form>
      )}
    </div>
  );
}