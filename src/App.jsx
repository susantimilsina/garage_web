import "./App.css";
import { Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Home from "./Home/Home";
import ErrorPage from "./ErrorPage/ErrorPage";
import { readInitialSales } from "./utils/initialSales";
import { lazyPage } from "./utils/lazyPage";

// Other pages load on demand, so the home page doesn't download their code
const PrivacyPolicy = lazyPage(() => import("./PrivacyPolicy/PrivacyPolicy"));
const TermsAndConditions = lazyPage(() => import("./TermsAndConditions/TermsAndConditions"));
const SalesList = lazyPage(() => import("./pages/SalesList/SalesList"));
const SaleDetail = lazyPage(() => import("./pages/SaleDetail/SaleDetail"));

const PRERENDERED = { "/sales": SalesList, "/terms-and-conditions": TermsAndConditions };

/** Loads the code for a page that already has content, so it isn't blanked while waiting. */
export const preloadPage = (pathname) => PRERENDERED[pathname.replace(/\/$/, "")]?.preload();

const router = createBrowserRouter([
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/sales",
    element: <SalesList initialSales={readInitialSales()} />,
  },
  {
    path: "/sale/:id",
    element: <SaleDetail />,
  },
  {
    path: "/privacy-policy",
    element: <PrivacyPolicy />,
  },
  {
    path: "/privacy-policy/",
    element: <PrivacyPolicy />,
  },
  {
    path: "/terms-and-conditions",
    element: <TermsAndConditions />,
  },
  {
    path: "/terms-and-conditions/",
    element: <TermsAndConditions />,
  },
  {
    path: "*",
    element: <ErrorPage />,
  },
]);

const App = () => {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <RouterProvider router={router} />
    </Suspense>
  );
};

export default App;
