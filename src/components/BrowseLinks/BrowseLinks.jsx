import { GUIDE_LINKS, STATE_LINKS } from "./links";

const HEADING = "text-2xl md:text-3xl font-bold text-brand-title-color font-merriweather mb-6";
const MORE = "inline-block mt-6 font-bold font-rethink text-brand-blue hover:underline";

// <a> and not <Link>: these pages are separate from the React app
const BrowseLinks = () => (
  <div className="max-w-7xl mx-auto px-4 md:px-6 grid gap-12 lg:grid-cols-2">
    <section aria-labelledby="browse-states-heading">
      <h2 id="browse-states-heading" className={HEADING}>
        Garage Sales by State
      </h2>
      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-rethink">
        {STATE_LINKS.map(({ name, path }) => (
          <li key={path}>
            <a
              href={path}
              className="block rounded-xl bg-brand-light-orange px-4 py-3 font-semibold text-brand-title-color hover:underline"
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
      <a href="/garage-sales/" className={MORE}>
        See all states and cities
      </a>
    </section>

    <section aria-labelledby="browse-guides-heading">
      <h2 id="browse-guides-heading" className={HEADING}>
        Garage Sale Guides
      </h2>
      <ul className="divide-y divide-gray-200 border-y border-gray-200 font-rethink">
        {GUIDE_LINKS.map(({ name, path }) => (
          <li key={path}>
            <a href={path} className="block py-3 font-semibold text-brand-title-color hover:underline">
              {name}
            </a>
          </li>
        ))}
      </ul>
      <a href="/guides/" className={MORE}>
        See all guides
      </a>
    </section>
  </div>
);

export default BrowseLinks;
