import { Upload } from "antd";
import Icon from "../../../shared/components/Icon.jsx";

export default function CvFilePicker({ fileName, accept, removeFile, live = false, disabled = false }) {
  return (
    <>
      {fileName ? (
        <div className="cv-file">
          <Icon name="file" size={30} />
          <div>
            <strong dir="auto">{fileName}</strong>
            <p className="small">{live ? "جاهزة لمراجعة المهارات" : "جاهزة لتجربة مراجعة المهارات"}</p>
          </div>
          <button
            className="icon-btn shrink-0"
            style={{ marginInlineStart: "auto" }}
            onClick={removeFile}
            disabled={disabled}
            aria-label="إزالة السيرة"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      ) : (
        <Upload.Dragger
          beforeUpload={accept}
          accept={live ? ".pdf,.docx,.txt" : undefined}
          disabled={disabled}
          showUploadList={false}
          multiple={false}
          className="cv-dragger"
        >
          <span className="upload-icon">
            <Icon name="upload" size={28} />
          </span>
          <h3>اسحب سيرتك هنا أو اختر ملفًا</h3>
          <p className="small mt-1">
            {live ? "PDF أو DOCX أو TXT، حتى 5 MB" : "ارفق سيرتك الذاتية باللغة الأنجليزية"}
          </p>
          <span className="btn primary mt-3">
            اختيار سيرة ذاتية <Icon name="plus" size={16} />
          </span>
        </Upload.Dragger>
      )}
      <p className="small muted mt-3">
        سنقرأ من سيرتك الذاتية الأقسام التالية: المهارات التقنية، المشاريع،
        والخبرات.
      </p>
    </>
  );
}
