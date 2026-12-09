import React, {
  type ComponentProps,
  type InputHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";
import { classes, type DocumentBrand, type Tone } from "./internal.ts";
import { HostLink } from "./link-context.tsx";

export function Button({
  tone = "secondary",
  type = "button",
  className,
  ...props
}: ComponentProps<"button"> & {
  tone?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "danger-fill";
}) {
  return (
    <button
      type={type}
      className={classes("ck-ui-button", className)}
      data-tone={tone}
      {...props}
    />
  );
}

type FieldProps = {
  label: ReactNode;
  /** The control: one `Input`, `Select`, `Textarea` or native control. */
  children: ReactNode;
  className?: string;
  inline?: boolean;
} & (
  | { help?: undefined; error?: undefined; id?: string }
  | {
      /** A line of help under the control, which the control is described by. */
      help?: ReactNode;
      /** The error under the control: the control is described by it and marked invalid. */
      error?: ReactNode;
      /** The control's id. Its help and error take `${id}-help` and `${id}-error`. */
      id: string;
    }
);

/**
 * A label around its control. With `help` or `error` (and the control's `id`), the lines go under the control and
 * Field ties them to it with `aria-describedby`, and `aria-invalid` when there is an error.
 */
export function Field({
  label,
  children,
  className,
  inline = false,
  help,
  error,
  id,
}: FieldProps) {
  const helpId = help ? id + "-help" : undefined;
  const errorId = error ? id + "-error" : undefined;
  const control =
    id && React.isValidElement<Record<string, unknown>>(children)
      ? React.cloneElement(children, {
          id,
          ...((helpId || errorId) && {
            "aria-describedby": [
              children.props["aria-describedby"],
              helpId,
              errorId,
            ]
              .filter(Boolean)
              .join(" "),
          }),
          ...(errorId && { "aria-invalid": true }),
        })
      : children;
  const field = (
    <label
      className={classes("ck-ui-field", className)}
      data-inline={inline || undefined}
    >
      <span>{label}</span>
      {control}
    </label>
  );
  return helpId || errorId ? (
    <div className="ck-ui-field-group">
      {field}
      {help && <FieldHelp id={helpId}>{help}</FieldHelp>}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  ) : (
    field
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={classes("ck-ui-input", className)} {...props} />;
}

export function Select({
  className,
  options,
  children,
  ...props
}: ComponentProps<"select"> & {
  options?: readonly { value: string; label: string }[];
}) {
  return (
    <select className={classes("ck-ui-input", className)} {...props}>
      {options
        ? options.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))
        : children}
    </select>
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={classes("ck-ui-input", className)} {...props} />;
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={classes("ck-ui-label", className)} {...props} />;
}

export function FieldHelp({ className, ...props }: ComponentProps<"p">) {
  return <p className={classes("ck-ui-field-help", className)} {...props} />;
}

export function FieldError({ className, ...props }: ComponentProps<"p">) {
  return <p className={classes("ck-ui-field-error", className)} {...props} />;
}

/**
 * What a confirmed change will do, one row per effect, placed in a `Dialog` or `Confirm` before its actions. Name the
 * list with `label` when the dialog's heading does not say what it holds.
 */
export function ConfirmList({
  label,
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <ul className="ck-ui-confirm-list" aria-label={label}>
      {children}
    </ul>
  );
}

/** One effect of a change: a short bold label (“Access”), then an optional muted explanation. */
export function ConfirmItem({
  label,
  children,
}: {
  label: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className="ck-ui-confirm-list__item">
      <strong>{label}</strong>
      {children && <span>{children}</span>}
    </li>
  );
}

export function Checkbox({
  label,
  className,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { label: ReactNode }) {
  return (
    <label className={classes("ck-ui-check", className)}>
      <input type="checkbox" {...props} />
      <span>{label}</span>
    </label>
  );
}

export function Switch({
  label,
  checked,
  onCheckedChange,
  pending = false,
  className,
  ...props
}: Pick<
  ComponentProps<"button">,
  "className" | "disabled" | "aria-describedby" | "aria-invalid"
> & {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  pending?: boolean;
}) {
  return (
    <button
      {...props}
      type="button"
      role="switch"
      className={classes("ck-ui-switch", className)}
      aria-label={label}
      aria-checked={checked}
      aria-busy={pending || undefined}
      aria-disabled={pending || undefined}
      onClick={pending ? undefined : () => onCheckedChange(!checked)}
    >
      <span className="ck-ui-switch__track" aria-hidden="true" />
    </button>
  );
}

export function ViewSwitcher<T extends string>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="ck-ui-views">
      {items.map((item) => (
        <Button
          key={item}
          tone="ghost"
          aria-pressed={value === item}
          onClick={() => onChange(item)}
        >
          {item}
        </Button>
      ))}
    </div>
  );
}

export function Status({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={classes("ck-ui-status", className)}
      data-tone={tone}
      {...props}
    />
  );
}

export function Notice({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"div"> & { tone?: Tone }) {
  return (
    <div
      className={classes("ck-ui-notice", className)}
      data-tone={tone}
      {...props}
    />
  );
}

export function EmptyState({
  heading,
  children,
  actions,
}: {
  /** The line shown first: a short sentence, not a heading of the page. */
  heading?: string;
  /** More lines, or the line itself when there is no `heading`. */
  children?: ReactNode;
  /** Shown below the line. */
  actions?: ReactNode;
}) {
  return (
    <div className="ck-ui-empty">
      {heading && <p>{heading}</p>}
      {children}
      {actions && <div className="ck-ui-empty__actions">{actions}</div>}
    </div>
  );
}

const iconPaths = {
  grid: <><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  pin: <><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z" /><path d="M12 14v7" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  settings: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  // Money coming in: an arrow down into a tray. A platform's payout: a bank front.
  income: <><path d="M12 3v11M7.5 9.5 12 14l4.5-4.5" /><path d="M4 14v5h16v-5" /></>,
  payout: <><path d="M3 10 12 5l9 5" /><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" /></>,
  // Writing an email: a paper plane. A file joined to it: a paper clip.
  send: <path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" />,
  attach: <path d="m20.5 11.5-8 8a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7" />,
  // Something to check: a triangle with an exclamation mark.
  alert: <><path d="M12 3.5 2.5 20h19z" /><path d="M12 10v4.5M12 17.5v.01" /></>,
  // More actions: three dots. A row that opens a page: a chevron.
  more: <><circle cx="5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="19" cy="12" r="1.2" /></>,
  chevron: <path d="m9 6 6 6-6 6" />,
  // Seen by one person only (D73): a padlock.
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  "chevron-left": <path d="m15 6-6 6 6 6" />,
};

export type IconName = keyof typeof iconPaths;

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {iconPaths[name]}
    </svg>
  );
}

export function IconButton({
  icon,
  label,
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, "children" | "aria-label"> & {
  icon: IconName;
  label: string;
}) {
  return (
    <Button
      {...props}
      className={classes("ck-ui-icon-button", className)}
      aria-label={label}
    >
      <Icon name={icon} />
    </Button>
  );
}

export function Tabs({
  label,
  views,
  className,
}: {
  label: string;
  /** `onClick` lets the host route a plain click itself; the link keeps its address for a new tab. */
  views: readonly {
    href: string;
    label: string;
    current?: boolean;
    onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  }[];
  className?: string;
}) {
  return (
    <nav aria-label={label} className={classes("ck-ui-tabs", className)}>
      <ul>
        {views.map((view) => (
          <li key={view.href}>
            <HostLink
              href={view.href}
              aria-current={view.current ? "page" : undefined}
              onClick={view.onClick}
            >
              {view.label}
            </HostLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export type PillTone = "accent" | "petrol" | "success" | "warning" | "muted" | "ink";

export function StatusPill({
  tone,
  dashed,
  struck,
  className,
  children,
}: {
  tone: PillTone;
  dashed?: boolean;
  struck?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={classes("ck-ui-pill", className)}
      data-tone={tone}
      data-dashed={dashed ? "" : undefined}
      data-struck={struck ? "" : undefined}
    >
      {children}
    </span>
  );
}

export function Progress({ value, label }: { value: number; label: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, value || 0)) * 100);
  return (
    <div
      className="ck-ui-progress"
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
    >
      <span style={{ inlineSize: percent + "%" }} aria-hidden="true" />
    </div>
  );
}

export function Pending({ pending }: { pending: boolean }) {
  return pending ? <span className="ck-ui-pending" aria-hidden="true" /> : null;
}

/**
 * How a row stands out from its neighbours:
 *   pending: not confirmed yet (dashed petrol border)   cancelled: no longer counts (title struck through)
 *   warning: something is missing (warning border)     outside: lives outside the application, not openable (hatched)
 *   paused: exists but switched off for now (title, meta and side muted; give `stateLabel` so it reads without colour)
 */
export type RowState = "pending" | "cancelled" | "warning" | "outside" | "paused";

/** What every list row takes, whatever element it is. */
export type RowProps = {
  /** What leads the row: an Avatar, a RowDot or a RowDate. */
  lead?: ReactNode;
  title: ReactNode;
  /** A second line in semibold, such as a subject. */
  subtitle?: ReactNode;
  /** The muted line under the title. */
  meta?: ReactNode;
  /** What sits at the end of the row: a status, a time, an amount. */
  side?: ReactNode;
  state?: RowState;
  /**
   * The state in words, shown as a muted pill at the end of the row (“Paused”), so the state never relies on colour
   * alone. Always give it with `state="paused"`.
   */
  stateLabel?: string;
  /** Keep subtitle and meta on one line each, cut with an ellipsis (an inbox). */
  clip?: boolean;
  /** Extra content under the meta, such as a status pill on a phone card. */
  children?: ReactNode;
};

function RowContent({ lead, title, subtitle, meta, side, stateLabel, children }: RowProps) {
  return (
    <>
      {lead}
      <span className="ck-ui-row__text">
        <span className="ck-ui-row__title">{title}</span>
        {subtitle && <span className="ck-ui-row__subtitle">{subtitle}</span>}
        {meta && <span className="ck-ui-row__meta">{meta}</span>}
        {children}
      </span>
      {(side || stateLabel) && (
        <span className="ck-ui-row__side">
          {stateLabel && <StatusPill tone="muted">{stateLabel}</StatusPill>}
          {side}
        </span>
      )}
    </>
  );
}

const rowData = ({ state, clip }: RowProps) => ({
  "data-state": state,
  "data-clip": clip ? "" : undefined,
});

/** One item of a list that opens it: a link, marked when it is the item shown beside the list. */
export function ListRow({
  href,
  current,
  ...row
}: RowProps & { href: string; current?: boolean }) {
  return (
    <HostLink
      className="ck-ui-row"
      href={href}
      aria-current={current ? "true" : undefined}
      {...rowData(row)}
    >
      <RowContent {...row} />
    </HostLink>
  );
}

/** The same row as a button, for a list that changes what the page shows without leaving it. */
export function ListRowButton({
  pressed,
  onClick,
  ...row
}: RowProps & { pressed: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="ck-ui-row"
      aria-pressed={pressed}
      onClick={onClick}
      {...rowData(row)}
    >
      <RowContent {...row} />
    </button>
  );
}

/** The same row, for an item that cannot be opened (a stay booked on a platform, a card in a record). */
export function ListRowStatic(row: RowProps) {
  return (
    <div className="ck-ui-row" {...rowData(row)}>
      <RowContent {...row} />
    </div>
  );
}

/** Initials, or the person's photo (D53), in a round tile, with a green dot when the person is online. Decorative: the row says the name. */
/** A person's initials for their Avatar: the first letters of two words, “?” for none. */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

export function Avatar({
  initials,
  large,
  online,
  photo,
}: {
  initials: string;
  large?: boolean;
  online?: boolean;
  photo?: string;
}) {
  return (
    <span
      className="ck-ui-avatar"
      data-size={large ? "lg" : undefined}
      aria-hidden="true"
    >
      {initials}
      {photo && <img className="ck-ui-avatar__photo" src={photo} alt="" />}
      {online && <span className="ck-ui-avatar__online" />}
    </span>
  );
}

/** A dot that lights up when the item waits for someone; `label` tells screen readers why. */
export function RowDot({ lit, label }: { lit: boolean; label: string }) {
  return (
    <span className="ck-ui-row__dot" data-lit={lit ? "" : undefined}>
      {lit && <span className="ck-ui-sr-only">{label}</span>}
    </span>
  );
}

/** A day as a calendar leaf: the weekday small, the day large. Decorative: the row says the dates in words. */
export function RowDate({ weekday, day }: { weekday: string; day: number }) {
  return (
    <span className="ck-ui-row__date" aria-hidden="true">
      <span>{weekday}</span>
      <strong>{day}</strong>
    </span>
  );
}

/** One field: its label (from the dictionary) and its value, empty values written out by the module. */
export type Detail = { label: string; value: ReactNode };

/** A record's fields as small labelled tiles: the label in capitals above, the value below. A field that does not
 * apply can be left out with `condition && { label, value }`. */
export function DetailList({
  label,
  items,
  stacked = false,
}: {
  label?: string;
  stacked?: boolean;
  items: readonly (Detail | false | null | undefined | "")[];
}) {
  return (
    <dl className="ck-ui-details" aria-label={label} data-stacked={stacked || undefined}>
      {items
        .filter((item) => !!item)
        .map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
    </dl>
  );
}

/** A row of figure tiles that wraps on narrow screens. */
export function StatTiles({ children }: { children: ReactNode }) {
  return <div className="ck-ui-tiles">{children}</div>;
}

/**
 * One key figure: what it is, the amount in large type, then a line of context. `warning` draws the eye to a figure
 * that needs action. Without `figure`, the tile holds a short list instead (children).
 */
export function StatTile({
  id,
  label,
  figure,
  warning,
  children,
}: {
  id?: string;
  label: string;
  figure?: ReactNode;
  warning?: boolean;
  children?: ReactNode;
}) {
  return (
    <section
      className="ck-ui-tile"
      data-warning={warning ? "" : undefined}
      aria-labelledby={id}
      aria-label={id ? undefined : label}
    >
      <h2 id={id}>{label}</h2>
      {figure !== undefined && (
        <span className="ck-ui-tile__figure">{figure}</span>
      )}
      {children}
    </section>
  );
}

/**
 * A row of buttons. By default it closes a dialog or a form: right-aligned, the main action last. `divided` gives a
 * record's actions: left-aligned under a rule, and on a phone a bar that stays above the tab bar while the record is
 * open (`data-detail`, D27). `sticky` gives a long form the same bar on a phone, its buttons sharing the width. In
 * that bar, `Button` and the foundation's `ck-btn` (alone or in a `form`) stretch alike and are 48 px high.
 */
export function ActionBar({
  divided,
  sticky,
  bleed,
  className,
  children,
}: {
  divided?: boolean;
  sticky?: boolean;
  /**
   * The page's inline padding, as a CSS length (`"var(--app-gutter)"`, `"1rem"`). On a phone the bar then runs to
   * the screen's edges, so content scrolling under it does not show on its sides.
   */
  bleed?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={className ? `ck-ui-actions ${className}` : "ck-ui-actions"}
      data-divided={divided ? "" : undefined}
      data-sticky={sticky ? "" : undefined}
      data-bleed={bleed ? "" : undefined}
      style={
        bleed
          ? ({ "--ck-ui-actions-bleed": bleed } as React.CSSProperties)
          : undefined
      }
    >
      {children}
    </div>
  );
}

/** A link to a month: where it goes, and its name for the arrow (“November 2026”). */
export type MonthLink = { href: string; label: string };

/**
 * Previous month, the month shown, next month, and a way back to this month when elsewhere. The arrows are named by
 * the month they lead to.
 */
export function MonthNav({
  label,
  title,
  titleId,
  previous,
  next,
  current,
}: {
  label: string;
  title: string;
  titleId?: string;
  previous: MonthLink;
  next: MonthLink;
  current?: MonthLink;
}) {
  return (
    <nav className="ck-ui-month" aria-label={label}>
      <HostLink
        className="ck-ui-button ck-ui-icon-button"
        href={previous.href}
        aria-label={previous.label}
      >
        <Icon name="chevron-left" size={18} />
      </HostLink>
      <h2 id={titleId}>{title}</h2>
      <HostLink
        className="ck-ui-button ck-ui-icon-button"
        href={next.href}
        aria-label={next.label}
      >
        <Icon name="chevron" size={18} />
      </HostLink>
      {current && (
        <HostLink className="ck-ui-button" href={current.href}>
          {current.label}
        </HostLink>
      )}
    </nav>
  );
}

/**
 * A set of Choice cards under one question, read as a group (`legend`). `look`: `list` (default) one card per line;
 * `row` cards side by side, two on a phone (lodgings, payment methods); `segmented` a compact bar of short names, the
 * chosen one raised (a status, a channel), with no help line.
 */
export function ChoiceGroup({
  legend,
  className,
  look = "list",
  children,
}: {
  legend: ReactNode;
  className?: string;
  look?: "list" | "row" | "segmented";
  children: ReactNode;
}) {
  return (
    <fieldset
      className={className ? `ck-ui-choices ${className}` : "ck-ui-choices"}
      data-look={look === "list" ? undefined : look}
    >
      <legend className="ck-ui-label">{legend}</legend>
      <div className="ck-ui-choices__options">{children}</div>
    </fieldset>
  );
}

/**
 * One option as a card: a radio button or a box to tick, its name, then an optional line saying what it means. The
 * whole card is the label, so it is easy to touch, and it is outlined once chosen.
 */
export function Choice({
  title,
  help,
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, "title" | "type"> & {
  type: "radio" | "checkbox";
  title: ReactNode;
  help?: ReactNode;
}) {
  return (
    <label className="ck-ui-choice">
      <input {...input} />
      <span className="ck-ui-choice__title">{title}</span>
      {help && <span className="ck-ui-choice__help">{help}</span>}
    </label>
  );
}

/** An action in a page head: a link with an icon, `primary` for the main one, `current` when it is the page shown. */
export type HeadAction = {
  href: string;
  label: string;
  icon: "plus" | "settings" | "send";
  primary?: boolean;
  current?: boolean;
  /** The primary action's word on a phone, such as “Expense” for “New expense”; the full label otherwise. */
  short?: string;
};

/**
 * A head action's look: labelled on a wide screen. On a phone the primary action keeps a word (its `short`, or its
 * label), the others become 48 px icon buttons with the same name (review finding c046).
 */
export const headActionClass = (primary = false) =>
  classes(
    "ck-ui-button ck-ui-head__action",
    primary ? "ck-ui-head__action--primary" : undefined,
  );

/**
 * The inside of a head action, for a button that cannot be a HeadAction link (such as “Invite”). The full label stays
 * the accessible name on a phone; the short word shown there is part of it (WCAG 2.5.3).
 */
export function HeadActionContent({
  icon,
  label,
  short,
  primary = false,
}: {
  icon: HeadAction["icon"];
  label: string;
  short?: string;
  primary?: boolean;
}) {
  return (
    <>
      <Icon name={icon} size={20} />
      <span
        className={`ck-ui-head__label${primary && !short ? " ck-ui-head__label--kept" : ""}`}
      >
        {label}
      </span>
      {primary && short && (
        <span className="ck-ui-head__short" aria-hidden="true">
          {short}
        </span>
      )}
    </>
  );
}

/**
 * A module page's head: eyebrow, title and lead, with its actions on the right. On a phone the lead gives way to the
 * content; the primary action keeps a word, the others become icon buttons (D27, c046). `mark` goes before the eyebrow and
 * the title, such as Rose's R on her page.
 */
export function PageHead({
  eyebrow,
  title,
  lead,
  actions,
  mark,
  editorial = false,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  actions?: HeadAction[];
  mark?: ReactNode;
  editorial?: boolean;
}) {
  const text = (
    <div className="ck-ui-head__text">
      {eyebrow && <p className="ck-ui-eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {lead && !mark && <p className="ck-ui-head__lead">{lead}</p>}
    </div>
  );
  return (
    <div className="ck-ui-head" data-editorial={editorial || undefined}>
      {mark ? (
        <div className="ck-ui-head__text">
          <div className="ck-ui-head__marked">
            {mark}
            {text}
          </div>
          {lead && <p className="ck-ui-head__lead">{lead}</p>}
        </div>
      ) : (
        text
      )}
      {actions?.length ? (
        <div className="ck-ui-head__actions">
          {actions.map((action) => (
            <HostLink
              key={action.href}
              className={headActionClass(action.primary)}
              href={action.href}
              aria-current={action.current ? "page" : undefined}
            >
              <HeadActionContent
                icon={action.icon}
                label={action.label}
                short={action.short}
                primary={action.primary}
              />
            </HostLink>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** The views inside a module, such as “Requests | Contacts”: one segmented control, under the head. */
export function ModuleViews({
  label,
  views,
}: {
  label: string;
  views: { href: string; label: string; current: boolean }[];
}) {
  return <Tabs label={label} views={views} className="ck-ui-module-views" />;
}

/** A small capitalized heading at the top of a menu, such as “Create”. */
export function MenuTitle({ children }: { children: ReactNode }) {
  return <p className="ck-ui-menu__title">{children}</p>;
}

/** A quiet line in a menu, such as the signed-in person's name. */
export function MenuNote({ children }: { children: ReactNode }) {
  return <p className="ck-ui-menu__note">{children}</p>;
}

/** The colour of a menu entry's mark: the area of the product it leads to. `muted` is the default. */
export type MarkTone = "petrol" | "accent" | "success" | "muted";

/** An entry that leads to a page, with an optional mark (an icon in a tinted square) before its label. */
export function MenuLink({
  href,
  mark,
  tone,
  current,
  onClick,
  children,
}: {
  href: string;
  mark?: ReactNode;
  tone?: MarkTone;
  /** Marks the entry of the page being read. */
  current?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <HostLink
      className="ck-ui-menu__item"
      href={href}
      aria-current={current ? "location" : undefined}
      onClick={onClick}
    >
      {mark && (
        <span className="ck-ui-menu__mark" data-tone={tone}>
          {mark}
        </span>
      )}
      {children}
    </HostLink>
  );
}

/** An entry that acts on the spot, such as signing out (put it in its form). */
export function MenuButton({ children }: { children: ReactNode }) {
  return (
    <button type="submit" className="ck-ui-menu__item">
      {children}
    </button>
  );
}

export type FilterLink = {
  href: string;
  label: string;
  count?: number;
  current?: boolean;
};

export function FilterBar({
  label,
  filters,
  className,
}: {
  label: string;
  filters: readonly FilterLink[];
  className?: string;
}) {
  return (
    <nav className={classes("ck-ui-filters", className)} aria-label={label}>
      <ul className="ck-ui-filters__list">
        {filters.map(({ href, label, count, current }) => (
          <li key={href}>
            <HostLink
              className="ck-ui-filters__link"
              href={href}
              aria-current={current ? "page" : undefined}
            >
              {label}
              {count !== undefined && (
                <span className="ck-ui-filters__count">{count}</span>
              )}
            </HostLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export type FilterChip = { value: string; label: string; count?: number };

/**
 * Narrow a list in place: one toggle button per value, the chosen one pressed. Unlike FilterBar, the choice is
 * state of the screen, not an address. Put the value that shows everything first.
 */
export function FilterChips({
  label,
  chips,
  value,
  onChange,
  className,
}: {
  label: string;
  chips: readonly FilterChip[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={classes("ck-ui-filters", className)}>
      <ul className="ck-ui-filters__list">
        {chips.map((chip) => (
          <li key={chip.value}>
            <button
              type="button"
              className="ck-ui-filters__link"
              aria-pressed={chip.value === value}
              onClick={() => onChange(chip.value)}
            >
              {chip.label}
              {chip.count !== undefined && (
                <>
                  {" "}
                  <span className="ck-ui-filters__count">{chip.count}</span>
                </>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FormGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={classes("ck-ui-form-grid", className)}>{children}</div>
  );
}

/**
 * The header of a `DocumentLayout`: brand, status and tools. Use it alone to give a page that is not built with
 * `DocumentLayout` the same header as the rest of the site.
 */
export function DocumentHeader({
  brand,
  status,
  menu,
  tools,
}: {
  brand: DocumentBrand;
  /** Shown once beside the brand, such as the version and its release status. */
  status?: ReactNode;
  /** Phone navigation control placed beside the brand below tablet width. */
  menu?: ReactNode;
  tools?: ReactNode;
}) {
  const identity = (
    <>
      {brand.mark && (
        <img
          src={brand.mark}
          alt=""
          width={28}
          height={24}
          className={brand.markDark ? "ck-ui-document__mark--light" : undefined}
        />
      )}
      {brand.markDark && (
        <img
          src={brand.markDark}
          alt=""
          width={28}
          height={24}
          className="ck-ui-document__mark--dark"
        />
      )}
      {brand.name}
    </>
  );
  return (
    <header className="ck-ui-document__header">
      <div className="ck-ui-document__bar">
        {menu}
        <div className="ck-ui-document__brand">
          {brand.href ? (
            <HostLink className="ck-ui-document__home" href={brand.href}>
              {identity}
            </HostLink>
          ) : (
            identity
          )}
          {status && <span className="ck-ui-document__status">{status}</span>}
        </div>
        {tools}
      </div>
    </header>
  );
}

export function Text({
  as: Tag = "p",
  tone,
  className,
  ...props
}: ComponentProps<"p"> & { as?: "p" | "span" | "code"; tone?: "muted" }) {
  return (
    <Tag
      className={classes("ck-ui-text", className)}
      data-tone={tone}
      {...props}
    />
  );
}

/**
 * A text link. `tone="danger"` draws a destructive action that a button would make too heavy (“Remove this
 * property”), placed after the main content and followed by a confirmation. A `<button>` takes the same look with
 * `className="ck-ui-link"` and `data-tone="danger"`.
 */
export function Link({
  className,
  tone,
  ...props
}: ComponentProps<"a"> & { tone?: "danger" }) {
  return props.href === undefined ? (
    <a className={classes("ck-ui-link", className)} data-tone={tone} {...props} />
  ) : (
    <HostLink
      className={classes("ck-ui-link", className)}
      data-tone={tone}
      {...props}
      href={props.href}
    />
  );
}

export function Stack({
  children,
  compact = false,
}: {
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className="ck-ui-stack" data-compact={compact || undefined}>
      {children}
    </div>
  );
}

export function Inline({ children }: { children: ReactNode }) {
  return <div className="ck-ui-inline">{children}</div>;
}

export function Grid({ children }: { children: ReactNode }) {
  return <div className="ck-ui-grid">{children}</div>;
}

export function Card({ children }: { children: ReactNode }) {
  return <div className="ck-ui-card">{children}</div>;
}

export function Form({ className, ...props }: ComponentProps<"form">) {
  return <form className={classes("ck-ui-form", className)} {...props} />;
}

export function ContentList({
  items,
  ordered = false,
}: {
  items: readonly ReactNode[];
  ordered?: boolean;
}) {
  const List = ordered ? "ol" : "ul";
  return (
    <List className="ck-ui-content-list">
      {React.Children.map(items, (item) => (
        <li>{item}</li>
      ))}
    </List>
  );
}

export function CodeBlock({
  children,
  label,
}: {
  children: string;
  label?: string;
}) {
  return (
    <pre className="ck-ui-code-block" aria-label={label}>
      <code>{children}</code>
    </pre>
  );
}

export function Disclosure({
  summary,
  children,
}: {
  summary: ReactNode;
  children: ReactNode;
}) {
  return (
    <details className="ck-ui-disclosure">
      <summary>{summary}</summary>
      <Stack>{children}</Stack>
    </details>
  );
}


/**
 * Show records as a table: one row per record, one column per field.
 * The caption names the table for screen readers; the table scrolls sideways inside its own box on a narrow screen.
 * `empty` replaces the body when there are no rows.
 */
export function DataTable({
  caption,
  columns,
  rows,
  empty,
}: {
  caption: string;
  columns: { key: string; label: string }[];
  rows: { id: string; cells: Record<string, ReactNode> }[];
  empty: ReactNode;
}) {
  return (
    <div
      className="ck-ui-data-table"
      role="region"
      aria-label={caption}
      tabIndex={0}
    >
      <table>
        <caption className="ck-ui-sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row) => (
              <tr key={row.id}>
                {columns.map((column) => (
                  <td key={column.key}>{row.cells[column.key]}</td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columns.length || 1}>{empty}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
