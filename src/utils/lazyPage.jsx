import { lazy } from "react";

/** Like React.lazy, but once `preload()` has finished the page shows at once, with no blank step. */
export const lazyPage = (load) => {
  const Lazy = lazy(load);
  let Loaded = null;
  const Page = (props) => (Loaded ? <Loaded {...props} /> : <Lazy {...props} />);
  Page.preload = async () => {
    Loaded = (await load()).default;
  };
  return Page;
};
