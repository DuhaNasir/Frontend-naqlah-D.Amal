import {mockAuthEnabled} from "../auth/services/authMode.js";
import {LiveSkill} from "../roadmap/services/LivePages.jsx";
import {useState} from 'react';
import {Input} from 'antd';
import {useParams} from 'react-router-dom';
import {useNaqlah} from '../../shared/context/NaqlahContext.jsx';
import PageHeader from '../../shared/components/PageHeader.jsx';
import Button from '../../shared/components/Button.jsx';
import Notice from '../../shared/components/Notice.jsx';
import {mockRoadmap,roadmapView,isAvailable} from '../roadmap/services/roadmapService.js';
function MockCourseDetailsPage(){
 const {id}=useParams();const {state}=useNaqlah();const view=roadmapView(mockRoadmap(state));const item=view.items.find(i=>String(i.item_id)===id);const [description,setDescription]=useState('');
 if(!item||!isAvailable(item,view))return <><PageHeader title="المهارة غير متاحة"/><Button to="/roadmap">العودة للخارطة</Button></>;
 const resource=item.resources[0],project=item.suggestedProject;
 return <><PageHeader title={item.title} subtitle="تفاصيل المهارة · MOCK" action={<Button to="/roadmap" variant="secondary">العودة للخارطة</Button>}/><div className="grid gap-6 lg:grid-cols-2 items-start"><section className="card"><h2>مفاهيم المهارة</h2><ul className="grid gap-4 mt-4">{[...item.concepts].sort((a,b)=>a.order-b.order).map(c=><li key={c.order}>{c.conceptName}</li>)}</ul></section><section className="card"><h2>المصدر التعليمي</h2>{resource?<a href={resource.url} target="_blank" rel="noreferrer">{resource.title}</a>:<Notice tone="neutral">المصدر التعليمي ينتظر بيانات Gemini.</Notice>}</section></div><section className="card mt-6"><h2>{project.title}</h2><p className="mt-4">{project.description}</p><p className="mt-4">المفاهيم المطلوبة: {project.requiredConcepts.join('، ')}</p><label htmlFor="project-description" className="block mt-4">وصف التنفيذ ومقتطف يوضح تطبيق المفاهيم (بدون بيانات شخصية أو مفاتيح)</label><Input.TextArea key={id} id="project-description" rows={6} value={description} onChange={e=>setDescription(e.target.value)}/><div className="mt-4"><Button disabled>إرسال للتقييم</Button></div><Notice tone="neutral">التسليم معطل في المعاينة حتى التحقق من الربط الفعلي.</Notice></section></>;
}

export default function CourseDetailsPage() {return !mockAuthEnabled ? <LiveSkill/> : <><MockCourseDetailsPage/></>; }
