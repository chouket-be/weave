import type { ComponentProps } from "react";
import { Form } from "./components";
import "./documentation.css";

export function DocumentationSearch(props: ComponentProps<"form">) {
  return (
    <Form {...props} className="weave-documentation-search" role="search" />
  );
}

export function DocumentationArticle(props: ComponentProps<"article">) {
  return <article {...props} className="weave-documentation-article" />;
}

export function DocumentationTable(props: ComponentProps<"table">) {
  return (
    <div className="weave-documentation-table">
      <table {...props} />
    </div>
  );
}

export function DocumentationImage(props: ComponentProps<"img">) {
  return (
    <img
      {...props}
      className="weave-documentation-image"
      loading="lazy"
      decoding="async"
    />
  );
}
