const name = s => typeof s === 'string' ? s : s?.skill_name ?? s?.title ?? s?.name;
const key = s => String(name(s) ?? '').trim().toLowerCase();
const same = (a,b) => a?.skill_id != null && b?.skill_id != null ? String(a.skill_id) === String(b.skill_id) : !!key(a) && key(a) === key(b);
export function skillVisibility(view, gap, confirmed = [], pathId) {
  const required = gap?.state === 'conventional' ? gap.required : gap?.state === 'foundational' ? gap.foundational_skills : [];
  const matched = [...(gap?.matched ?? []), ...confirmed];
  const active = view.roadmap && String(view.roadmap.path_id) === String(pathId);
  const items = active ? view.items : [];
  const carried = new Set((active ? view.roadmap.carried_items ?? [] : []).map(String));
  const history = view.history.filter(i => (pathId != null && String(i.path_id) === String(pathId)) || carried.has(String(i.item_id)));
  const completed = [...items.filter(i => i.status === 'completed'), ...history];
  const rows = [];
  const add = (skill, status, item) => {
    if (!key(skill) || rows.some(r => same(r.skill, skill))) return;
    rows.push({skill, title:name(skill), status, item,
      skillConfirmed: confirmed.some(confirmedSkill => same(confirmedSkill, skill))});
  };
  for (const i of completed) add(i, 'completed', items.find(x => String(x.item_id) === String(i.item_id) && x.status === 'completed'));
  for (const s of required ?? []) if (matched.some(m => same(m,s)) && !items.some(i => same(i,s))) add(s,'confirmed');
  for (const i of items) add(i, i.status === 'completed' ? 'completed' : String(i.item_id) === String(view.next?.item_id) ? 'available' : 'locked', i);
  for (const s of required ?? []) add(s, matched.some(m => same(m,s)) ? 'confirmed' : 'unplanned');
  return rows;
}
