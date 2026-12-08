import Button from "../../../shared/components/Button.jsx";
import SkillItem from "../../../shared/components/skills/SkillItem.jsx";

export default function WorkSkillVerificationResult({
  recognizedSkills = [],
  unsupportedSkills = [],
  onSave,
  onBack,
  busy = false,
}) {
  return (
    <section className="work-verification-result" aria-labelledby="work-verification-title">
      <h2 id="work-verification-title">التحقق من المهارات</h2>
      <p className="work-concept-instruction">تحققنا من المهارات التي أدخلتها في عملك.</p>

      <section aria-labelledby="recognized-skills-title">
        <h3 id="recognized-skills-title">المهارات التي تم التعرف عليها</h3>
        {recognizedSkills.length ? (
          <ul className="chips work-verification-chips">
            {recognizedSkills.map((name, index) => (
              <li className="min-w-0 max-w-full" key={`${name}-${index}`}>
                <SkillItem name={name} status="recognized" indicator="check" showStatusLabel={false}
                  className="skill-item-compact" />
              </li>
            ))}
          </ul>
        ) : <p className="small">لم يتم التعرف على مهارات بعد.</p>}
      </section>

      {unsupportedSkills.length > 0 && (
        <section aria-labelledby="unsupported-skills-title">
          <h3 id="unsupported-skills-title">مهارات غير مدعومة حاليًا</h3>
          <ul className="work-unsupported-skills">
            {unsupportedSkills.map((name, index) => (
              <li key={`${name}-${index}`}><bdi dir="auto">{name}</bdi></li>
            ))}
          </ul>
          <p className="small">يمكنك حفظ عملك، لكن هذه المهارات لن تُضاف إلى ملفك المهاري.</p>
        </section>
      )}

      <div className="work-editor-actions">
        <Button small variant="secondary" icon={false} disabled={busy} onClick={onBack}>السابق</Button>
        <Button small loading={busy} disabled={busy || !onSave} onClick={onSave}>حفظ العمل</Button>
      </div>
    </section>
  );
}
