import {useQuery} from '@tanstack/react-query';
import {useNaqlah} from '../../../shared/context/NaqlahContext.jsx';
import {createRoadmapApi} from './roadmapApi.js';
import {dashboardKeys} from '../../dashboard/services/dashboardService.js';
export function useRoadmapSession(){const {apiRequest,studentQueryKey,studentId}=useNaqlah();return {api:apiRequest?createRoadmapApi(apiRequest):null,scope:studentQueryKey,studentId,apiRequest,keys:dashboardKeys(studentQueryKey)};}
export function useLiveSummary(){const {api,keys}=useRoadmapSession();return useQuery({queryKey:keys.summary,queryFn:({signal})=>api.dashboardSummary(signal),enabled:!!api,retry:false,staleTime:0,refetchOnMount:'always'});}
export function useLiveRoadmap(enabled=true){const {api,keys}=useRoadmapSession();return useQuery({queryKey:keys.roadmap,enabled:!!api&&enabled,retry:false,refetchOnMount:'always',queryFn:async({signal})=>{try{return await api.read(signal);}catch(e){if(e.status===404)return {roadmap:null};throw e;}}});}
export function errorText(e){return e?.status===401?'انتهت الجلسة. سجلي الدخول مجددًا.':e?.status===403?'لا توجد صلاحية لهذا الطلب.':e?.status===422?'تحققي من البيانات المدخلة.':e?.status===409?'تغيرت بيانات الخطة. راجعي أحدث نسخة.':[502,503].includes(e?.status)?'تعذر إتمام الطلب لدى الخادم. حاولي لاحقًا.':e?.status===500?'حدث خطأ داخلي في الخادم. حاولي لاحقًا.':'تعذر إتمام الطلب. حاولي مرة أخرى.';}
