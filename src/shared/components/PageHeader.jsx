export default function PageHeader({ title, subtitle, action, align = "start" }) {
  return (
    <div className={align === "center" && !action ? "page-heading !block text-center" : "page-heading"}>
      <div>
        <h1 >{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
