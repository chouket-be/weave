import React, {
  Fragment,
  useId,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

type Tone = "neutral" | "success" | "warning" | "danger";

function classes(base: string, extra?: string) {
  return extra ? base + " " + extra : base;
}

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

type DialogProps = {
  open: boolean;
  heading: string;
  description?: string;
  onDismiss: () => void;
  children?: ReactNode;
  actions?: ReactNode;
};

export function Dialog({
  open,
  heading,
  description,
  onDismiss,
  children,
  actions,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const descriptionId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="ck-ui-dialog"
      aria-labelledby={headingId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
    >
      <div className="ck-ui-dialog__content">
        <div className="ck-ui-dialog__head">
          <h2 id={headingId}>{heading}</h2>
          {description && <p id={descriptionId}>{description}</p>}
        </div>
        {children}
        {actions && <div className="ck-ui-dialog__actions">{actions}</div>}
      </div>
    </dialog>
  );
}

type ConfirmAction<Tone> = {
  label: string;
  onSelect: () => void;
  tone?: Tone;
};

export function Confirm({
  cancelLabel,
  action,
  alternative,
  pending = false,
  onDismiss,
  ...props
}: Omit<DialogProps, "actions"> & {
  cancelLabel: string;
  action: ConfirmAction<"primary" | "danger">;
  alternative?: ConfirmAction<"secondary" | "danger">;
  pending?: boolean;
}) {
  const dismiss = () => {
    if (!pending) onDismiss();
  };
  return (
    <Dialog
      {...props}
      onDismiss={dismiss}
      actions={
        <>
          <Button tone="ghost" aria-disabled={pending} onClick={dismiss}>
            {cancelLabel}
          </Button>
          {alternative && (
            <Button
              tone={alternative.tone}
              aria-disabled={pending}
              onClick={pending ? undefined : alternative.onSelect}
            >
              {alternative.label}
            </Button>
          )}
          <Button
            tone={action.tone ?? "primary"}
            aria-disabled={pending}
            onClick={pending ? undefined : action.onSelect}
          >
            {action.label}
          </Button>
        </>
      }
    />
  );
}

export function Field({
  label,
  children,
  className,
  inline = false,
}: {
  label: ReactNode;
  children: ReactNode;
  className?: string;
  inline?: boolean;
}) {
  return (
    <label
      className={classes("ck-ui-field", className)}
      data-inline={inline || undefined}
    >
      <span>{label}</span>
      {children}
    </label>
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
  heading: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="ck-ui-empty">
      <h2>{heading}</h2>
      {children}
      {actions && <div>{actions}</div>}
    </div>
  );
}

const iconPaths = {
  grid: <><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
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
  views: readonly { href: string; label: string; current?: boolean }[];
  className?: string;
}) {
  return (
    <nav aria-label={label} className={classes("ck-ui-tabs", className)}>
      <ul>
        {views.map((view) => (
          <li key={view.href}>
            <a href={view.href} aria-current={view.current ? "page" : undefined}>
              {view.label}
            </a>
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
 */
export type RowState = "pending" | "cancelled" | "warning" | "outside";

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
  /** Keep subtitle and meta on one line each, cut with an ellipsis (an inbox). */
  clip?: boolean;
  /** Extra content under the meta, such as a status pill on a phone card. */
  children?: ReactNode;
};

function RowContent({ lead, title, subtitle, meta, side, children }: RowProps) {
  return (
    <>
      {lead}
      <span className="ck-ui-row__text">
        <span className="ck-ui-row__title">{title}</span>
        {subtitle && <span className="ck-ui-row__subtitle">{subtitle}</span>}
        {meta && <span className="ck-ui-row__meta">{meta}</span>}
        {children}
      </span>
      {side && <span className="ck-ui-row__side">{side}</span>}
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
    <a
      className="ck-ui-row"
      href={href}
      aria-current={current ? "true" : undefined}
      {...rowData(row)}
    >
      <RowContent {...row} />
    </a>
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
 * A long list kept to the screen's height on a computer, scrolling on its own beside a record (such as a list of bookings): the page
 * does not grow with it. The item marked `aria-current` is brought into view inside the box, never by moving the page.
 * On a phone it is an ordinary list. `current` names that item, so the box follows it when it changes.
 */
export function ScrollBox({
  current,
  children,
}: {
  current?: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = box.current;
    if (!current) return;
    const item = element?.querySelector<HTMLElement>(
      '[aria-current]:not([aria-current="false"])',
    );
    if (!element || !item || element.scrollHeight <= element.clientHeight)
      return;
    const boxBounds = element.getBoundingClientRect();
    const itemBounds = item.getBoundingClientRect();
    const top = itemBounds.top - boxBounds.top - element.clientTop;
    if (top < 0 || top + itemBounds.height > element.clientHeight) {
      element.scrollTop += top - element.clientHeight / 3;
    }
  }, [current]);
  return (
    <div ref={box} className="ck-ui-scroll-box">
      {children}
    </div>
  );
}

/**
 * A row of buttons. By default it closes a dialog or a form: right-aligned, the main action last. `divided` gives a
 * record's actions: left-aligned under a rule, and on a phone a bar that stays above the tab bar while the record is
 * open (`data-detail`, D27). `sticky` gives a long form the same bar on a phone, its buttons sharing the width.
 */
export function ActionBar({
  divided,
  sticky,
  className,
  children,
}: {
  divided?: boolean;
  sticky?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={className ? `ck-ui-actions ${className}` : "ck-ui-actions"}
      data-divided={divided ? "" : undefined}
      data-sticky={sticky ? "" : undefined}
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
      <a
        className="ck-ui-button ck-ui-icon-button"
        href={previous.href}
        aria-label={previous.label}
      >
        <Icon name="chevron-left" size={18} />
      </a>
      <h2 id={titleId}>{title}</h2>
      <a
        className="ck-ui-button ck-ui-icon-button"
        href={next.href}
        aria-label={next.label}
      >
        <Icon name="chevron" size={18} />
      </a>
      {current && (
        <a className="ck-ui-button" href={current.href}>
          {current.label}
        </a>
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
            <a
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
            </a>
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

/**
 * A panel that opens from its button and stays attached to it: the button opens and closes it, and so do Escape, a
 * click outside and a new page.
 */
export function useDisclosure(navigationKey?: string) {
  const [open, setOpen] = useState(false);
  // A new page closes it, however the person got there.
  const [seen, setSeen] = useState(navigationKey);
  if (seen !== navigationKey) {
    setSeen(navigationKey);
    setOpen(false);
  }
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const node = root.current;
    const outside = (event: PointerEvent) => {
      if (!node?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    node?.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      node?.removeEventListener("keydown", escape);
    };
  }, [open]);
  return { open, setOpen, root, toggle };
}

type MenuProps = {
  /** The panel's id, for the button's `aria-controls`. */
  id: string;
  /** What the button shows: an icon, a label, initials. Its accessible name goes inside, visually hidden if need be. */
  button: ReactNode;
  /** The button's class: the application's own look for it. */
  className?: string;
  /** Changes to this key close the disclosure after application navigation. */
  navigationKey?: string;
  /** The side of the button the panel lines up with on a wide screen. */
  align?: "start" | "end";
  /** A wider panel, for a grid of tiles. */
  wide?: boolean;
  /** For a button in the phone's tab bar: there the panel rises from the bottom, above the bar, the width of the screen. */
  rise?: boolean;
  /** For a button in a bar at the bottom of the page: the panel opens above the button. */
  above?: boolean;
  /** The panel's content; `close` closes it, for a link or a button that leads elsewhere. */
  children: (close: () => void) => ReactNode;
};

/**
 * A menu (D47): a button and the panel it opens, next to its button so the eye and the thumb stay where they are: it
 * unfolds under the button, or, for a button in the phone's tab bar (`rise`), rises above the bar. Escape, a click
 * outside and a new page close it.
 */
export function Menu({
  id,
  button,
  className,
  navigationKey,
  align = "end",
  wide = false,
  rise = false,
  above = false,
  children,
}: MenuProps) {
  const { open, setOpen, root, toggle } = useDisclosure(navigationKey);
  return (
    <div className="ck-ui-menu-root" ref={root}>
      <button
        ref={toggle}
        type="button"
        className={className ?? "ck-ui-button"}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {button}
      </button>
      <div
        id={id}
        className="ck-ui-menu"
        data-align={align}
        data-wide={wide ? "" : undefined}
        data-rise={rise ? "" : undefined}
        data-above={above ? "" : undefined}
        hidden={!open}
      >
        {open && children(() => setOpen(false))}
      </div>
    </div>
  );
}

/** A small capitalized heading at the top of a menu, such as “Create”. */
export function MenuTitle({ children }: { children: ReactNode }) {
  return <p className="ck-ui-menu__title">{children}</p>;
}

/** A quiet line in a menu, such as the signed-in person's name. */
export function MenuNote({ children }: { children: ReactNode }) {
  return <p className="ck-ui-menu__note">{children}</p>;
}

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
  tone?: string;
  /** Marks the entry of the page being read. */
  current?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <a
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
    </a>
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

export function SplitView({
  list,
  listLabel,
  detail,
  detailLabel,
  detailId,
  detailOpen,
  backLabel,
  onBack,
  className,
}: {
  list: ReactNode;
  listLabel: string;
  detail: ReactNode;
  detailLabel: string;
  detailId?: string;
  detailOpen: boolean;
  backLabel: string;
  onBack: () => void;
  className?: string;
}) {
  const listPane = useRef<HTMLElement>(null);
  const detailPane = useRef<HTMLElement>(null);
  const lastListFocus = useRef<HTMLElement>(null);
  const wasOpen = useRef(detailOpen);

  useLayoutEffect(() => {
    const changed = wasOpen.current !== detailOpen;
    wasOpen.current = detailOpen;
    if (!changed || window.matchMedia("(min-width: 900px)").matches) return;

    if (detailOpen) {
      detailPane.current?.focus();
    } else {
      const previous = lastListFocus.current;
      if (previous && listPane.current?.contains(previous)) previous.focus();
      if (!previous || document.activeElement !== previous)
        listPane.current?.focus();
    }
  }, [detailOpen]);

  return (
    <div
      className={classes("ck-ui-split", className)}
      data-detail-open={detailOpen}
    >
      <section
        className="ck-ui-split__list"
        aria-label={listLabel}
        ref={listPane}
        tabIndex={-1}
        onFocusCapture={(event) => {
          if (
            event.target !== event.currentTarget &&
            event.target instanceof HTMLElement
          ) {
            lastListFocus.current = event.target;
          }
        }}
      >
        {list}
      </section>
      <section
        className="ck-ui-split__detail"
        id={detailId}
        aria-label={detailLabel}
        ref={detailPane}
        tabIndex={-1}
      >
        <Button className="ck-ui-split__back" tone="ghost" onClick={onBack}>
          {backLabel}
        </Button>
        {detail}
      </section>
    </div>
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
            <a
              className="ck-ui-filters__link"
              href={href}
              aria-current={current ? "page" : undefined}
            >
              {label}
              {count !== undefined && (
                <span className="ck-ui-filters__count">{count}</span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export type Suggestion = {
  id: string;
  label: string;
  description?: string;
};

export function SuggestionField<T extends Suggestion>({
  label,
  value,
  suggestions,
  onValueChange,
  onSelect,
  emptyMessage,
  id,
  disabled,
  name,
  placeholder,
  required,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
}: {
  label: string;
  value: string;
  suggestions: readonly T[];
  onValueChange: (value: string) => void;
  onSelect: (suggestion: T) => void;
  emptyMessage?: string;
} & Pick<
  ComponentProps<"input">,
  | "id"
  | "disabled"
  | "name"
  | "placeholder"
  | "required"
  | "aria-describedby"
  | "aria-invalid"
>) {
  const generated = useId();
  const inputId = id ?? generated;
  const labelId = generated + "-label";
  const listId = generated + "-options";
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const expanded = open && !disabled && suggestions.length > 0;
  const activeIndex = expanded
    ? suggestions.findIndex((item) => item.id === activeId)
    : -1;
  const activeOptionId =
    activeIndex < 0 ? undefined : listId + "-" + activeIndex;

  useLayoutEffect(() => {
    if (activeOptionId) {
      document
        .getElementById(activeOptionId)
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [activeOptionId]);

  function close() {
    setOpen(false);
    setActiveId(null);
  }

  function select(suggestion: T) {
    close();
    onSelect(suggestion);
  }

  return (
    <div className="ck-ui-field ck-ui-suggestion">
      <Label id={labelId} htmlFor={inputId}>
        {label}
      </Label>
      <div className="ck-ui-suggestion__anchor">
        <Input
          id={inputId}
          type="text"
          role="combobox"
          value={value}
          name={name}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={activeOptionId}
          aria-describedby={describedBy}
          aria-invalid={invalid}
          onBlur={close}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setActiveId(null);
            setOpen(true);
            onValueChange(event.currentTarget.value);
          }}
          onKeyDown={(event) => {
            if (
              event.nativeEvent.isComposing ||
              event.altKey ||
              event.ctrlKey ||
              event.metaKey ||
              event.shiftKey
            )
              return;

            if (
              (event.key === "ArrowDown" || event.key === "ArrowUp") &&
              suggestions.length
            ) {
              event.preventDefault();
              const index =
                event.key === "ArrowDown"
                  ? Math.min(activeIndex + 1, suggestions.length - 1)
                  : Math.max(
                      (activeIndex < 0 ? suggestions.length : activeIndex) - 1,
                      0,
                    );
              setOpen(true);
              setActiveId(suggestions[index].id);
            } else if (event.key === "Enter" && activeIndex >= 0) {
              event.preventDefault();
              select(suggestions[activeIndex]);
            } else if (event.key === "Escape" && open) {
              event.preventDefault();
              event.stopPropagation();
              close();
            } else if (
              event.key === "ArrowLeft" ||
              event.key === "ArrowRight" ||
              event.key === "Home" ||
              event.key === "End"
            ) {
              setActiveId(null);
            }
          }}
        />
        {expanded && (
          <ul
            id={listId}
            role="listbox"
            aria-labelledby={labelId}
            className="ck-ui-suggestion__list"
          >
            {suggestions.map((item, index) => (
              <li
                key={item.id}
                id={listId + "-" + index}
                role="option"
                aria-selected={index === activeIndex}
                className="ck-ui-suggestion__option"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(item)}
              >
                <span>{item.label}</span>
                {item.description && (
                  <span className="ck-ui-suggestion__description">
                    {item.description}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {emptyMessage && (
        <div className="ck-ui-suggestion__empty" role="status">
          {open && !disabled && suggestions.length === 0 && emptyMessage}
        </div>
      )}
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

export function FileField({
  label,
  chooseLabel,
  id,
  className,
  form,
  onChange,
  ...props
}: {
  label: string;
  chooseLabel: string;
  className?: string;
} & Pick<
  ComponentProps<"input">,
  | "id"
  | "accept"
  | "multiple"
  | "name"
  | "form"
  | "required"
  | "disabled"
  | "aria-describedby"
  | "aria-invalid"
  | "onChange"
>) {
  const generated = useId();
  const inputId = id ?? generated;
  const labelId = generated + "-label";
  const chooseId = generated + "-choose";
  const input = useRef<HTMLInputElement>(null);
  const [names, setNames] = useState<string[]>([]);

  useEffect(() => {
    const field = input.current;
    const owner = field?.form;
    if (!field || !owner) return;

    let resetTimer: number | undefined;
    const syncAfterReset = () => {
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        setNames(Array.from(field.files ?? [], (file) => file.name));
      }, 0);
    };

    owner.addEventListener("reset", syncAfterReset);
    return () => {
      owner.removeEventListener("reset", syncAfterReset);
      window.clearTimeout(resetTimer);
    };
  }, [form]);

  return (
    <div className={classes("ck-ui-file", className)}>
      <span className="ck-ui-label" id={labelId}>
        {label}
      </span>
      <input
        {...props}
        id={inputId}
        ref={input}
        className="ck-ui-sr-only ck-ui-file__input"
        type="file"
        form={form}
        aria-labelledby={labelId + " " + chooseId}
        onChange={(event) => {
          setNames(
            Array.from(event.currentTarget.files ?? [], (file) => file.name),
          );
          onChange?.(event);
        }}
      />
      <label
        id={chooseId}
        htmlFor={inputId}
        className="ck-ui-button ck-ui-file__choose"
      >
        {chooseLabel}
      </label>
      <div role="status" className="ck-ui-file__names">
        {names.join(", ")}
      </div>
    </div>
  );
}

type DocumentLink = {
  label: string;
  href: string;
  current?: boolean;
  /** Consecutive links with the same group are listed under its title. */
  group?: string;
};

function groupLinks(links: readonly DocumentLink[]) {
  const groups: { group?: string; links: DocumentLink[] }[] = [];
  for (const link of links) {
    const last = groups.at(-1);
    if (last && last.group === link.group) last.links.push(link);
    else groups.push({ group: link.group, links: [link] });
  }
  return groups;
}

type DocumentBrand = {
  name: string;
  mark?: string;
  /** Replaces `mark` in the dark theme. */
  markDark?: string;
  /** Makes the brand a link, usually to the home page of the site. */
  href?: string;
};

/**
 * The header of a `DocumentLayout`: brand, status and tools. Use it alone to give a page that is not built with
 * `DocumentLayout` the same header as the rest of the site.
 */
export function DocumentHeader({
  brand,
  status,
  tools,
}: {
  brand: DocumentBrand;
  /** Shown once beside the brand, such as the version and its release status. */
  status?: ReactNode;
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
        <div className="ck-ui-document__brand">
          {brand.href ? (
            <a className="ck-ui-document__home" href={brand.href}>
              {identity}
            </a>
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

export function DocumentLayout({
  brand,
  status,
  tools,
  navigationLabel,
  links,
  skipLabel,
  mainId = "content",
  aside,
  children,
}: {
  brand: DocumentBrand;
  /** Shown once beside the brand, such as the version and its release status. */
  status?: ReactNode;
  tools?: ReactNode;
  navigationLabel: string;
  links: readonly DocumentLink[];
  skipLabel: string;
  mainId?: string;
  /**
   * A column beside the content from 1200 px, such as the page's table of contents. It is hidden on narrower
   * screens: repeat what matters in the content, for example in a `Disclosure` under the lead. Pass `null` on pages
   * of the same site that have nothing to show there, so every page keeps the same columns.
   */
  aside?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const groups = groupLinks(links);
  const linkList = (items: readonly DocumentLink[], labelledBy?: string) => (
    <ul aria-labelledby={labelledBy}>
      {items.map(({ href, label, current }) => (
        <li key={href}>
          <Link href={href} aria-current={current ? "location" : undefined}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <div
      className="ck-ui ck-ui-document"
      data-aside={aside === undefined ? undefined : ""}
    >
      <a className="ck-ui-document__skip" href={"#" + mainId}>
        {skipLabel}
      </a>
      <DocumentHeader brand={brand} status={status} tools={tools} />
      <div className="ck-ui-document__layout">
        <nav className="ck-ui-document__sidebar" aria-label={navigationLabel}>
          {groups.map(({ group, links: items }, index) =>
            group ? (
              <div className="ck-ui-document__group" key={group + index}>
                <p
                  className="ck-ui-document__group-title"
                  id={`${id}-group-${index}`}
                >
                  {group}
                </p>
                {linkList(items, `${id}-group-${index}`)}
              </div>
            ) : (
              <Fragment key={index}>{linkList(items)}</Fragment>
            ),
          )}
        </nav>
        <div className="ck-ui-document__menu">
          <Menu id={id} button={navigationLabel} align="start">
            {(close) => (
              <nav aria-label={navigationLabel}>
                {groups.map(({ group, links: items }, index) => (
                  <Fragment key={(group ?? "") + index}>
                    {group && <MenuTitle>{group}</MenuTitle>}
                    {items.map(({ href, label, current }) => (
                      <MenuLink
                        key={href}
                        href={href}
                        current={current}
                        onClick={close}
                      >
                        {label}
                      </MenuLink>
                    ))}
                  </Fragment>
                ))}
              </nav>
            )}
          </Menu>
        </div>
        <main className="ck-ui-document__main" id={mainId} tabIndex={-1}>
          {children}
        </main>
        {aside !== undefined && (
          <div className="ck-ui-document__aside">{aside}</div>
        )}
      </div>
    </div>
  );
}

export function Section({
  id,
  title,
  description,
  level = 2,
  children,
  ref,
}: {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  children?: ReactNode;
  ref?: ComponentProps<"section">["ref"];
}) {
  const label = useId();
  const Heading = `h${level}` as const;
  return (
    <section
      id={id}
      ref={ref}
      tabIndex={id ? -1 : undefined}
      aria-labelledby={id ? label : undefined}
      className="ck-ui-section"
    >
      <div className="ck-ui-section__intro">
        <Heading id={label} className="ck-ui-section__heading">
          {title}
        </Heading>
        {description && <Text tone="muted">{description}</Text>}
      </div>
      {children}
    </section>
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

export function Link({ className, ...props }: ComponentProps<"a">) {
  return <a className={classes("ck-ui-link", className)} {...props} />;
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

export type ThemeChoice = "system" | "light" | "dark";

/** The storage key shared by every page that offers a ThemeSelect, so a choice carries from page to page. */
export const themeStorageKey = "ck-theme";

function readTheme(storageKey: string): ThemeChoice {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

function applyTheme(theme: ThemeChoice) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

/**
 * Chooses the light or dark theme, or follows the system, and remembers the choice under `storageKey`. Place it
 * in the header. To avoid a flash of the wrong theme, set `data-theme` on `<html>` from the same key before the
 * page renders.
 */
export function ThemeSelect({
  label = "Theme",
  choices = { system: "System", light: "Light", dark: "Dark" },
  storageKey = themeStorageKey,
}: {
  label?: string;
  choices?: Record<ThemeChoice, string>;
  storageKey?: string;
}) {
  const [theme, setTheme] = useState<ThemeChoice>("system");
  useEffect(() => {
    const saved = readTheme(storageKey);
    setTheme(saved);
    applyTheme(saved);
  }, [storageKey]);
  return (
    <Field label={label} inline className="ck-ui-theme-select">
      <Select
        value={theme}
        options={(["system", "light", "dark"] as const).map((value) => ({
          value,
          label: choices[value],
        }))}
        onChange={(event) => {
          const next = event.target.value as ThemeChoice;
          setTheme(next);
          applyTheme(next);
          try {
            if (next === "system") localStorage.removeItem(storageKey);
            else localStorage.setItem(storageKey, next);
          } catch {
            /* storage may be unavailable */
          }
        }}
      />
    </Field>
  );
}
