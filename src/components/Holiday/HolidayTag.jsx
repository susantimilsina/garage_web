import { getHolidayTag } from "../../utils/season";
import { getTimeSlots, isSaleExpired } from "../../utils/saleHelpers";

const STYLES = {
  christmas: "bg-white text-brand-green ring-1 ring-inset ring-brand-green",
  newYear: "bg-[#FFE7B0] text-[#5F4305]",
};

const ICONS = {
  christmas: "M6 0l3.4 4.5H7.8L11 9H7v3H5V9H1l3.2-4.5H2.6z",
  newYear: "M6 0l1.4 4.6L12 6 7.4 7.4 6 12 4.6 7.4 0 6l4.6-1.4z",
};

/** "Christmas week" or "New Year" pill for sales on those dates, otherwise nothing. */
const HolidayTag = ({ sale, className }) => {
  const tag = isSaleExpired(sale) ? null : getHolidayTag(getTimeSlots(sale));
  if (!tag) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold rounded-full whitespace-nowrap ${STYLES[tag.key]} ${className}`}
    >
      <svg className="w-3 h-3" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
        <path d={ICONS[tag.key]} />
      </svg>
      {tag.label}
    </span>
  );
};

export default HolidayTag;
