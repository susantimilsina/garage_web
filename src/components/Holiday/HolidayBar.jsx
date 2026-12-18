import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

const STORAGE_KEY = "holiday-bar-closed";

const readClosed = () => {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

/** Whether the greeting bar was closed, remembered for this visit and season. */
export const useHolidayBar = (season) => {
  const [closed, setClosed] = useState(readClosed);
  const close = () => {
    setClosed(season.key);
    try {
      sessionStorage.setItem(STORAGE_KEY, season.key);
    } catch {
      // Storage blocked: it stays closed until the next page load
    }
  };
  return { open: Boolean(season) && closed !== season?.key, close };
};

/** Slim greeting above the header. It slides away on scroll to leave room for the page. */
const HolidayBar = ({ season, collapsed, onClose, onSection }) => {
  const isHomePage = useLocation().pathname === "/";
  const { cta } = season;
  const ctaClass = "font-bold underline underline-offset-4 whitespace-nowrap";
  return (
    <div
      className={`overflow-hidden transition-[height] duration-300 motion-reduce:transition-none text-white font-rethink ${
        season.key === "christmas" ? "bg-brand-red" : "bg-brand-blue"
      } ${collapsed ? "h-0 invisible" : "h-11"}`}
    >
      <div className="relative h-11 flex items-center justify-center gap-3 md:gap-4 pl-4 pr-11 text-sm md:text-base">
        <span className="hidden sm:inline">{season.message}</span>
        <span className="sm:hidden truncate">{season.shortMessage}</span>
        {cta.section && isHomePage ? (
          <button onClick={() => onSection(cta.section)} className={ctaClass}>
            {cta.label}
          </button>
        ) : (
          <Link to={cta.to ?? `/#${cta.section}`} className={ctaClass}>
            {cta.label}
          </Link>
        )}
        <button
          onClick={onClose}
          aria-label="Close holiday message"
          className="absolute right-1 top-0 h-11 w-11 flex items-center justify-center text-xl leading-none"
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default HolidayBar;
