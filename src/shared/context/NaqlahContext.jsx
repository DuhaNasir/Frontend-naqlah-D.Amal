
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { sampleSkills } from "../../pages/auth/services/demoExtraction.js";
import { questionnaireReady } from "../../pages/careers/services/careerMatching.js";
import { normalizeWorkProgress, patchWorkProgress } from "../../pages/practical-work/services/workProgress.js";
import { applyCvSkillPatch, normalizeCvSkillState, projectCvSkillState } from "./cvSkillState.js";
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

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(prototypeProgressKey) || "null");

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
  } catch {
    return initialState();
  }
}

export function NaqlahProvider({ children }) {
  const [progress] = useState(() => createPrototypeProgress(readState(), (snapshot) => {
    localStorage.setItem(prototypeProgressKey, JSON.stringify(snapshot));
  }));

  const [state, renderState] = useState(progress.current);

  useEffect(() => {
    try {
      progress.persist();
    } catch {
      /* The demo still works when browser storage is unavailable. */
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
  }, [setState]);

  return (
    <Context.Provider value={{ state: projectCvSkillState(state), patch, setState, resetDemo }}>
      {children}
    </Context.Provider>
  );
}

export function useNaqlah() {
  const value = useContext(Context);
  if (!value) throw new Error("useNaqlah must be inside NaqlahProvider");
  return value;
}
