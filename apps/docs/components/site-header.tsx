// The showroom is static HTML: this island gives it the header of the documentation (brand, search and theme).
import { createRoot } from "react-dom/client";
import { DocumentHeader } from "@chouket/weave-ui/components";
import { SiteTools, siteBrand, siteStatus } from "../site";
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import "@chouket/weave-ui/documentation.css";

const host = document.getElementById("site-header");
if (host)
  createRoot(host).render(
    <DocumentHeader brand={siteBrand} status={siteStatus} tools={<SiteTools />} />,
  );
