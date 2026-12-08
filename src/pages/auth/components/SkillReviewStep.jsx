import { Form, Input } from "antd";
import { useLocation, useNavigate } from "react-router-dom";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { questionnaireReady } from "../../careers/services/careerMatching.js";
import { mockAuthEnabled } from "../services/authMode.js";
import { useLiveSkillReview } from "../hooks/useLiveSkillReview.js";
import { LiveReviewFields } from "./LiveCvFields.jsx";
import Button from "../../../shared/components/Button.jsx";
import SkillExtractionPanel from "../../../shared/components/skills/SkillExtractionPanel.jsx";
import { useSkillReview } from "../hooks/useSkillReview.js";
import { manualSkillSource } from "../services/demoExtraction.js";
import OnboardingFrame from "./OnboardingFrame.jsx";

export default function SkillReviewStep() {
  return mockAuthEnabled ? <MockSkillReviewStep /> : <LiveSkillReviewStep />;
}

function LiveSkillReviewStep() {
  const { state, patch, studentId } = useNaqlah();
  const { state: locationState } = useLocation();
  const navigate = useNavigate();
  const extraction = locationState?.studentId === studentId ? locationState : null;
  const review = useLiveSkillReview({
    sourceId: extraction?.sourceId,
    candidateIds: extraction?.candidateIds,
    onComplete: () => {
      if (state.onboarding) {
        patch((previous) => ({
          pathMode: questionnaireReady(previous) ? (previous.pathMode === "direct" ? "direct" : "interest") : "",
        }));
      }
      navigate(state.onboarding ? "/careers" : "/profile");
    },
  });

  return (
    <OnboardingFrame
      step={3}
      title="أنت أدرى بمهاراتك."
      subtitle="حدّد المهارات المستخرجة التي تتقنها، ثم احفظ اختياراتك للمتابعة."
    >
      <div className="grid lg:justify-center lg:grid-cols-[minmax(0,calc(100%_-_290px_-_1.5rem))]">
        <section className="card skill-review-card">
          <div className="spread mb-4">
            <h2>مراجعة المهارات</h2>
            <div className="text-center" aria-live="polite">
              <div className="big-number teal">{review.selected.length}</div>
              <p className="small">مهارات</p>
            </div>
          </div>
          <LiveReviewFields review={review} />
          <div className="actions">
            <Button to={state.onboarding ? "/onboarding/cv" : "/profile"} variant="ghost" icon={false}>
              رجوع
            </Button>
            <Button onClick={review.submit} loading={review.saving} disabled={review.loading || review.unavailable}>
              {review.selected.length ? "تأكيد والمتابعة" : "المتابعة دون مهارات"}
            </Button>
          </div>
        </section>
      </div>
    </OnboardingFrame>
  );
}

function MockSkillReviewStep() {
  const [form] = Form.useForm();
  const { fromCv, skills, selected, backTo, submit, addSkill, changeSelection } = useSkillReview(
    () => form.resetFields(),
  );

  return (
    <OnboardingFrame
      step={3}
      title="أنت أدرى بمهاراتك."
      subtitle={
        fromCv
          ? "استخرجنا هذه المهارات من سيرتك الذاتية. حدّد المهارات التي تتقنها، ويمكنك إضافة مهارات أخرى."
          : "أضف المهارات التقنية التي تتقنها، وراجع المهارات التي أضفتها قبل الانتقال للخطوة التالية."
      }
    >
      <div className="grid lg:justify-center lg:grid-cols-[minmax(0,calc(100%_-_290px_-_1.5rem))]">
        <section className="card skill-review-card">
          <div className={fromCv ? "spread" : "spread mb-4"}>
            <h2>مراجعة المهارات</h2>
            <div className="text-center" aria-live="polite">
              <div className="big-number teal">{selected.length}</div>
              <p className="small">مهارات</p>
            </div>
          </div>
          {fromCv && (
            <div className="skill-toolbar">
            </div>
          )}
          <SkillExtractionPanel
            skills={skills}
            hiddenSource={manualSkillSource}
            selected={selected}
            onChange={changeSelection}
            checkboxAtEnd
            empty="ابدأ بمهارة واحدة، مثل JavaScript أو SQL. ويمكنك الاستمرار دون مهارات أيضًا."
          />
          <Form
            form={form}
            onFinish={addSkill}
            className="add-skill"
            layout="inline"
          >
            <Form.Item
              name="skill"
              validateFirst
              rules={[
                {
                  required: true,
                  whitespace: true,
                  message: "اكتب اسم مهارة.",
                },
                {
                  pattern: /^(?=.*[A-Za-z])[ -~]+$/,
                  message: "اكتب اسم المهارة بالإنجليزية، مثل JavaScript أو C++.",
                },
              ]}
              style={{ flex: 1, margin: 0 }}
            >
              <Input
                placeholder="أضف مهارة تقنية، مثل Git"
                aria-label="اسم المهارة"
                maxLength={60}
              />
            </Form.Item>
            <Button htmlType="submit" variant="secondary" icon="plus">
              إضافة
            </Button>
          </Form>
          <div className="actions">
            <Button
              to={backTo}
              variant="ghost"
              icon={false}
            >
              رجوع
            </Button>
            <Button onClick={submit}>
              {selected.length ? "تأكيد والمتابعة" : "المتابعة دون مهارات"}
            </Button>
          </div>
        </section>
      </div>
    </OnboardingFrame>
  );
}
