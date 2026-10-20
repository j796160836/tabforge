import { createRoot } from "react-dom/client";
import { App } from "./App";
import "@tabforge/viewer/viewer.css";
import "./style.css";

const root = document.getElementById("root")!;
createRoot(root).render(<App uri={root.dataset.uri ?? ""} />);
