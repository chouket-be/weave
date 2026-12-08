import { createRoot, hydrateRoot } from "react-dom/client";
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import "@chouket/weave-ui/documentation.css";
import { Documentation } from "./Documentation";

const root = document.getElementById("documentation");
if (!root) throw new Error("Missing documentation root");

const page = root.dataset.page;
if (page) hydrateRoot(root, <Documentation page={page} />);
else createRoot(root).render(<Documentation page="index" />);
