import test from 'node:test';
import assert from 'node:assert/strict';
import {careerPaths} from '../src/pages/careers/services/careerCatalog.js';
import {mockRoadmap,roadmapView,isAvailable} from '../src/pages/roadmap/services/roadmapService.js';
import {submitProject,createRoadmapApi} from '../src/pages/roadmap/services/roadmapApi.js';
import {refreshRoadmapCompletionData} from '../src/pages/roadmap/services/roadmapCompletionRefresh.js';
test('six paths, confirmed exclusions and next item',()=>{for(const p of careerPaths){const v=roadmapView(mockRoadmap({path:p.id,started:true,confirmed:[p.skills[0]]}));assert.equal(v.items.length,p.skills.length-1);assert.ok(isAvailable(v.items[0],v));assert.ok(!isAvailable(v.items[1],v));}});
test('server progress and deduplicated history',()=>{const item={item_id:4,status:'completed'};const v=roadmapView({roadmap:{mainSkills:[item],progress_percent:73,completedActivities:[item],next_item_id:null}});assert.equal(v.percent,73);assert.equal(v.history.length,1);assert.equal(roadmapView({roadmap:null}).percent,null);});
test('save then complete, retry same work, read only on success',async()=>{const calls=[];let accepted=false;const api={save:async(body,id)=>{calls.push(['save',id]);return {project:{work_id:17}}},complete:async(i,w)=>{calls.push(['complete',i,w]);return {completed:accepted,missingConcepts:['JSX']}},read:async()=>{calls.push(['read']);return {roadmap:{}}}};const first=await submitProject(api,{itemId:31,title:'Project',description:'Evidence'});assert.equal(first.result.completed,false);accepted=true;await submitProject(api,{itemId:31,title:'Project',description:'More evidence',workId:first.workId});assert.deepEqual(calls,[['save',undefined],['complete',31,17],['save',17],['complete',31,17],['read']]);});
test('transport rejects mock IDs',()=>{const api=createRoadmapApi(()=>{throw Error('unexpected request')});assert.throws(()=>api.complete('mock:1',17));});
import {mockDashboard,refreshDashboard} from '../src/pages/dashboard/services/dashboardService.js';
test('dashboard four states and shared next item',()=>{const s={confirmed:[],major:'',path:'',started:false};assert.equal(mockDashboard(s).state,'new');assert.equal(mockDashboard({...s,major:'CS'}).state,'incomplete');assert.equal(mockDashboard({...s,path:'web'}).state,'chosen');const active={...s,path:'web',started:true};const d=mockDashboard(active);assert.equal(d.state,'active');assert.equal(d.progress.progress_percent,0);assert.equal(d.next_activity.item_id,roadmapView(mockRoadmap(active)).next.item_id);assert.equal(mockDashboard(s).progress,null);});
test('dashboard invalidation keys',async()=>{const keys=[];await refreshDashboard({invalidateQueries:async({queryKey})=>keys.push(queryKey)},['student',1],{roadmap:true});assert.deepEqual(keys,[['student',1,'dashboard','summary'],['student',1,'dashboard','progress'],['student',1,'roadmap','current']]);});
test('successful roadmap completion refreshes all supported student-scoped data',async()=>{
 const scope=['student',7], invalidated=[], requested=[];
 const client={
  invalidateQueries:async({queryKey,exact})=>invalidated.push({queryKey,exact}),
  cancelQueries:async()=>{},
  fetchQuery:async({queryKey,queryFn})=>{requested.push(queryKey);return queryFn({signal:undefined});},
 };
 await refreshRoadmapCompletionData(client,{
  scope,studentId:'7',
  apiRequest:async(path)=>{
   requested.push(path);
   if(path==='/api/practical-works') return {success:true,projects:[]};
   if(path==='/api/profile') return {success:true,user:{user_id:7,full_name:'Student',email:'student@example.test'}};
   return {data:[]};
  },
 });
 const invalidationKeys=invalidated.map(({queryKey})=>queryKey);
 for(const queryKey of [
  [...scope,'practical-works'],
  [...scope,'student-skills','candidates'],
  [...scope,'profile'],
  [...scope,'dashboard','summary'],
  [...scope,'dashboard','progress'],
  [...scope,'roadmap','current'],
 ]) assert.ok(invalidationKeys.some((key)=>JSON.stringify(key)===JSON.stringify(queryKey)));
 assert.equal(requested.filter((entry)=>entry==='/api/student-skills/confirmed').length,2);
 for(const path of ['/api/practical-works','/api/student-skills/candidates','/api/profile']) assert.ok(requested.includes(path));
 assert.ok(!requested.some((entry)=>typeof entry==='string'&&entry.includes('skill-extraction')));
});
