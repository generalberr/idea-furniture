import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import App from "./App";
import { startLang } from "./i18n";

startLang().then(() => createRoot(document.getElementById("root")).render(<App />));
