import { useEffect, useId, useRef, useState } from "react";

export default function WorkDescription({ text }) {
  const [expanded, setExpanded] = useState(false);
  const [overflow, setOverflow] = useState(false);
  const preview = useRef(null);
  const id = useId();

  useEffect(() => {
    const element = preview.current;
    const measure = () => {
      const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight);
      setOverflow(element.scrollHeight > 3 * lineHeight + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, expanded]);

  return (
    <div className="work-card-description min-w-0">
      <p ref={preview} id={id} dir="auto"
        className={`small whitespace-pre-wrap leading-5 text-start [overflow-wrap:anywhere] ${expanded ? "" : "max-h-[3lh] overflow-hidden"}`}>
        {text}
      </p>
      {overflow && (
        <button type="button" className="text-link small" aria-expanded={expanded} aria-controls={id}
          onClick={() => setExpanded((previous) => !previous)}>
          {expanded ? "عرض أقل" : "عرض المزيد"}
        </button>
      )}
    </div>
  );
}
