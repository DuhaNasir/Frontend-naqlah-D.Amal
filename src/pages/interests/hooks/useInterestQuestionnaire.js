import { mockAuthEnabled } from "../../auth/services/authMode.js";
import useMockInterestQuestionnaire from "./useMockInterestQuestionnaire.js";
import useLiveInterestQuestionnaire from "./useLiveInterestQuestionnaire.js";

const useInterestQuestionnaire = mockAuthEnabled
  ? useMockInterestQuestionnaire
  : useLiveInterestQuestionnaire;

export default useInterestQuestionnaire;