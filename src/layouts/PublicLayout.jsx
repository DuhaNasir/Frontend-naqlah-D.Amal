import { useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import Brand from "../shared/components/Brand.jsx";
import Button from "../shared/components/Button.jsx";
import Icon from "../shared/components/Icon.jsx";
import PrototypeTools from "../shared/components/PrototypeTools.jsx";
import { useNaqlah } from "../shared/context/NaqlahContext.jsx";

const sections = [
  ["about", "عن نَقلة"],
  ["benefits", "لماذا نَقلة؟"],
  ["paths", "المسارات"],
  ["how-it-works", "كيف تعمل؟"],
];

function LandingNavigation({ section }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggle = useRef(null);

  const closeOnEscape = (event) => {
    if (event.key !== "Escape" || !menuOpen) return;
    event.preventDefault();
    setMenuOpen(false);
    toggle.current?.focus();
  };

  return (
    <>
      <button
        ref={toggle}
        type="button"
        className="icon-btn landing-menu-toggle"
        onClick={() => setMenuOpen((open) => !open)}
        onKeyDown={closeOnEscape}
        aria-expanded={menuOpen}
        aria-controls="landing-nav"
        aria-label={menuOpen ? "إغلاق أقسام الصفحة" : "فتح أقسام الصفحة"}
      >
        <Icon name="menu" />
      </button>
      <nav
        id="landing-nav"
        className={`landing-nav ${menuOpen ? "open" : ""}`}
        aria-label="أقسام الصفحة الرئيسية"
        onKeyDown={closeOnEscape}
      >
        {sections.map(([id, label]) => (
          <Link
            to={`/?section=${id}`}
            key={id}
            className={section === id ? "active" : ""}
            aria-current={section === id ? "location" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}

export default function PublicLayout() {
  const { state } = useNaqlah();
  const { key, pathname, search } = useLocation();
  const home = pathname === "/";
  const section = new URLSearchParams(search).get("section");
  return (
    <>
      <header className={`public-header ${home ? "landing-header" : ""}`}>
        <Brand />
        {home ? (
          <LandingNavigation key={key} section={section} />
        ) : (
          <nav className="public-nav" aria-label="التنقل العام">
            <Link to="/">الرئيسية</Link>
            <Link
              to="/careers"
              className={pathname.startsWith("/careers") ? "active" : ""}
            >
              المسارات المهنية
            </Link>
          </nav>
        )}
        <div className="public-action row">
          <span className="prototype-pill">
            <Icon name="lock" size={12} /> نموذج خاص
          </span>
          {state.logged ? (
            <Button to="/dashboard" icon="grid">
              لوحة التحكم
            </Button>
          ) : (
            <Button
              to="/auth?mode=login"
              variant={home ? "secondary" : "primary"}
              icon={false}
            >
              تسجيل الدخول
            </Button>
          )}
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className={home ? "public-footer landing-footer" : "public-footer"}>
        <Brand />
        <span>مهارة اليوم، نَقلة الغد.</span>
        {home ? <PrototypeTools inline /> : <span />}
      </footer>
    </>
  );
}
