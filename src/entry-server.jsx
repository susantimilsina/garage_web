// Runs at build time only. Turns the home, sales and terms pages into HTML, so search
// engines and AI tools can read them without JavaScript. See scripts/prerender.mjs.
import { renderToString } from "react-dom/server";
import { HelmetProvider } from "react-helmet-async";
import { StaticRouter } from "react-router-dom/server";
import Home from "./Home/Home";
import SalesList, { fetchFirstSales } from "./pages/SalesList/SalesList";
import TermsAndConditions from "./TermsAndConditions/TermsAndConditions";

export { fetchFirstSales };

const PAGES = {
  "/": () => <Home />,
  "/sales": ({ initialSales }) => <SalesList initialSales={initialSales} />,
  "/terms-and-conditions": () => <TermsAndConditions />,
};

export const renderPage = (path, props = {}) => {
  const context = {};
  const html = renderToString(
    <HelmetProvider context={context}>
      <StaticRouter location={path}>{PAGES[path](props)}</StaticRouter>
    </HelmetProvider>
  );
  const { title, meta, link, script } = context.helmet;
  return { html, head: [title, meta, link, script].map(String).join("\n") };
};
