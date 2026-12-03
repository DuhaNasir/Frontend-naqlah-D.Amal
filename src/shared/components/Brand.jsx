import { Link } from "react-router-dom";

export default function Brand() {
  return (
    <Link to="/" className="brand" aria-label="نَقلة — الرئيسية">
      <img
        className="brand-mark"
        src={`${import.meta.env.BASE_URL}logo.svg`}
        width={370}
        height={440}
        alt=""
      />
      <span className="brand-name">
        نَقلة<small>NAQLAH</small>
      </span>
    </Link>
  );
}
