import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { applyLocale, loadLocalePreference, resolveLocale } from "./i18n";

// Before the first render, so parsed songs and sample data come out in the right language.
applyLocale(resolveLocale(loadLocalePreference()));

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
