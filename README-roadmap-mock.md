# Dashboard & Roadmap — shared authentication integration

- MOCK: local preview, synthetic IDs, no real submission or independent concept completion. No standalone Courses page or undo endpoint.
- LIVE: shared NaqlahContext apiRequest and studentQueryKey; no manual token or separate client. Configure VITE_NAQLAH_LOCAL_AUTH=false and VITE_NAQLAH_API_BASE_URL as documented in README. Sign in normally. Never commit credentials.

| Endpoint | Evidence before shared-auth migration |
|---|---|
| GET /api/dashboard/summary | New/chosen/active verified; incomplete not independently tested |
| GET /api/dashboard/progress | Postman null; UI uses summary instead |
| GET /api/roadmaps/current | 404 no plan and active verified |
| POST /api/roadmaps/generate | 201 foundational plan verified after backend repair |
| POST/PATCH /api/practical-works | CSS work 30 and JavaScript work 31 saved and edited with same ID |
| POST /api/roadmap-items/{item_id}/complete | Missing concepts then successful completion verified; dashboard 43%, next Testing |
| POST /api/roadmaps/adapt | LIVE request reached shared apiClient; HTTP 502: Generated roadmap failed validation. Previous plan remained visible; successful adaptation pending backend fix |

Server progress, mainSkills, next_item_id and completedActivities are authoritative. Null progress is not zero. Save written evidence before complete; no GitHub evaluation or automatic skill confirmation. Retry edits reuse work ID while detail page remains mounted. Successful completion refreshes scoped dashboard and roadmap; saved work invalidates scoped practical-work cache. Shared client handles 401 and strips error payload, so current-roadmap 404 is interpreted as no plan per contract. No fallback to mock on LIVE errors. Adapt is explicit, never on reload; mismatched path blocks old activity submission. Dashboard and roadmap refetch on mount to reflect profile/skill/path changes; cross-feature immediate invalidation still needs team coordination if views remain mounted. All-confirmed state after reload depends on backend response. Prior HTML work absence remains unexplained.

Post-migration verification (2026-12-08): patch applied, 6/6 focused tests passed, production build succeeded (3.78s). Shared login and LIVE dashboard/roadmap displayed 43% progress, 3 completed activities, 10 confirmed skills and Testing next. Adapt returned HTTP 502 with response message `Generated roadmap failed validation.`; the previous plan remained visible. Backend validation investigation requested; successful adaptation and carried-history verification remain blocked. Post-migration account isolation, refresh, MOCK and completion mutation smoke tests remain pending. Previous successful completion tests were before shared-auth migration. No credentials or tokens included.

## Final LIVE Adapt Verification - 2026-12-08
- Previous 502 validation blocker resolved by backend team.
- POST /api/roadmaps/adapt: 201.
- GET /api/roadmaps/current: 200.
- GET /api/dashboard/summary: 200.
- Foundational roadmap changed to customized roadmap.
- Progress preserved at 43%.
- HTML, CSS and JavaScript completion history preserved.
- Next activity and suggested project updated automatically.
