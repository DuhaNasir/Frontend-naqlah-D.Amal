import { useEffect, useState } from "react";
import { Input, Pagination, Select } from "antd";
import Button from "../../../shared/components/Button.jsx";
import EmptyState from "../../../shared/components/EmptyState.jsx";
import Icon from "../../../shared/components/Icon.jsx";
import SkillItem from "../../../shared/components/skills/SkillItem.jsx";
import { skillKey } from "../../auth/services/demoExtraction.js";
import { workTypeLabel, workTypes } from "../services/workEditorValues.js";
import { allWorkTypes, filterWorks } from "../services/workFilters.js";
import { paginateWorks, worksPerPage } from "../services/workPagination.js";
import WorkActions from "./WorkActions.jsx";
import WorkDescription from "./WorkDescription.jsx";

const typeOptions = [{ value: allWorkTypes, label: "جميع الأعمال" }, ...workTypes];

export default function RegisteredWorks({ works, confirmed = [], onAdd, onEdit, onRemove, onResumeReview, deleting, busy = false }) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState(allWorkTypes);
  const [requestedPage, setRequestedPage] = useState(1);
  const filtersActive = Boolean(search.trim()) || type !== allWorkTypes;
  const visibleWorks = filtersActive ? filterWorks(works, search, type) : works;
  const { page, items } = paginateWorks(visibleWorks, requestedPage);

  useEffect(() => {
    if (page !== requestedPage) setRequestedPage(page);
  }, [page, requestedPage]);

  const confirmedKeys = new Set(confirmed.map(skillKey));

  function resetFilters() {
    setSearch("");
    setType(allWorkTypes);
    setRequestedPage(1);
  }

  return (
    <section className="work-list-section" aria-labelledby="registered-works-heading">
      <div className="work-list-heading mb-3">
        <h2 id="registered-works-heading">الأعمال التطبيقية</h2>
      </div>
      <div className="work-list-toolbar-area">
        <div className="work-list-tools">
          <Input
                className="work-list-search"
                allowClear
                dir="auto"
                aria-label="البحث في الأعمال التطبيقية"
                placeholder="ابحث في أعمالك التطبيقية"
                prefix={<Icon name="search" size={17} className="muted" />}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setRequestedPage(1);
                }}
          />
          <Select
                aria-label="تصفية الأعمال حسب النوع"
                options={typeOptions}
                prefix={<Icon name="filter" size={17} className="muted" />}
                styles={{ input: { minHeight: 0 } }}
                value={type}
                onChange={(value) => {
                  setType(value);
                  setRequestedPage(1);
                }}
          />
          <Button
            small
            icon="plus"
            className="work-list-action"
            onClick={onAdd}
            disabled={!onAdd || busy}
          >
            إضافة عمل
          </Button>
        </div>
        <p className="work-list-count small" role="status">
          {filtersActive && <>عدد النتائج: <bdi>{visibleWorks.length}</bdi></>}
        </p>
      </div>
      {visibleWorks.length ? (
        <div className="work-card-grid grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
          {items.map((work) => {
            const cardSkills = work.skillRows ?? (work.skills ?? []).map((name) => ({
              id: name, name, status: confirmedKeys.has(skillKey(name)) ? "confirmed" : "pending",
            }));
            return (
            <article className="card work-card min-w-0" key={work.id}>
              <header className="work-card-header">
                <div className="work-card-heading">
                  <span className="float-icon !size-9 shrink-0 !rounded-control">
                    <Icon name="briefcase" size={18} />
                  </span>
                  <div className="work-card-heading-copy">
                    <p className="small muted work-card-type">
                      {workTypeLabel(work.type)}
                      {work.course && <> · <bdi dir="auto">{work.course}</bdi></>}
                    </p>
                    <h3 className="work-card-title" dir="auto">{work.title}</h3>
                  </div>
                </div>
                <WorkActions
                  work={work} onEdit={onEdit} onRemove={onRemove}
                  onResumeReview={work.canResumeReview ? onResumeReview : undefined}
                  busy={busy} deleting={deleting === work.id}
                />
              </header>
              {work.description && <WorkDescription text={work.description} />}
              {cardSkills.length > 0 && (
                <section className="work-card-skill-section" aria-label={`المهارات المرتبطة بـ ${work.title}`}>
                  <h4>المهارات</h4>
                  <div className="chips work-card-skills">
                    {cardSkills.map(({ id, name, status }) => (
                      <SkillItem
                        key={id}
                        name={name}
                        status={status === "confirmed" ? "confirmed" : "candidate"}
                        statusLabel="مقترحة"
                        showStatusLabel={status !== "confirmed"}
                      />
                    ))}
                  </div>
                </section>
              )}
            </article>
            );
          })}
        </div>
      ) : works.length ? (
        <EmptyState title="لا توجد أعمال تطبيقية مطابقة لبحثك">
          <Button small variant="secondary" icon={false} onClick={resetFilters}>
            مسح البحث والفلاتر
          </Button>
        </EmptyState>
      ) : (
        <EmptyState title="لم تضف أي أعمال بعد" description="أضف عملك الأول لإثراء ملفك المهاري." />
      )}
      {visibleWorks.length > worksPerPage && (
        <nav className="work-list-pagination" aria-label="صفحات الأعمال التطبيقية">
          <Pagination
            current={page}
            pageSize={worksPerPage}
            total={visibleWorks.length}
            onChange={setRequestedPage}
            showLessItems
            showSizeChanger={false}
          />
        </nav>
      )}
    </section>
  );
}
