import { useNaqlah } from "../../shared/context/NaqlahContext.jsx";
import PageHeader from "../../shared/components/PageHeader.jsx";
import Button from "../../shared/components/Button.jsx";
import ProfilePersonalCard from "./components/ProfilePersonalCard.jsx";
import ProfileSkillsCard from "./components/ProfileSkillsCard.jsx";

export default function ProfilePage() {
  const { state: { cv } } = useNaqlah();

  return (
    <>
      <PageHeader
        title="ملفك، كما تعرفه أنت."
        subtitle="راجع مهاراتك ومصادرها، وحدّثها مع كل تجربة جديدة."
      />
      <div className="profile-grid items-start">
        <div className="stack">
          <ProfilePersonalCard />
          <section className="card" aria-labelledby="profile-cv-title">
            <h3 id="profile-cv-title">السيرة الذاتية</h3>
            <p className="small mt8 [overflow-wrap:anywhere]" dir="auto">
              {cv || "لم تُضف سيرة ذاتية بعد"}
            </p>
            <div className="mt16">
              <Button
                to="/onboarding/cv"
                small
                variant="secondary"
                icon="upload"
              >
                {cv ? "تغيير السيرة" : "رفع سيرة ذاتية"}
              </Button>
            </div>
          </section>
        </div>
        <ProfileSkillsCard />
      </div>
    </>
  );
}
