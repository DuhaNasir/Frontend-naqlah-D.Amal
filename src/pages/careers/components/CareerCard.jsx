import Button from "../../../shared/components/Button.jsx";
import Badge from "../../../shared/components/Badge.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import MatchIndicator from "../../../shared/components/skills/MatchIndicator.jsx";

export default function CareerCard({ career, state, top, mode }) {
  return (
    <article className="career-card" data-career={career.id}>
      <div className="career-icon">
        <Icon name={career.icon} size={24} />
      </div>

      {top && mode && (
        <span className="rank">
          أعلى تطابق {mode === "skills" ? "مهارات" : "اهتمامات"}
        </span>
      )}

      <h3>{career.name}</h3>

      <div className="career-en">{career.en}</div>

      <p>{career.desc}</p>

      <div className="chips">
        {career.skills.slice(0, 3).map((skill) => (
          <Badge key={skill}>{skill}</Badge>
        ))}
      </div>

      {state.logged && (
        <div className="match-pair">
          <MatchIndicator
            value={career.skillMatch ?? null}
            reason="نسبة تطابق المهارات غير متاحة"
          />

          <MatchIndicator
            kind="interest"
            value={career.interestMatch ?? null}
            reason="نسبة تطابق الاهتمامات غير متاحة"
          />
        </div>
      )}

      <Button
        to={`/careers/${career.id}`}
        variant="secondary"
      >
        استكشاف المسار
      </Button>
    </article>
  );
}