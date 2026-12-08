
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { App } from "antd";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { confirmedSkillsQuery } from "../../pages/auth/api/liveCvApi.js";
import { profileQuery, syncAuthenticatedProfile } from "../../pages/profile/api/profileApi.js";
import { useLiveSession } from "../../pages/auth/hooks/useLiveSession.js";
import { mockAuthEnabled } from "../../pages/auth/services/authMode.js";
import { canonicalSkill, sampleSkills } from "../../pages/auth/services/demoExtraction.js";
import { questionnaireReady } from "../../pages/careers/services/careerMatching.js";
import { normalizeWorkProgress, patchWorkProgress } from "../../pages/practical-work/services/workProgress.js";
import { applyCvSkillPatch, normalizeCvSkillState, projectCvSkillState } from "./cvSkillState.js";
import { createLiveProgress } from "./liveProgressStorage.js";
import { createPrototypeProgress, prototypeProgressKey } from "./prototypeProgressStorage.js";

const INTEREST_VERSION = 2;

export const initialState = () => ({
  logged: false,
  name: "",
  email: "",
  major: "",
  avatar: "",
  cv: "",
  cvReview: null,
  candidates: [],
  review: [],
  confirmed: [],
  manualSkills: [],
  unconfirmedManualSkills: [],
  covered: [],
  interests: {},
  interestVersion: INTEREST_VERSION,
  interestSubmitted: false,
  pathMode: "",
  path: "",
  started: false,
  completed: {},
  courses: [],
  works: [],
  workOnlyConfirmed: [],
  onboarding: true,
});

// Preserve context identity when Vite hot-reloads this module during development.
const Context = import.meta.hot?.data.naqlahContext ?? createContext(null);
if (import.meta.hot) import.meta.hot.data.naqlahContext = Context;

function normalizeState(saved) {
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
    return initialState();
  }

  const state = normalizeCvSkillState(normalizeWorkProgress({
    ...initialState(),
    ...saved,
    workOnlyConfirmed: saved.workOnlyConfirmed,
  }));

  if (saved.interestVersion !== INTEREST_VERSION) {
    state.interests = {};
    state.interestSubmitted = false;
    state.interestVersion = INTEREST_VERSION;
  }

  // Older skill reviews could clear the path choice after an interest submission.
  if (questionnaireReady(state) && !["direct", "interest"].includes(state.pathMode)) {
    return { ...state, pathMode: "interest" };
  }

  return state;
}

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(prototypeProgressKey) || "null");
    return normalizeState(saved);
  } catch {
    return initialState();
  }
}

export function NaqlahProvider({ children }) {
  const live = useLiveSession();
  return (
    <StudentProvider key={live.user?.id ?? "guest"} live={live}>
      {children}
    </StudentProvider>
  );
}

function StudentProvider({ children, live }) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const scope = live.studentQueryKey;
  const profile = useQuery(profileQuery(scope, live.apiRequest, live.user?.id));

  useEffect(() => {
    if (scope && profile.data) syncAuthenticatedProfile(queryClient, scope, profile.data);
  }, [profile.data, queryClient, scope]);

  const [progress] = useState(() => mockAuthEnabled
    ? createPrototypeProgress(readState(), (snapshot) => {
      localStorage.setItem(prototypeProgressKey, JSON.stringify(snapshot));
    })
    : createLiveProgress(live.user, initialState, normalizeState));

  const [state, renderState] = useState(progress.current);

  useEffect(() => {
    try {
      progress.persist();
    } catch {
      // Students can still use the current in-memory state if storage is unavailable.
    }
  }, [progress, state]);

  const setState = useCallback(
    (change, options) => renderState(progress.replace(change, options)),
    [progress],
  );

  const patch = useCallback(
    (changes, options) => setState((previous) => {
      const next = typeof changes === "function" ? changes(previous) : changes;
      const { workOnlyConfirmed } = patchWorkProgress(previous, next);
      return applyCvSkillPatch(previous, { ...next, workOnlyConfirmed });
    }, options),
    [setState],
  );

  const resetDemo = useCallback((scenario = "new") => {
    if (!mockAuthEnabled) {
      try {
        renderState(progress.reset());
        return true;
      } catch {
        message.error("تعذّرت إعادة ضبط التقدّم في هذا المتصفح.");
        return false;
      }
    }

    const next = initialState();

    if (scenario !== "new")
      Object.assign(next, {
        logged: true,
        name: "ضحى",
        email: "duha@example.com",
        major: "علوم الحاسب",
        onboarding: false,
      });

    if (scenario === "returning")
      Object.assign(next, {
        cv: "سيرة تجريبية",
        confirmed: ["HTML", "CSS", "JavaScript", "React", "Python", "SQL"],
        candidates: sampleSkills,
        review: ["HTML", "CSS", "JavaScript", "React", "Python", "SQL"],
        path: "web",
        pathMode: "direct",
        started: true,
        completed: {
          "concept:Git": {
            title: "Git",
            pathName: "تطوير البرمجيات والويب",
            skills: ["Git"],
          },
        },
        covered: ["Git"],
      });

    setState(next);
    return true;
  }, [message, progress, setState]);

  const authStatus = mockAuthEnabled
    ? (state.logged ? "authenticated" : "guest")
    : live.status;
  const confirmed = useQuery(confirmedSkillsQuery(live.studentQueryKey, live.apiRequest));
  const confirmedNames = [...new Set(confirmed.data?.map(({ name }) => canonicalSkill(name)))];
  const identity = profile.data ?? live.user;
  const student = mockAuthEnabled ? projectCvSkillState(state) : {
    ...state,
    name: identity?.name ?? "",
    email: identity?.email ?? "",
    major: identity?.major ?? "",
    avatar: identity?.avatar ?? "",
    logged: authStatus === "authenticated",
    confirmed: confirmedNames,
    review: confirmedNames,
  };

  async function signOut() {
    if (mockAuthEnabled) {
      patch({ logged: false });
      return true;
    }
    try {
      return await live.signOut();
    } catch {
      message.error("تعذّر تسجيل الخروج. حاول مرة أخرى.");
      return false;
    }
  }

  return (
    <Context.Provider value={{
      state: student,
      patch,
      setState,
      resetDemo,
      authStatus,
      studentId: live.user?.id,
      confirmedSkills: confirmed,
      profile,
      apiRequest: live.apiRequest,
      studentQueryKey: live.studentQueryKey,
      startLiveSession: live.start,
      retryLiveVerification: live.retry,
      signingOut: live.signingOut,
      signOut,
    }}>
      {children}
    </Context.Provider>
  );
}

export function useNaqlah() {
  const value = useContext(Context);
  if (!value) throw new Error("useNaqlah must be inside NaqlahProvider");
  return value;
}
