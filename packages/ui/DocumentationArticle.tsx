import type { ComponentProps } from "react";
import { Form } from "./components";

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

/** Colour swatches with their name and value, such as the colours of an identity. */
export function DocumentationSwatches({
  colours,
}: {
  colours: readonly { name: string; value: string }[];
}) {
  return (
    <ul className="weave-documentation-swatches">
      {colours.map(({ name, value }) => (
        <li key={name}>
          <span
            className="weave-documentation-swatch"
            style={{ background: value }}
            aria-hidden="true"
          />
          <strong>{name}</strong>
          <code>{value}</code>
        </li>
      ))}
    </ul>
  );
}

/** Typeface specimens: each name set in its own family, with its role. */
export function DocumentationTypefaces({
  typefaces,
}: {
  typefaces: readonly { name: string; family: string; role: string }[];
}) {
  return (
    <ul className="weave-documentation-typefaces">
      {typefaces.map(({ name, family, role }) => (
        <li key={name}>
          <span
            className="weave-documentation-typeface"
            style={{ fontFamily: family }}
          >
            {name}
          </span>
          <span>{role}</span>
        </li>
      ))}
    </ul>
  );
}
