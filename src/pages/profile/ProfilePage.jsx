import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { candidatesQuery, pendingCvReviews } from "../auth/api/liveCvApi.js";
import { mockAuthEnabled } from "../auth/services/authMode.js";
import { useNaqlah } from "../../shared/context/NaqlahContext.jsx";
import PageHeader from "../../shared/components/PageHeader.jsx";
import Button from "../../shared/components/Button.jsx";
import { getCareer } from "../careers/services/careerCatalog.js";
import { careerOptionsQuery, careerSelectionQuery } from "./api/careerSelectionApi.js";
import ProfilePersonalCard from "./components/ProfilePersonalCard.jsx";
import ProfileSkillsCard from "./components/ProfileSkillsCard.jsx";
import ChangeCareerModal from "./components/ChangeCareerModal.jsx";
import ChangeCvModal from "./components/ChangeCvModal.jsx";
import LiveProfileCvModal from "./components/LiveProfileCvModal.jsx";
import "./profile-page.css";

export default function ProfilePage() {
  const { state: { cv, path }, studentQueryKey, apiRequest } = useNaqlah();
  const careerSelection = useQuery(careerSelectionQuery(studentQueryKey, mockAuthEnabled ? null : apiRequest));
  const careers = useQuery(careerOptionsQuery(studentQueryKey, mockAuthEnabled ? null : apiRequest));
  const candidates = useQuery(candidatesQuery(studentQueryKey, apiRequest));
  const reviewGroups = pendingCvReviews(candidates.data ?? []);

  const [modal, setModal] = useState(null);
  const close = () => setModal(null);

  return (
    <div className="profile-page mx-auto max-w-[720px] pt-3 md:pt-4">
      <PageHeader
        align="center"
        title="ملفك، كما تعرفه أنت."
        subtitle="راجع مهاراتك ومصادرها، وحدّثها مع كل تجربة جديدة."
      />
      <ProfilePersonalCard>
        <section className="profile-section flex flex-wrap items-center justify-between gap-x-3 gap-y-2" aria-labelledby="profile-career-title">
          <div className="profile-section-copy min-w-0 flex-[1_1_8rem] [overflow-wrap:anywhere]">
            <h3 id="profile-career-title">مسارك الحالي</h3>
            <p className="small">{mockAuthEnabled
              ? getCareer(path)?.name || "لم تختر مسارًا بعد"
              : careerSelection.isPending ? "جارٍ تحميل المسار…"
                : careerSelection.isError ? "تعذّر تحميل المسار الحالي."
                  : careers.isPending ? "جارٍ تحميل المسارات…"
                    : careers.isError ? "تعذّر تحميل المسارات المتاحة."
                      : careerSelection.data == null ? "لم تختر مسارًا بعد"
                        : careers.data.find(({ id }) => id === careerSelection.data)?.name ?? "المسار المحدد غير متاح"}</p>
          </div>
          <Button onClick={() => setModal("career")} small variant="secondary" disabled={!mockAuthEnabled && (careerSelection.isPending || careerSelection.isError)}>
            تغيير المسار
          </Button>
        </section>
        <section className="profile-section flex flex-wrap items-center justify-between gap-x-3 gap-y-2" aria-labelledby="profile-cv-title">
          <div className="profile-section-copy min-w-0 flex-[1_1_8rem] [overflow-wrap:anywhere]">
            <h3 id="profile-cv-title">السيرة الذاتية</h3>
            <p className="small">
              {mockAuthEnabled
                ? <bdi>{cv || "لم تُضف سيرة ذاتية بعد"}</bdi>
                : cv
                  ? <><bdi>{cv}</bdi> يمكنك رفع سيرة ذاتية أخرى ومراجعة مهاراتها.</>
                  : "يمكنك رفع سيرة ذاتية ومراجعة مهاراتها."}
            </p>
          </div>
          <Button onClick={() => setModal({ type: "cv-upload" })} small variant="secondary" icon="upload">
            رفع سيرة ذاتية
          </Button>
          {!mockAuthEnabled && reviewGroups.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {reviewGroups.map((group, index) => (
                <Button
                  key={group.sourceId ?? `legacy-cv-${index}`}
                  onClick={() => setModal({ type: "cv-review", extraction: group })}
                  small variant="secondary"
                  aria-label={`مراجعة مهارات السيرة ${index + 1}`}
                >
                  مراجعة المهارات
                </Button>
              ))}
            </div>
          )}
        </section>
        <ProfileSkillsCard />
      </ProfilePersonalCard>
      {modal === "career" && <ChangeCareerModal onClose={close} careerSelection={careerSelection} />}
      {modal?.type === "cv-upload" && (mockAuthEnabled
        ? <ChangeCvModal onClose={close} />
        : <LiveProfileCvModal onClose={close} />)}
      {modal?.type === "cv-review" && (
        <LiveProfileCvModal extraction={modal.extraction} onClose={close} />
      )}
    </div>
  );
}
