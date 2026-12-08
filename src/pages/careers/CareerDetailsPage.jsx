import { mockAuthEnabled } from "../auth/services/authMode.js";
import useLiveCareerDetails from "./hooks/useLiveCareerDetails.js";
import { mapCareerGap } from "./services/careerMapper.js";
import { Alert, Spin } from "antd";
import { App, Progress } from "antd";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { getCareer } from "./services/careerCatalog.js";
import { selectCareer } from "./services/careerSelection.js";
import {
  interestMatch,
  questionnaireReady,
  skillGap,
  skillMatch,
} from "./services/careerMatching.js";
import { useNaqlah } from "../../shared/context/NaqlahContext.jsx";
import Button from "../../shared/components/Button.jsx";
import Badge from "../../shared/components/Badge.jsx";
import Notice from "../../shared/components/Notice.jsx";
import Icon from "../../shared/components/Icon.jsx";
import Stepper from "../../shared/components/Stepper.jsx";
import SkillItem from "../../shared/components/skills/SkillItem.jsx";
import ErrorState from "../../shared/components/ErrorState.jsx";

export default function CareerDetailsPage() {
  const { id } = useParams();
  const { state, patch } = useNaqlah();
  const { modal, message } = App.useApp();
  const navigate = useNavigate();

const isLive = !mockAuthEnabled && state.logged;

const ready = mockAuthEnabled
  ? questionnaireReady(state)
  : state.interestSubmitted === true;

const canOpen =
  !state.logged ||
  state.pathMode === "direct" ||
  (state.pathMode === "interest" && ready);

const live = useLiveCareerDetails(
  id,
  isLive && canOpen
);

const career = isLive
  ? live.career
  : getCareer(
      id === "software-engineering" ? "web" : id
    );

if (!canOpen) {
  return <Navigate to="/careers" replace />;
}

if (isLive && live.invalidPath) {
  return <ErrorState title="المسار غير موجود." />;
}

if (isLive && live.loading) {
  return (
    <div style={{ textAlign: "center", padding: 40 }}>
      <Spin />
      <p className="mt16">
        جاري تحميل تفاصيل المسار...
      </p>
    </div>
  );
}

if (isLive && live.error) {
  return (
    <div className="public-container">
      <Alert
        type="error"
        showIcon
        title={live.error}
      />
      <div className="actions">
        <Button onClick={live.retry}>
          إعادة المحاولة
        </Button>
        <Button to="/careers" variant="ghost">
          جميع المسارات
        </Button>
      </div>
    </div>
  );
}

if (!career) {
  return <ErrorState title="المسار غير موجود." />;
}


const liveGap = isLive
  ? mapCareerGap(career.gap)
  : null;

const gap = isLive
  ? liveGap?.state === "conventional"
    ? liveGap
    : null
  : state.logged
    ? skillGap(career, state.confirmed)
    : null;

const interest = isLive
  ? career.interestMatch
  : state.logged
    ? interestMatch(career, state)
    : null;

const skillPercent = isLive
  ? career.skillMatch
  : state.logged
    ? skillMatch(career, state.confirmed)
    : null;

const requiredCount = isLive
  ? liveGap?.required?.length ?? 0
  : career.skills.length;

const foundationalSkills = isLive
  ? liveGap?.foundationalSkills ?? []
  : career.skills;

if (isLive && !liveGap) {
  return <ErrorState title="تعذر تحميل تحليل المهارات." />;
}

  
const commit = async () => {
  if (isLive) {
    if (live.saving) return;

    try {
      await live.select();
    } catch (error) {
      message.error(
        "تعذر حفظ اختيار المسار. حاول مرة أخرى."
      );
      throw error;
    }
  }

  patch(selectCareer(career.id));

  message.success(
    isLive
      ? "تم حفظ اختيار المسار بنجاح."
      : "خطتك جاهزة للتجربة. إنجازك السابق محفوظ."
  );

  navigate("/roadmap");
};

  
const hasDifferentPath = isLive
  ? live.selectedPathId != null &&
    live.selectedPathId !== career.pathId
  : Boolean(state.path && state.path !== career.id);

const choose = () => {
  if (isLive && live.saving) return;

  if (
    hasDifferentPath &&
    Object.keys(state.completed).length
  ) {
    modal.confirm({
      title: "تغيير المسار، والاحتفاظ بإنجازك",
      content: `مسارك الجديد: ${career.name}. تبقى الأنشطة المكتملة في سجل إنجازك، وتتغير الأنشطة غير المكتملة حسب متطلبات المسار.`,
      okText: "اعتماد المسار الجديد",
      cancelText: "الرجوع",
      onOk: commit,
    });
  } else {
    commit().catch(() => {});
  }
};

  return (
    <div className="public-container">
      {state.logged && state.onboarding && <Stepper step={4} />}
      <Link className="text-link mb24" to="/careers">
        <Icon name="chevron" size={15} />
        جميع المسارات
      </Link>
      <section className="detail-heading">
        <span className="float-icon">
          <Icon name={career.icon} size={32} />
        </span>
        <div>
          <span className="career-en">{career.en}</span>
          <h1>{career.name}</h1>
          <p>{career.desc}</p>
        </div>
      </section>
      <div className="grid gap-6 mt-6 lg:grid-cols-[1.5fr_1fr] items-start">
        <section className="card">
          <div className="spread">
            <h2>{gap ? "صورة مهاراتك لهذا المسار" : "ابدأ من الأساسيات"}</h2>
            <Badge color={gap ? "blue" : "teal"}>
              {gap ? "حسب مهاراتك المؤكدة" : "خطة تأسيسية"}
            </Badge>
          </div>
          {gap ? (
            <>
              <div className="match-card">
                <Progress
                  type="circle"
                  percent={skillPercent}
                  size={100}
                  strokeColor="var(--blue)"
                />
                <div>
                  <span className="match-label">تطابق المهارات</span>
                  <h3 className="mt8">
                   {gap.matched.length} من {requiredCount} مهارات مطلوبة                  </h3>
                  <p className="small mt8">يُحسب من المهارات فقط.</p>
                </div>
              </div>
              <div className="gap-section">
                <h3 className="teal">
                  <Icon name="check" size={17} />
                  المهارات المتطابقة{" "}
                  <Badge color="teal">{gap.matched.length}</Badge>
                </h3>
                {gap.matched.length ? (
                  <div className="chips">
                    {gap.matched.map((skill) => (
                      <SkillItem key={skill} name={skill} />
                    ))}
                  </div>
                ) : (
                  <p className="small">
                    لا توجد مهارات مؤكدة متطابقة لهذا المسار حتى الآن.
                  </p>
                )}
              </div>
              <div className="gap-section">
                <h3 className="amber">
                  <Icon name="target" size={17} />
                  مهارات ستبنيها{" "}
                  <Badge color="amber">{gap.missing.length}</Badge>
                </h3>
                {gap.missing.length ? (
                  <div className="chips">
                    {gap.missing.map((skill) => (
                      <SkillItem key={skill} name={skill} status="missing" />
                    ))}
                  </div>
                ) : (
                  <p className="small teal">
                    يمكنك التركيز على التطبيق العملي.
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="foundation">
                <div className="row teal">
                  <Icon name="route" size={22} />
                  <h3>لست بحاجة إلى خبرة لتبدأ</h3>
                </div>
                <p>
                  لم تؤكد مهارات بعد؛ لذلك لن نعرض نسبة تطابق أو نحسب فجوة
                  مهارات. ستبدأ بخطة تأسيسية لهذا المسار.
                </p>
                <Button
                  to={state.logged ? "/onboarding/skills" : "/auth"}
                  variant="secondary"
                  icon="plus"
                >
                  {state.logged ? "إضافة مهارات أولًا" : "إنشاء حساب"}
                </Button>
              </div>
              <h3 className="mt24">أمثلة على ما ستتعلمه</h3>
              <div className="chips mt16">
                {foundationalSkills.map((skill) => (
                  <Badge key={skill}>{skill}</Badge>
                ))}
              </div>
            </>
          )}
          {interest !== null && (
            <Notice icon="heart" className="mt24 interest-notice">
              <strong>
                تطابق الاهتمامات: <span className="ltr">{interest}%</span>
              </strong>
              <p className="small purple">
                مؤشر مستقل من إجاباتك، ولا يُجمع مع تطابق المهارات.
              </p>
            </Notice>
          )}
        </section>
        <aside className="card">
          <div className="eyebrow">خطوتك القادمة</div>
          <h2>{gap ? "خطة تنطلق من مهاراتك" : "خطة تبني الأساس"}</h2>
          <ul className="detail-points">
            <li>
              {gap
                ? "ركز على المهارات التي لم تؤكدها بعد."
                : "تدرج من المفاهيم الأساسية إلى التطبيق."}
            </li>
            <li>تعلّم بترتيب يراعي المتطلبات السابقة.</li>
            <li>طبّق ما تعلمته في عمل عملي.</li>
            <li>عند تغيير المسار، احتفظ بما أنجزته.</li>
          </ul>
          {state.logged ? (
            
<Button
  onClick={choose}
  className="full"
  disabled={isLive && live.saving}
>
  {isLive && live.saving
    ? "جاري حفظ اختيار المسار..."
    : hasDifferentPath
      ? "تغيير مساري إلى هذا المسار"
      : "اختيار المسار وعرض خطتي"}
</Button>

          ) : (
            <Button to="/auth" className="full">
              ابدأ رحلتك
            </Button>
          )}
          <p className="small mt16">يمكنك الرجوع وتغيير اختيارك لاحقًا.</p>
        </aside>
      </div>
    </div>
  );
}
