import { careerPaths, getCareer } from '../../careers/services/careerCatalog.js';
export const courseId = skill => skill === 'Python' ? 'python-basics' : skill.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const orders = {
 web: ['HTML','CSS','JavaScript','Responsive Design','Accessibility','Cross-browser Compatibility','Testing'],
 mobile: ['Mobile User Interface Development','State Management','Adaptive Layouts','Testing'],
 security: ['Log Analysis','SIEM','Incident Triage','Incident Response','Report Writing'],
 'ai-ml': ['Python','Statistics','Data Preprocessing','Feature Engineering','Model Training','Model Evaluation'],
 network: ['VLANs','DNS','Network Monitoring'],
 'data-analysis': ['Requirements Gathering','Excel','SQL','Data Cleaning','Data Validation','Descriptive Analytics','Data Visualization'],
};
export const projectPrompt = id => ({web:'ابنِ موقعًا تفاعليًا لإدارة المهام.',mobile:'طوّر تطبيق هاتف لتنظيم المهام.',security:'حلّل سجلات مختبر مصرح به واكتب تقريرًا.', 'ai-ml':'درّب نموذجًا على بيانات عامة وقيّم نتائجه.',network:'صمّم شبكة محاكاة واختبر اتصالها.', 'data-analysis':'حلّل بيانات عامة وأعد تقريرًا.'})[id];
const topics = {
 HTML:['Semantic elements','Forms','Document structure'], CSS:['Selectors','Box model','Flexbox'], JavaScript:['Functions','Arrays','Events'], Testing:['Test cases','Assertions','Regression testing'], 'Responsive Design':['Media queries','Fluid layout','Breakpoints'], Accessibility:['Keyboard navigation','Labels','Contrast'], 'Cross-browser Compatibility':['Feature detection','Browser testing','Fallbacks'], 'Mobile User Interface Development':['Navigation','UI components','Input controls'], 'State Management':['State','Actions','State updates'], 'Adaptive Layouts':['Screen sizes','Flexible layouts','Orientation'], 'Log Analysis':['Log fields','Filtering','Correlation'], SIEM:['Event collection','Alerts','Correlation rules'], 'Incident Triage':['Severity','Prioritization','Classification'], 'Incident Response':['Containment','Recovery','Documentation'], 'Report Writing':['Findings','Evidence','Recommendations'], Python:['Functions','Lists','Loops'], Statistics:['Mean','Variance','Probability'], 'Data Preprocessing':['Missing values','Encoding','Scaling'], 'Feature Engineering':['Feature selection','Transformation','Derived features'], 'Model Training':['Training split','Model fitting','Hyperparameters'], 'Model Evaluation':['Validation split','Metrics','Overfitting'], VLANs:['Segmentation','Access ports','Trunk ports'], DNS:['Records','Resolution','Caching'], 'Network Monitoring':['Latency','Packet loss','Availability'], 'Requirements Gathering':['Stakeholders','Requirements','Acceptance criteria'], Excel:['Formulas','Pivot tables','Filters'], SQL:['SELECT','JOIN','GROUP BY'], 'Data Cleaning':['Duplicates','Missing values','Normalization'], 'Data Validation':['Data types','Range checks','Consistency'], 'Descriptive Analytics':['Mean','Median','Distribution'], 'Data Visualization':['Chart selection','Axes','Labels'],
};
// Local preview only: IDs are deliberately not database IDs.
export function mockRoadmap(state) {
 const path=getCareer(state.path); if(!path || !state.started) return {roadmap:null};
 const mainSkills=orders[path.id].filter(skill=>path.skills.includes(skill)&&!state.confirmed.includes(skill)).map((skill,i)=>({item_id:`mock:${path.id}:${courseId(skill)}`,skill_id:`mock:${courseId(skill)}`,title:skill,order:i+1,status:'pending',concepts:topics[skill].map((conceptName,j)=>({conceptName,order:j+1})),resources:[],suggestedProject:{title:`مشروع ${skill}`,description:projectPrompt(path.id),requiredConcepts:topics[skill]}}));
 if(!mainSkills.length)return {roadmap:null,state:'all_skills_confirmed'};
 return {roadmap:{path_id:path.id,roadmap_type:path.skills.some(s=>state.confirmed.includes(s))?'personalized':'foundational',mainSkills,progress_percent:mainSkills.length?0:null,next_item_id:mainSkills[0]?.item_id??null,completedActivities:[],carried_items:[]},state:mainSkills.length?undefined:'all_skills_confirmed'};
}
export function roadmapView(payload){
 const r=payload?.roadmap; const items=[...(r?.mainSkills??[])].sort((a,b)=>a.order-b.order);
 const nextId=r && Object.hasOwn(r,"next_item_id") ? r.next_item_id : payload?.next_item_id??null;
 const history=new Map(); for(const item of [...(r?.completedActivities??payload?.completedActivities??[]),...items.filter(i=>i.status==='completed')]) if(item.item_id!=null)history.set(String(item.item_id),item);
 return {roadmap:r,items,next:items.find(i=>String(i.item_id)===String(nextId)),percent:r?.progress_percent??payload?.progress_percent??null,history:[...history.values()],allConfirmed:payload?.state==='all_skills_confirmed'};
}
export const lessonsFor=state=>roadmapView(mockRoadmap(state)).items;
export const nextLesson=state=>roadmapView(mockRoadmap(state)).next;
export const roadmapProgress=state=>{const v=roadmapView(mockRoadmap(state));return {percent:v.percent,done:v.items.filter(i=>i.status==='completed').length,total:v.items.length};};
export const activityRoute=item=>`/courses/${encodeURIComponent(item.item_id)}`;
export const isAvailable=(item,view)=>item.status==='completed'||String(item.item_id)===String(view.next?.item_id);
export function getCourse(id){for(const path of careerPaths){const skill=path.skills.find(s=>courseId(s)===id);if(skill)return {id,skill,path};}return null;}
