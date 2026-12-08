import Icon from "../../../shared/components/Icon.jsx";

const steps = ["بيانات العمل", "المفاهيم والتقنيات"];

export default function WorkEditorSteps({ activeStep }) {
  return (
    <nav className="stepper work-editor-steps" aria-label="خطوات تسجيل العمل">
      {steps.map((label, index) => {
        const step = index + 1;
        const completed = step < activeStep;
        const active = step === activeStep;
        return (
          <div className="step-wrapper" key={label}>
            {index > 0 && <span className="step-line" aria-hidden="true" />}
            <div className={`step ${active ? "active" : completed ? "done" : ""}`} aria-current={active ? "step" : undefined}>
              <b aria-hidden="true">{completed ? <Icon name="check" size={14} /> : step}</b>
              <span>{label}{completed && <span className="sr-only">، مكتملة</span>}</span>
            </div>
          </div>
        );
      })}
    </nav>
  );
}
