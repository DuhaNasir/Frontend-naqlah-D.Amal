import test from "node:test";
import assert from "node:assert/strict";
import { careerPaths } from "../src/pages/careers/services/careerCatalog.js";
import {
  interestMatch,
  questionnaireComplete,
  rankCareers,
  skillGap,
  skillMatch,
} from "../src/pages/careers/services/careerMatching.js";
import {
  mockRoadmap,
  roadmapView,
} from "../src/pages/roadmap/services/roadmapService.js";

const career = (id) => careerPaths.find((path) => path.id === id);

const state = () => ({
  confirmed: [],
  covered: [],
  interests: {},
  interestSubmitted: false,
  path: "web",
  started: true,
  completed: {},
});

const answers = {
  "web-1": 1,
  "web-2": 1,
  "mobile-1": 3,
  "mobile-2": 3,
  "security-1": 4,
  "security-2": 4,
  "ai-ml-1": 5,
  "ai-ml-2": 5,
  "network-1": 0,
  "network-2": 0,
  "data-analysis-1": 2,
  "data-analysis-2": 2,
};

test("confirmed skills take precedence even when another career has greater interest match", () => {
  const current = {
    ...state(),
    confirmed: ["HTML", "JavaScript"],
    interests: answers,
    interestSubmitted: true,
  };

  assert.equal(rankCareers(current)[0].id, "web");
  assert.equal(skillMatch(career("web"), current.confirmed), 29);
  assert.equal(interestMatch(career("ai-ml"), current), 100);
});

test("course-only concepts do not create skill scores or a computed gap", () => {
  const current = {
    ...state(),
    covered: ["HTML", "JavaScript"],
    interests: answers,
    interestSubmitted: true,
  };

  assert.equal(rankCareers(current)[0].id, "ai-ml");
  assert.equal(skillMatch(career("web"), current.confirmed), null);
  assert.equal(skillGap(career("web"), current.confirmed), null);
});

test("all questions are required; unknown answers are excluded rather than scored zero", () => {
  assert.equal(questionnaireComplete({ "web-1": 5 }), false);
  assert.equal(questionnaireComplete(answers), true);

  const current = {
    ...state(),
    interests: answers,
    interestSubmitted: true,
  };

  assert.equal(interestMatch(career("network"), current), null);
  assert.equal(interestMatch(career("web"), current), 0);

  assert.equal(
    interestMatch(career("ai-ml"), {
      ...state(),
      interests: answers,
    }),
    null
  );

  assert.equal(rankCareers(current).at(-1).id, "network");
});

test("review candidates and duplicate skills cannot inflate a confirmed match", () => {
  const current = {
    ...state(),
    confirmed: ["HTML", "HTML"],
    candidates: ["CSS"],
  };

  assert.equal(skillMatch(career("web"), current.confirmed), 14);
  assert.deepEqual(skillGap(career("web"), current.confirmed).matched, [
    "HTML",
  ]);
});

test("path changes preserve local completion records and server completion history", () => {
  const completed = {
    "concept:Testing": {
      title: "Testing",
      skills: ["Testing"],
    },
  };

  const current = {
    ...state(),
    path: "web",
    completed,
  };

  const web = roadmapView(mockRoadmap(current));

  const mobileState = {
    ...current,
    path: "mobile",
  };

  const mobilePayload = mockRoadmap(mobileState);
  const mobile = roadmapView(mobilePayload);

  assert.equal(web.roadmap.path_id, "web");
  assert.equal(mobile.roadmap.path_id, "mobile");

  assert.ok(web.items.some((item) => item.title === "Testing"));
  assert.ok(mobile.items.some((item) => item.title === "Testing"));

  assert.equal(current.completed, completed);
  assert.equal(mobileState.completed, completed);

  assert.deepEqual(completed, {
    "concept:Testing": {
      title: "Testing",
      skills: ["Testing"],
    },
  });

  const completedItem = {
    item_id: 17,
    skill_id: 5,
    title: "Testing",
    status: "completed",
  };

  const adapted = roadmapView({
    roadmap: {
      ...mobilePayload.roadmap,
      mainSkills: mobilePayload.roadmap.mainSkills.filter(
        (item) => item.title !== "Testing"
      ),
      completedActivities: [completedItem],
    },
  });

  assert.deepEqual(adapted.history, [completedItem]);
  assert.equal(adapted.history[0].item_id, 17);
  assert.ok(!adapted.items.some((item) => item.title === "Testing"));
});

test("synthetic web student has expected skill match and gap", () => {
  const confirmed = ["HTML", "JavaScript"];

  assert.equal(skillMatch(career("web"), confirmed), 29);

  const gap = skillGap(career("web"), confirmed);

  assert.deepEqual(gap.matched, ["HTML", "JavaScript"]);
  assert.deepEqual(gap.missing, [
    "CSS",
    "Testing",
    "Responsive Design",
    "Accessibility",
    "Cross-browser Compatibility",
  ]);
});

test("synthetic student has expected interest match scores", () => {
  const current = {
    ...state(),
    interests: answers,
    interestSubmitted: true,
  };

  assert.equal(interestMatch(career("web"), current), 0);
  assert.equal(interestMatch(career("mobile"), current), 50);
  assert.equal(interestMatch(career("security"), current), 75);
  assert.equal(interestMatch(career("ai-ml"), current), 100);
  assert.equal(interestMatch(career("network"), current), null);
  assert.equal(interestMatch(career("data-analysis"), current), 25);
});

test("unknown answer is excluded from interest average", () => {
  const current = {
    ...state(),
    interests: {
      ...answers,
      "web-1": 5,
      "web-2": 0,
    },
    interestSubmitted: true,
  };

  assert.equal(interestMatch(career("web"), current), 100);
});

test("student without confirmed skills is ranked by interest", () => {
  const current = {
    ...state(),
    confirmed: [],
    interests: answers,
    interestSubmitted: true,
  };

  assert.equal(skillMatch(career("web"), current.confirmed), null);
  assert.equal(skillGap(career("web"), current.confirmed), null);
  assert.equal(rankCareers(current)[0].id, "ai-ml");
});

test("shared skill contributes to every relevant career", () => {
  const confirmed = ["Testing"];

  assert.equal(skillMatch(career("web"), confirmed), 14);
  assert.equal(skillMatch(career("mobile"), confirmed), 25);

  assert.deepEqual(skillGap(career("web"), confirmed).matched, ["Testing"]);

  assert.deepEqual(skillGap(career("mobile"), confirmed).matched, ["Testing"]);
});

test("student with all required skills has full match and no gap", () => {
  const confirmed = [...career("web").skills];

  assert.equal(skillMatch(career("web"), confirmed), 100);

  const gap = skillGap(career("web"), confirmed);

  assert.deepEqual(gap.matched, career("web").skills);
  assert.deepEqual(gap.missing, []);
});
