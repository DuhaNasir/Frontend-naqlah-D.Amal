import { confirmedSkillsQuery as cvConfirmedSkillsQuery } from "../../pages/auth/api/liveCvApi.js";
import { confirmedSkillsQuery as workConfirmedSkillsQuery } from "./studentSkills.js";

export const confirmedSkillQueries = (scope, request) => [
  cvConfirmedSkillsQuery(scope, request),
  workConfirmedSkillsQuery(scope, request),
];

export async function refreshConfirmedSkillQueries(client, scope, request) {
  const queries = confirmedSkillQueries(scope, request);
  await Promise.all(queries.map(({ queryKey }) => client.cancelQueries({ queryKey, exact: true })));
  return Promise.all(queries.map((query) => client.fetchQuery({ ...query, staleTime: 0 })));
}

export function invalidateConfirmedSkillQueries(client, scope, request) {
  return Promise.all(confirmedSkillQueries(scope, request).map(({ queryKey }) =>
    client.invalidateQueries({ queryKey, exact: true }),
  ));
}
