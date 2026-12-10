import Badge from '../../../shared/components/Badge.jsx';
import Button from '../../../shared/components/Button.jsx';
import { Link } from 'react-router-dom';
import {activityRoute} from './roadmapService.js';
export default function SkillVisibility({rows}) {
  const labels = {completed:'مكتملة',confirmed:'مؤكدة مسبقًا',available:'متاحة',locked:'مقفلة',unplanned:'لم تُدرج في الخطة بعد'};
  const colors = {completed:'teal',confirmed:'purple',available:'blue'};
  return <div className="grid gap-4 mt-4">{rows.map((r,index)=><section key={`${r.title}-${index}`} className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><h3 className="ltr text-right">{r.item && r.status === 'completed' && r.skillConfirmed ? <Link className="text-inherit hover:underline" to={activityRoute(r.item)}>{r.title}</Link> : r.title}</h3>{r.item && <p className="small">{r.item.concepts?.length ?? 0} مفاهيم · مشروع تطبيقي</p>}</div><div className="flex flex-wrap items-center gap-3"><Badge color={colors[r.status] || ''}>{labels[r.status]}</Badge>{r.item && (r.status === 'available' || (r.status === 'completed' && !r.skillConfirmed)) && <Button variant="secondary" to={activityRoute(r.item)}>{r.status === 'completed' ? 'مراجعة المهارة' : 'متابعة التعلم'}</Button>}</div></section>)}</div>;
}
