import { useNavigate } from "react-router-dom";
import { useNaqlah } from "../../../shared/context/NaqlahContext.jsx";
import { prepareCvReview } from "../services/demoExtraction.js";
import { prepareManualReview } from "../services/skillReviewService.js";
import { useCvFileSelection } from "./useCvFileSelection.js";

export function useCvUpload() {
  const { state, patch } = useNaqlah();
  const navigate = useNavigate();
  const upload = useCvFileSelection(
    (cv) => patch({ cv }),
    (skills) => {
      patch((previous) => prepareCvReview(previous, skills));
      navigate("/onboarding/skills");
    },
  );
  const { cancelReview } = upload;

  const selectDemo = () => {
    cancelReview();
    patch({ cv: "سيرة تجريبية · Naqlah" });
  };

  const removeFile = () => {
    cancelReview();
    patch({ cv: "" });
  };

  const skip = () => {
    cancelReview();
    patch(prepareManualReview(state));
    navigate("/onboarding/skills");
  };

  return {
    fileName: state.cv,
    backTo: state.onboarding ? "/auth" : "/profile",
    ...upload,
    selectDemo,
    removeFile,
    skip,
  };
}
