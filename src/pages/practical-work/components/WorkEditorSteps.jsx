import Icon from "../../../shared/components/Icon.jsx";

const steps = ["بيانات العمل", "المهارات"];

export default function WorkEditorSteps({ activeStep, labels = steps, ariaLabel = "خطوات العمل" }) {
  return (
    <nav className="stepper work-editor-steps" aria-label={ariaLabel}>
      {labels.map((label, index) => {
        const step = index + 1;
        const completed = step < activeStep;
        const active = step === activeStep;
        return (
          <div className="step-wrapper" key={label}>
            <div className={`step ${active ? "active" : completed ? "done" : ""}`} aria-current={active ? "step" : undefined}>
              <b aria-hidden="true">{completed ? <Icon name="check" size={14} /> : step}</b>
              <span>{label}{completed && <span className="sr-only">، مكتملة</span>}</span>
            </div>
            {index < steps.length - 1 && <span className="step-line" aria-hidden="true" />}
          </div>
        );
      })}
    </nav>
  );
}
