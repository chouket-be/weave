// The showroom is static HTML: this island gives it the same theme control as the documentation and the component guide.
import { createRoot } from "react-dom/client";
import { ThemeSelect } from "@chouket/weave-ui/components";
import "@chouket/weave-ui/styles.css";

const host = document.getElementById("theme-select");
if (host) createRoot(host).render(<ThemeSelect />);
