// Shared authenticated request supplied by NaqlahContext.
export function createRoadmapApi(apiRequest) {
 const request=(method,path,body,signal)=>apiRequest(`/api${path}`,{method,body,signal});
 const id=value=>{if(!/^\d+$/.test(String(value)))throw Error('Real database ID required');return encodeURIComponent(value);};
 return {dashboardSummary:signal=>request('GET','/dashboard/summary',undefined,signal),dashboardProgress:()=>request('GET','/dashboard/progress'),read:signal=>request('GET','/roadmaps/current',undefined,signal),generate:path_id=>request('POST','/roadmaps/generate',{path_id:Number(id(path_id))}),adapt:path_id=>request('POST','/roadmaps/adapt',{path_id:Number(id(path_id))}),save:({title,description},workId)=>request(workId==null?'POST':'PATCH',workId==null?'/practical-works':`/practical-works/${id(workId)}`,{work_type:'project',title,description}),complete:(itemId,workId)=>request('POST',`/roadmap-items/${id(itemId)}/complete`,{work_id:Number(id(workId))})};
}
export async function submitProject(api,{itemId,title,description,workId,onSaved=()=>{}}){
 if(!description.trim())throw Error('وصف التنفيذ مطلوب');
 const saved=await api.save({title,description},workId);const savedId=saved?.project?.work_id??workId;
 if(savedId==null)throw Error('Missing work_id');onSaved(savedId);
 const result=await api.complete(itemId,savedId);
 if(typeof result?.completed!=='boolean')throw Error('Missing completion result');
 return {workId:savedId,result,roadmap:result.completed?await api.read().catch(()=>null):null};
}
