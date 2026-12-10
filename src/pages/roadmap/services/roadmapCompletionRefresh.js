import { candidatesQuery } from "../../../shared/api/studentSkills.js";
import { refreshConfirmedSkillQueries } from "../../../shared/api/confirmedSkillCache.js";
import { profileQuery } from "../../profile/api/profileApi.js";
import { refreshDashboard } from "../../dashboard/services/dashboardService.js";
import { worksQuery } from "../../practical-work/services/livePracticalWork.js";

export async function refreshRoadmapCompletionData(client, { scope, apiRequest, studentId }) {
  if (!scope || !apiRequest) return;

  const works = worksQuery(scope, apiRequest);
  const candidates = candidatesQuery(scope, apiRequest);
  const profile = profileQuery(scope, apiRequest, studentId);

  await Promise.allSettled([
    client.invalidateQueries({ queryKey: [...scope, "practical-works"] }),
    client.fetchQuery({ ...works, staleTime: 0 }),
    client.invalidateQueries({ queryKey: candidates.queryKey, exact: true }),
    client.fetchQuery({ ...candidates, staleTime: 0 }),
    client.invalidateQueries({ queryKey: profile.queryKey, exact: true }),
    client.fetchQuery({ ...profile, staleTime: 0 }),
    refreshConfirmedSkillQueries(client, scope, apiRequest),
    refreshDashboard(client, scope, { roadmap: true }),
  ]);
}
