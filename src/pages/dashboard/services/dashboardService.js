import {getCareer} from '../../careers/services/careerCatalog.js';
import {mockRoadmap,roadmapView} from '../../roadmap/services/roadmapService.js';
// Preview adapter only. Account and career are taken from the shared context.
export function mockDashboard(state){
 const career=getCareer(state.path), view=roadmapView(mockRoadmap(state));
 const status=career?(view.roadmap?'active':'chosen'):(state.major||state.confirmed.length?'incomplete':'new');
 return {state:status,progress:status==='active'?{progress_percent:view.percent}:null,next_activity:view.next??null,suggested_project:view.next?.suggestedProject??null};
}
export const dashboardKeys=scope=>{const prefix=scope??['inactive-student'];return {summary:[...prefix,'dashboard','summary'],progress:[...prefix,'dashboard','progress'],roadmap:[...prefix,'roadmap','current']};};
export async function refreshDashboard(client,scope,{roadmap=false,progress=false}={}){
 const k=dashboardKeys(scope);const keys=[k.summary,...(progress||roadmap?[k.progress]:[]),...(roadmap?[k.roadmap]:[])];
 await Promise.all(keys.map(queryKey=>client.invalidateQueries({queryKey})));
}
