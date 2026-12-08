import { mockAuthEnabled } from "../auth/services/authMode.js";
import {
  questionnaireReady,
  rankCareers,
  rankingMode,
  skillMatch,
  interestMatch,
} from "./services/careerMatching.js";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Spin } from "antd";
import CareerCard from "./components/CareerCard.jsx";
import { careerPaths } from "./services/careerCatalog.js";
import useCareerRecommendations from "./hooks/useCareerRecommendations.js";
import { useNaqlah } from "../../shared/context/NaqlahContext.jsx";
import Button from "../../shared/components/Button.jsx";
import Badge from "../../shared/components/Badge.jsx";
import Notice from "../../shared/components/Notice.jsx";
import Stepper from "../../shared/components/Stepper.jsx";

export default function CareersPage() {
  const { state, patch } = useNaqlah();
  const navigate = useNavigate();
  const results = useRef(null);

const ready = mockAuthEnabled
  ? questionnaireReady(state)
  : state.interestSubmitted === true;
  const show =
    !state.logged ||
    state.pathMode === "direct" ||
    (state.pathMode === "interest" && ready);

const live = useCareerRecommendations(
  !mockAuthEnabled && state.logged && show
);

const mode = mockAuthEnabled
  ? rankingMode(state)
  : live.mode;

const loading = !mockAuthEnabled && live.loading;

const loaded = mockAuthEnabled || live.loaded;

const error = mockAuthEnabled ? "" : live.error;

const retry = live.retry;

const displayedCareers = !state.logged
  ? careerPaths
  : mockAuthEnabled
    ? rankCareers(state).map((career) => ({
        ...career,
        skillMatch: skillMatch(career, state.confirmed),
        interestMatch: interestMatch(career, state),
      }))
    : live.careers;
  useEffect(() => {
    if (state.pathMode === "direct") {
      results.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [state.pathMode]);

  const discover = () => {
    patch({
      pathMode: "interest",
      interestSubmitted: false,
    });

    navigate("/interests");
  };

  return (
    <div className="public-container">

      {state.logged && state.onboarding && (
        <Stepper step={4} />
      )}

      {(!state.logged || !ready) && (
        <div className="careers-intro">
          <div
            className="eyebrow"
            style={{ justifyContent: "center" }}
          >
            {state.logged
              ? "الخطوة التالية، قرارك"
              : "اكتشف احتمالاتك"}
          </div>

          <h1>
            {state.logged
              ? "هل أنت مهتم بمجال تقني معين؟"
              : "ستة مسارات، وبدايات كثيرة."}
          </h1>

          <p>
            {state.logged
              ? "اختر إجابتك أولًا. إن لم تحدد مجالًا بعد، يساعدك الاستبيان على استكشاف اهتماماتك."
              : "تعرّف على المسارات، ثم أنشئ حسابك لتراجع مهاراتك وتبني خطتك."}
          </p>
        </div>
      )}

      {state.logged && !ready && (
        <section
          className="path-question"
          aria-label="اختيار طريقة تحديد المسار"
        >
          <div className="decision">

            <button
              className={`choice-card ${
                state.pathMode === "direct"
                  ? "selected"
                  : ""
              }`}
              aria-pressed={state.pathMode === "direct"}
              onClick={() => patch({ pathMode: "direct" })}
            >
              <span className="choice-radio" />

              <div>
                <strong>نعم، مهتم بمجال معين</strong>
                <p>
                  اختر المسار لنراجع المهارات المتطابقة والناقصة.
                </p>
              </div>
            </button>

            <button
              className={`choice-card ${
                state.pathMode === "interest"
                  ? "selected"
                  : ""
              }`}
              aria-pressed={state.pathMode === "interest"}
              onClick={discover}
            >
              <span className="choice-radio" />

              <div>
                <strong>لا، أريد اكتشاف المجال المناسب</strong>
                <p>
                  أكمل استبيان الاهتمامات أولًا، ثم قارن المسارات.
                </p>
              </div>
            </button>

          </div>

          {state.pathMode === "interest" && !ready && (
            <Notice icon="heart" className="mt24">
              أكمل الاستبيان لعرض النتائج. يجب الإجابة عن
              جميع الأسئلة، ويمكن اختيار «لا أفهم هذا النشاط»
              عند الحاجة.

              <div className="mt16">
                <Button small onClick={discover}>
                  متابعة الاستبيان
                </Button>
              </div>
            </Notice>
          )}

          {!state.pathMode && (
            <p className="small mt16">
              ستظهر المسارات بعد اختيار «نعم»، أو بعد
              إكمال الاستبيان عند اختيار «لا».
            </p>
          )}
        </section>
      )}

      {show && (
        <>
          {state.logged && loading && (
            <div
              style={{
                textAlign: "center",
                padding: 40,
              }}
            >
              <Spin />
              <p className="mt16">
                جاري تحميل التوصيات...
              </p>
            </div>
          )}

          {state.logged && error && (
            <>
              <Alert
                className="mt16"
                type="error"
                showIcon
                title="تعذر تحميل التوصيات"
                description={error}
              />

              <div className="actions">
                <Button onClick={retry}>
                  إعادة المحاولة
                </Button>
              </div>
            </>
          )}

          {(!state.logged || (loaded && !loading)) && (
            <>
              <div className="careers-toolbar" ref={results}>
                <div className="row wrap">
                  <h2>
                    المسارات المهنية{" "}
                    <span className="small muted">
                      / {String(displayedCareers.length).padStart(2, "0")}
                    </span>
                  </h2>

                  {state.logged && (
                    <Badge
                      color={
                        mode === "skills"
                          ? "blue"
                          : mode === "interest"
                            ? "purple"
                            : ""
                      }
                    >
                      {mode === "skills"
                        ? "الترتيب حسب المهارات"
                        : mode === "interest"
                          ? "الترتيب حسب الاهتمامات"
                          : "دون ترتيب تطابق"}
                    </Badge>
                  )}
                </div>

                {state.logged && ready && (
                  <Button
                    small
                    variant="ghost"
                    icon="edit"
                    onClick={discover}
                  >
                    تعديل إجابات الاستبيان
                  </Button>
                )}
              </div>

              {state.logged && (
                <Notice tone="neutral" className="mb24">
                  {mode === "skills"
                    ? "لديك مهارات مؤكدة؛ لذلك تُرتب المسارات بحسب تطابق المهارات، حتى بعد إكمال الاستبيان."
                    : mode === "interest"
                      ? "لا توجد مهارات مؤكدة؛ لذلك تُرتب المسارات بحسب إجابات الاهتمامات."
                      : "لا توجد نتائج تطابق قابلة للترتيب؛ اختر مسارًا مباشرة."}

                  {" "}النسبتان مستقلتان ولا تُجمعان.
                  ويمكنك اختيار أي مسار.
                </Notice>
              )}

              <div className="career-grid">
                {displayedCareers.map((career, index) => (
                  <CareerCard
                    key={career.id}
                    career={career}
                    state={state}
                    mode={mode}
                    top={
                      index === 0 &&
                      (
                        mode === "skills"
                          ? career.skillMatch != null
                          : mode === "interest"
                            ? career.interestMatch != null
                            : false
                      )
                    }
                  />
                ))}
              </div>

              <p className="small mt24">
                المهارات التعريفية المعروضة في البطاقات
                أمثلة محلية مؤقتة، وليست بديلًا عن نتائج
                تحليل فجوة المهارات.
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}