import {mockAuthEnabled} from "../auth/services/authMode.js";
import {LiveRoadmap} from "./services/LivePages.jsx";
import { Progress } from 'antd';
import { useNaqlah } from '../../shared/context/NaqlahContext.jsx';
import PageHeader from '../../shared/components/PageHeader.jsx';
import Button from '../../shared/components/Button.jsx';
import Badge from '../../shared/components/Badge.jsx';
import EmptyState from '../../shared/components/EmptyState.jsx';
import {getCareer} from '../careers/services/careerCatalog.js';
import {mockRoadmap,roadmapView} from './services/roadmapService.js';
import {skillVisibility} from './services/skillVisibility.js';
import SkillVisibility from './services/SkillVisibility.jsx';
function MockRoadmapPage(){
 const {state}=useNaqlah();const career=getCareer(state.path);const view=roadmapView(mockRoadmap(state));
 const rows=skillVisibility(view,{state:'conventional',required:career?.skills??[]},state.confirmed,state.path);
 return <><PageHeader title="خارطة التعلم" subtitle={`${career?.name||''} · MOCK`} action={<Button to="/careers" variant="secondary">اختيار المسار</Button>}/>
 {view.allConfirmed?<EmptyState title="جميع مهارات المسار مؤكدة"/>:!view.roadmap?<EmptyState title="لا توجد خارطة تعلم" description="اختر مسارك لإنشاء خطة."><Button to="/careers">استكشاف المسارات</Button></EmptyState>:<section className="card"><Badge color="teal">{view.roadmap.roadmap_type==='foundational'?'تأسيسية':'مخصصة'}</Badge><p className="mt-4">معاينة تجريبية — ليست تقدمًا محفوظًا في الباك</p>{view.percent!==null&&<Progress percent={view.percent} strokeColor="var(--teal)"/>}</section>}
 <SkillVisibility rows={rows}/></>;
}
export default function RoadmapPage() {return !mockAuthEnabled ? <LiveRoadmap/> : <MockRoadmapPage/>;}
