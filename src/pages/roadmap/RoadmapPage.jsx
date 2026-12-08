import {mockAuthEnabled} from "../auth/services/authMode.js";
import {LiveRoadmap} from "./services/LivePages.jsx";
import { Progress } from 'antd';
import { useNaqlah } from '../../shared/context/NaqlahContext.jsx';
import PageHeader from '../../shared/components/PageHeader.jsx';
import Button from '../../shared/components/Button.jsx';
import Badge from '../../shared/components/Badge.jsx';
import EmptyState from '../../shared/components/EmptyState.jsx';
import {getCareer} from '../careers/services/careerCatalog.js';
import {activityRoute,mockRoadmap,roadmapView,isAvailable} from './services/roadmapService.js';
function MockRoadmapPage(){
 const {state}=useNaqlah();const career=getCareer(state.path);const view=roadmapView(mockRoadmap(state));
 return <><PageHeader title="خارطة التعلم" subtitle={`${career?.name||''} · MOCK`} action={<Button to="/careers" variant="secondary">اختيار المسار</Button>}/>
 {view.allConfirmed?<EmptyState title="جميع مهارات المسار مؤكدة"/>:!view.roadmap?<EmptyState title="لا توجد خارطة تعلم" description="اختر مسارك لإنشاء خطة."><Button to="/careers">استكشاف المسارات</Button></EmptyState>:<div className="grid gap-6"><section className="card"><Badge color="teal">{view.roadmap.roadmap_type==='foundational'?'تأسيسية':'مخصصة'}</Badge><p className="mt-4">معاينة تجريبية — ليست تقدمًا محفوظًا في الباك</p>{view.percent!==null&&<Progress percent={view.percent} strokeColor="var(--teal)"/>}</section>
 {view.allConfirmed&&<EmptyState title="جميع مهارات المسار مؤكدة"/>}
 {view.items.map(item=><article key={item.item_id} className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><h3 className="ltr text-right">{item.title}</h3><p className="small">{item.concepts.length} مفاهيم · مشروع تطبيقي</p></div><div className="flex flex-wrap items-center gap-3"><Badge color="blue">{item.status==='completed'?'مكتملة':isAvailable(item,view)?'متاحة':'مقفلة'}</Badge>{isAvailable(item,view)?<Button to={activityRoute(item)} variant="secondary">متابعة التعلم</Button>:<Button disabled variant="secondary" icon="lock">مقفلة</Button>}</div></article>)}</div>}</>;
}

export default function RoadmapPage() {return !mockAuthEnabled ? <LiveRoadmap/> : <><MockRoadmapPage/></>; }
