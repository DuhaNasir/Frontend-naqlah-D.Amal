import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { candidatesQuery, pendingCandidates } from "../auth/api/liveCvApi.js";
import { mockAuthEnabled } from "../auth/services/authMode.js";
import { canUploadFirstCv, cvUploadStatus } from "../auth/services/liveCvEligibility.js";
import { useNaqlah } from "../../shared/context/NaqlahContext.jsx";
import PageHeader from "../../shared/components/PageHeader.jsx";
import Button from "../../shared/components/Button.jsx";
import { getCareer } from "../careers/services/careerCatalog.js";
import ProfilePersonalCard from "./components/ProfilePersonalCard.jsx";
import ProfileSkillsCard from "./components/ProfileSkillsCard.jsx";
import ChangeCareerModal from "./components/ChangeCareerModal.jsx";
import ChangeCvModal from "./components/ChangeCvModal.jsx";
import LiveProfileCvModal from "./components/LiveProfileCvModal.jsx";
import "./profile-page.css";

export default function ProfilePage() {
  const { state: { cv, path }, studentId, studentQueryKey, apiRequest } = useNaqlah();
  const candidates = useQuery(candidatesQuery(studentQueryKey, apiRequest));
  const uploadStatus = cvUploadStatus(studentId);
  const liveUploadAllowed = candidates.isSuccess && canUploadFirstCv(uploadStatus, candidates.data);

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
            <p className="small">{getCareer(path)?.name || "لم تختر مسارًا بعد"}</p>
          </div>
          <Button onClick={() => setModal("career")} small variant="secondary">
            تغيير المسار
          </Button>
        </section>
        <section className="profile-section flex flex-wrap items-center justify-between gap-x-3 gap-y-2" aria-labelledby="profile-cv-title">
          <div className="profile-section-copy min-w-0 flex-[1_1_8rem] [overflow-wrap:anywhere]">
            <h3 id="profile-cv-title">السيرة الذاتية</h3>
            <p className="small">
              {mockAuthEnabled ? <bdi>{cv || "لم تُضف سيرة ذاتية بعد"}</bdi> : (
                candidates.isError ? "تعذّر التحقق من حالة السيرة الذاتية."
                  : candidates.isPending ? "جاري التحقق من حالة السيرة الذاتية…"
                    : uploadStatus === "uploaded" ? <><bdi>{cv}</bdi> تم رفع السيرة الذاتية. تغييرها غير متاح حاليًا.</>
                      : liveUploadAllowed ? "يمكنك رفع سيرتك الذاتية."
                        : "رفع السيرة غير متاح حتى التأكد من حالتها."
              )}
            </p>
          </div>
          {mockAuthEnabled || liveUploadAllowed ? (
            <Button onClick={() => setModal("cv")} small variant="secondary" icon="upload">
              {mockAuthEnabled && cv ? "تغيير السيرة" : "رفع سيرة ذاتية"}
            </Button>
          ) : candidates.isError ? (
            <Button onClick={() => void candidates.refetch()} small variant="secondary">إعادة المحاولة</Button>
          ) : pendingCandidates(candidates.data ?? []).length > 0 && (
            <Button onClick={() => setModal("cv-review")} small variant="secondary">مراجعة المهارات</Button>
          )}
        </section>
        <ProfileSkillsCard />
      </ProfilePersonalCard>
      {modal === "career" && <ChangeCareerModal onClose={close} />}
      {modal === "cv" && (mockAuthEnabled ? <ChangeCvModal onClose={close} /> : <LiveProfileCvModal onClose={close} />)}
      {modal === "cv-review" && <LiveProfileCvModal resume onClose={close} />}
    </div>
  );
}
