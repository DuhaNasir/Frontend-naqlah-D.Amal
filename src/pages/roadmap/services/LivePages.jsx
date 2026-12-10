import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { Input, Progress } from "antd";
import PageHeader from "../../../shared/components/PageHeader.jsx";
import Button from "../../../shared/components/Button.jsx";
import Notice from "../../../shared/components/Notice.jsx";
import Badge from "../../../shared/components/Badge.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import SkillItem from "../../../shared/components/skills/SkillItem.jsx";
import { getCareer } from "../../careers/services/careerCatalog.js";
import useLiveCareerDetails from "../../careers/hooks/useLiveCareerDetails.js";
import { getFrontendPathId } from "../../careers/services/careerMapper.js";
import {
  useRoadmapSession,
  useLiveSummary,
  useLiveRoadmap,
  errorText,
} from "./liveQueries.js";
import { refreshRoadmapCompletionData } from "./roadmapCompletionRefresh.js";
import { roadmapView, activityRoute, isAvailable } from "./roadmapService.js";
import { refreshDashboard } from "../../dashboard/services/dashboardService.js";
import { submitProject } from "./roadmapApi.js";
import { skillVisibility } from "./skillVisibility.js";
import SkillVisibility from "./SkillVisibility.jsx";

function Status({ q }) {
  return (
    <Notice>
      {q.isError ? (
        <>
          {errorText(q.error)}{" "}
          <Button onClick={() => q.refetch()}>إعادة المحاولة</Button>
        </>
      ) : (
        "جارٍ تحميل البيانات..."
      )}
    </Notice>
  );
}

function selectedCareer(s) {
  return getCareer(
    {
      1: "web",
      2: "mobile",
      3: "security",
      4: "ai-ml",
      5: "network",
      6: "data-analysis",
    }[s?.selected_pathway?.path_id]
  );
}

export function LiveDashboard() {
  const q = useLiveSummary();
  const s = q.data;

  const career = selectedCareer(s),
    name = career?.name || s?.selected_pathway?.name;

  const percent = s?.progress?.progress_percent ?? null,
    next = s?.progress?.next_activity ?? null,
    project = s?.progress?.suggested_project ?? null;

  const skills = s?.confirmed_skills ?? [];
  const hasHistory = Array.isArray(s?.completedActivities);
  const history = hasHistory
    ? Array.from(
        new Map(
          s.completedActivities.map((item) => [item.item_id, item])
        ).values()
      )
    : [];

  const action =
    s?.state === "chosen"
      ? "إنشاء خارطة التعلم"
      : s?.state === "active"
      ? "متابعة خارطة التعلم"
      : "أكمل بياناتك واختيار المسار";

  return (
    <>
      <PageHeader
        title={
          s
            ? `أهلًا ${s.profile?.full_name || ""}، خطوتك التالية هنا.`
            : "لوحة التحكم"
        }
        subtitle="كل ما أنجزته، وما ينتظرك، في مكان واحد."
        action={
          <Badge color="teal" icon="spark">
            LIVE
          </Badge>
        }
      />

      {!s || q.isError ? (
        <Status q={q} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 dashboard-metrics">
            {[
              [
                "المهارات",
                skills.length,
                "بعد مراجعتك وتأكيدك",
                "check",
                "teal",
              ],
              [
                "تقدم الخطة",
                percent === null ? "غير محسوب" : `${percent}%`,
                percent === null ? "لا توجد نسبة متاحة" : "تقدم الخطة المحفوظة",
                "route",
                "blue",
              ],
              [
                "سجل الإنجاز",
                hasHistory ? history.length : "—",
                "الأنشطة المكتملة",
                "book",
                "purple",
              ],
            ].map(([label, value, caption, icon, color]) => (
              <section className="card metric-card" key={label}>
                <div className="spread">
                  <span className="small muted">{label}</span>

                  <span className={`metric-icon ${color}`}>
                    <Icon name={icon} size={19} />
                  </span>
                </div>

                <div
                  className={`metric ${color}`}
                  style={value === "غير محسوب" ? { fontSize: 18 } : undefined}
                >
                  {value}
                </div>

                <p>{caption}</p>
              </section>
            ))}
          </div>

          <div className="dashboard-main">
            <div>
              <section className="path-banner">
                <Badge color="white" icon={career?.icon || "route"}>
                  {name ? "مسارك الحالي" : "رحلتك تبدأ هنا"}
                </Badge>

                <h2>{name || "لم يُختر مسار بعد"}</h2>

                <p>خطتك تتطور مع مهاراتك، وإنجازك يبقى معك.</p>

                {name && (
                  <Button to="/roadmap" variant="secondary">
                    {action}
                  </Button>
                )}
              </section>

              <section className="card mt24">
                <div className="section-heading">
                  <h2>خطوتك القادمة</h2>

                  {name && (
                    <Button to="/roadmap" variant="ghost" small>
                      الخطة كاملة
                    </Button>
                  )}
                </div>

                {next && (
                  <div className="next-step">
                    <span className="float-icon">
                      <Icon name="book" size={23} />
                    </span>

                    <div>
                      <h3>
                        {next?.title ||
                          (s.state === "active" ? "لا يوجد نشاط تالٍ" : action)}
                      </h3>
                    </div>

                    {name && (
                      <Button
                        to={
                          next?.item_id != null
                            ? activityRoute(next)
                            : "/roadmap"
                        }
                        variant="ghost"
                        small
                      >
                        {next ? "متابعة" : action}
                      </Button>
                    )}
                  </div>
                )}

                {percent !== null && (
                  <>
                    <div className="progress-info mt24">
                      <span>تقدم الخطة الحالية</span>
                      <span>{percent}%</span>
                    </div>

                    <Progress
                      percent={percent}
                      showInfo={false}
                      strokeColor="var(--teal)"
                    />
                  </>
                )}
              </section>

              {project && (
                <section className="card mt24">
                  <h2>المشروع المقترح</h2>

                  <h3 dir="auto">{project.title}</h3>

                  <p dir="auto">{project.description}</p>

                  <p dir="auto">{project.requiredConcepts?.join("، ")}</p>

                  {next?.item_id != null && (
                    <Button to={activityRoute(next)} variant="secondary">
                      تفاصيل المهارة
                    </Button>
                  )}
                </section>
              )}
            </div>

            <div className="stack">
              <section className="card">
                <h2>مهاراتك ومسارك</h2>

                {!skills.length ? (
                  <Notice tone="neutral">لم تؤكد مهارات بعد.</Notice>
                ) : (
                  <div className="chips mt24">
                    {skills.map((skill, index) => {
                      const label =
                        typeof skill === "string"
                          ? skill
                          : skill.skill_name ?? skill.name ?? skill.title;

                      return label ? (
                        <SkillItem key={skill.skill_id ?? index} name={label} />
                      ) : null;
                    })}
                  </div>
                )}
              </section>

              <section className="card">
                <div className="section-heading">
                  <h3>آخر خطواتك</h3>
                  <Icon name="clock" size={18} />
                </div>

                {!hasHistory ? (
                  <p>سجل الإنجازات غير متاح حاليًا.</p>
                ) : history.length ? (
                  history
                    .slice(-3)
                    .reverse()
                    .map((i) => (
                      <div className="activity-row" key={i.item_id}>
                        <span className="activity-dot" />
                        <div>أكملت {i.title}</div>
                      </div>
                    ))
                ) : (
                  <p>لا توجد أنشطة مكتملة معروضة.</p>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </>
  );
}

export function LiveRoadmap() {
  const q = useLiveRoadmap();
  const s = useLiveSummary();
  const client = useQueryClient();
  const { api, scope, keys } = useRoadmapSession();

  const m = useMutation({
    mutationFn: (adapt) =>
      (adapt ? api.adapt : api.generate)(s.data.selected_pathway.path_id),

    onError: (e) => {
      if (e.status === 409) {
        refreshDashboard(client, scope, { roadmap: true });
      }
    },

    onSuccess: async (data) => {
      await refreshDashboard(client, scope, { roadmap: true });

      if (data.state === "all_skills_confirmed") {
        client.setQueryData(keys.roadmap, data);
      }
    },
  });

  const v = roadmapView(q.data);
  const pathId = s.data?.selected_pathway?.path_id;

  const details = useLiveCareerDetails(
    pathId ? getFrontendPathId(pathId) ?? `live-${pathId}` : null,
    !!pathId
  );

  const rows = skillVisibility(
    v,
    details.career?.gap,
    s.data?.confirmed_skills ?? [],
    pathId
  );

  const mismatch = !!v.roadmap && String(v.roadmap.path_id) !== String(pathId);

  return (
    <>
      <PageHeader
        title="خارطة التعلم"
        subtitle={`${
          selectedCareer(s.data)?.name || s.data?.selected_pathway?.name || ""
        } · LIVE`}
      />

      {s.isPending || s.isError ? (
        <Status q={s} />
      ) : q.isPending || q.isError ? (
        <Status q={q} />
      ) : !pathId ? (
        <Notice>اختاري المسار أولًا.</Notice>
      ) : (
        <>
          {mismatch ? (
            <section className="card">
              <Notice>
                تغير المسار المختار. حدّثي الخطة قبل متابعة التعلم.
              </Notice>

              <Button
                disabled={m.isPending}
                loading={m.isPending}
                onClick={() => m.mutate(true)}
              >
                تكييف الخطة
              </Button>

              {m.isError && <Notice>{errorText(m.error)}</Notice>}
            </section>
          ) : v.allConfirmed ? (
            <Notice>جميع مهارات المسار مؤكدة</Notice>
          ) : !v.roadmap ? (
            <section className="card">
              <h2>لا توجد خارطة تعلم</h2>

              <Button
                disabled={!s.data?.selected_pathway || m.isPending}
                loading={m.isPending}
                onClick={() => m.mutate(false)}
              >
                إنشاء الخارطة
              </Button>

              {m.isError && <Notice>{errorText(m.error)}</Notice>}
            </section>
          ) : (
            <section className="card flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <h2>تقدم خارطة التعلم</h2>

                  <p className="small muted mt-1">
                    {v.roadmap.roadmap_type === "foundational"
                      ? "خطة تأسيسية"
                      : "خطة مخصصة"}
                  </p>
                </div>

                <Button
                  disabled={m.isPending}
                  loading={m.isPending}
                  onClick={() => m.mutate(true)}
                >
                  تكييف الخطة مع مهاراتي
                </Button>
              </div>

              {v.percent != null && (
                <div>
                  <div className="progress-info">
                    <span>تقدم الخطة الحالية</span>
                    <span>{v.percent}%</span>
                  </div>

                  <Progress
                    percent={v.percent}
                    showInfo={false}
                    strokeColor="var(--teal)"
                  />
                </div>
              )}

              {m.isError && (
                <Notice tone="amber">
                  {errorText(m.error)} لم يتم تأكيد تحديث الخطة؛ تعرض هنا آخر
                  خطة محفوظة.
                </Notice>
              )}
            </section>
          )}

          {details.loading && <Notice>جارٍ تحميل مهارات المسار...</Notice>}

          {details.error && (
            <Notice tone="amber">
              تعذر تحميل جميع مهارات المسار.{" "}
              <Button onClick={() => details.retry()}>إعادة المحاولة</Button>
            </Notice>
          )}

          {rows.length > 0 && (
            <div className="mt-6">
              <h2>مهارات المسار</h2>

              <p className="small muted mt-1">
                جميع مهارات المسار، بما فيها المهارات المؤكدة والمكتملة
                والمهارات المتبقية للتعلم.
              </p>

              <SkillVisibility rows={rows} />
            </div>
          )}
        </>
      )}
    </>
  );
}

export function LiveSkill() {
  const { id } = useParams();

  return <LiveSkillItem key={id} id={id} />;
}

function LiveSkillItem({ id }) {
  const q = useLiveRoadmap();
  const v = roadmapView(q.data);
  const summary = useLiveSummary();

  const i = v.items.find((x) => String(x.item_id) === id);

  const [description, setDescription] = useState("");
  const [workId, setWorkId] = useState(null);

  const client = useQueryClient();
  const { api, scope, apiRequest, studentId } = useRoadmapSession();
  const navigate = useNavigate();

  const m = useMutation({
    mutationFn: () =>
      submitProject(api, {
        itemId: id,
        title: i.suggestedProject.title,
        description,
        workId,

        onSaved: (id) => {
          setWorkId(id);

          void client.invalidateQueries({
            queryKey: [...scope, "practical-works"],
          });
        },
      }),

    onSuccess: async (data) => {
      if (data.result.completed === true) {
        await refreshRoadmapCompletionData(client, { scope, apiRequest, studentId });
        const params = new URLSearchParams({
          roadmapWork: data.workId,
          roadmapSkill: i.title,
        });
        navigate(`/projects?${params.toString()}`);
      }
    },

    onError: (e) => {
      if (e.status === 409) {
        refreshDashboard(client, scope, { roadmap: true });
      }
    },
  });

  if (q.isPending || q.isError) {
    return <Status q={q} />;
  }

  if (summary.isPending || summary.isError) {
    return <Status q={summary} />;
  }

  if (
    !i ||
    String(v.roadmap?.path_id) !==
      String(summary.data?.selected_pathway?.path_id) ||
    !isAvailable(i, v)
  ) {
    return <Button to="/roadmap">العودة للخارطة</Button>;
  }

  const p = i.suggestedProject;
  const resource = i.resources?.[0];

  return (
    <>
      <PageHeader
        title={i.title}
        subtitle="تفاصيل المهارة · LIVE"
        action={
          <Button variant="secondary" to="/roadmap">
            العودة للخارطة
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2>مفاهيم المهارة</h2>
          <ul
            dir="ltr"
            className="mt-4 list-disc pl-6 space-y-3 text-left text-slate-600"
          >
            {[...(i.concepts ?? [])]
              .sort((a, b) => a.order - b.order)
              .map((c) => (
                <li key={c.order}>{c.conceptName}</li>
              ))}
          </ul>
        </section>

        <section className="card">
          <h2>المصدر التعليمي</h2>

          {/^https?:\/\//i.test(resource?.url || "") ? (
            <div className="mt-4 rounded-xl border border-slate-200 p-4 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div
                  className="metric-icon blue shrink-0"
                  style={{ width: 32, height: 32 }}
                >
                  <Icon name="book" size={20} />
                </div>

                <div className="min-w-0 flex-1">
                  <span className="inline-flex h-8 items-center rounded-lg bg-blue-50 px-3 text-sm text-blue-600">
                    {{
                      documentation: "توثيق تعليمي",
                      article: "مقال تعليمي",
                      video: "فيديو تعليمي",
                      youtube_playlist: "قائمة تشغيل",
                      course: "دورة تعليمية",
                    }[resource.resourceType] || "مصدر تعليمي"}
                  </span>

                  <h3 className="mt-2 break-words" dir="auto">
                    {resource.title}
                  </h3>

                  <p className="small muted break-all" dir="ltr">
                    {resource.url.split("/")[2]}
                  </p>
                </div>
              </div>

              <p className="small muted">
                اطّلع على المصدر التعليمي لفهم مفاهيم المهارة قبل تنفيذ المشروع
                التطبيقي.
              </p>

              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 transition-colors"
              >
                فتح المصدر التعليمي
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          ) : (
            <Notice tone="neutral">لا يوجد مصدر تعليمي صالح للعرض.</Notice>
          )}
        </section>
      </div>

      {p && (
        <section className="card mt-6">
          <h2 dir="auto">{p.title}</h2>

          <p dir="auto">{p.description}</p>

          <p dir="auto">{p.requiredConcepts?.join("، ")}</p>

          {i.status === "completed" ? (
            <Notice>النشاط مكتمل</Notice>
          ) : (
            <>
              <label>
                وصف التنفيذ ومقتطف فعلي دون بيانات حساسة
                <Input.TextArea
                  rows={6}
                  dir="auto"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>

              <Button
                disabled={!description.trim() || m.isPending}
                loading={m.isPending}
                onClick={() => m.mutate()}
              >
                إرسال للتقييم
              </Button>

              {m.isError && <Notice>{errorText(m.error)}</Notice>}

              {m.data?.result.completed === false && (
                <Notice>
                  المفاهيم الناقصة: {m.data.result.missingConcepts?.join("، ")}
                </Notice>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}
