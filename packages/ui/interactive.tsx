"use client";

import React, {
  Fragment,
  useId,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { classes, groupLinks, type DocumentBrand, type DocumentLink, type Tone } from "./internal.ts";
import { HostLink } from "./link-context.tsx";
import {
  Button,
  DocumentHeader,
  Field,
  Icon,
  Input,
  Label,
  Link,
  MenuLink,
  MenuTitle,
  Select,
  Text,
} from "./static.tsx";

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

/** A choice of `Confirm`: a button that runs `onSelect`, or with `href` a link that leads elsewhere first. */
type ConfirmAction<Tone> = {
  label: string;
  tone?: Tone;
} & (
  | { onSelect: () => void; href?: undefined }
  | { href: string; onSelect?: () => void }
);

function ConfirmChoice<T extends string>({
  choice,
  tone,
  pending,
}: {
  choice: ConfirmAction<T>;
  tone?: T;
  pending: boolean;
}) {
  if (choice.href === undefined)
    return (
      <Button
        tone={tone as ComponentProps<typeof Button>["tone"]}
        aria-disabled={pending}
        onClick={pending ? undefined : choice.onSelect}
      >
        {choice.label}
      </Button>
    );
  return (
    <HostLink
      className="ck-ui-button"
      data-tone={tone}
      href={choice.href}
      aria-disabled={pending || undefined}
      onClick={(event) => {
        if (pending) event.preventDefault();
        else choice.onSelect?.();
      }}
    >
      {choice.label}
    </HostLink>
  );
}

export function Confirm({
  cancelLabel,
  cancelTone = "ghost",
  action,
  alternative,
  pending = false,
  onDismiss,
  ...props
}: Omit<DialogProps, "actions"> & {
  cancelLabel: string;
  /** `outline` gives the cancel button a border, when the other actions are links or quiet. */
  cancelTone?: "ghost" | "outline";
  /** The main action: a button, or with `href` a link (“Open the related record first”). */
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
          <Button tone={cancelTone} aria-disabled={pending} onClick={dismiss}>
            {cancelLabel}
          </Button>
          {alternative && (
            <ConfirmChoice
              choice={alternative}
              tone={alternative.tone}
              pending={pending}
            />
          )}
          <ConfirmChoice
            choice={action}
            tone={action.tone ?? "primary"}
            pending={pending}
          />
        </>
      }
    />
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
  /** Accessible name of the button when its visible content is an icon. */
  buttonLabel?: string;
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
  buttonLabel,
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
        aria-label={buttonLabel}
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

/**
 * A list and the record chosen in it: side by side on a computer, one at a time on a phone, with a control back to the
 * list. `onBack` makes that control a button that closes the record on the spot. `backHref` makes it a link to the
 * list's address instead, for a record opened through the URL: it works without JavaScript, opens in a new tab and
 * keeps the browser's history. With `backHref` and no function, a server component can render SplitView, its
 * `detailOpen` read from the URL. Focus moves to the record or back to the list whenever `detailOpen` changes on the
 * client.
 */
export function SplitView({
  list,
  listLabel,
  detail,
  detailLabel,
  detailId,
  detailOpen,
  backLabel,
  onBack,
  backHref,
  className,
}: {
  list: ReactNode;
  listLabel: string;
  detail: ReactNode;
  detailLabel: string;
  detailId?: string;
  detailOpen: boolean;
  backLabel: string;
  className?: string;
} & (
  | { onBack: () => void; backHref?: undefined }
  | { backHref: string; onBack?: undefined }
)) {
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
        {backHref === undefined ? (
          <Button className="ck-ui-split__back" tone="ghost" onClick={onBack}>
            {backLabel}
          </Button>
        ) : (
          <HostLink
            className="ck-ui-button ck-ui-split__back"
            data-tone="ghost"
            href={backHref}
          >
            {backLabel}
          </HostLink>
        )}
        {detail}
      </section>
    </div>
  );
}

export type Suggestion = {
  id: string;
  label: string;
  description?: string;
  /** What leads the option, such as a person's Avatar or an Icon. Decorative: the label names the option. */
  lead?: ReactNode;
};

function SuggestionText({ label, description }: Suggestion) {
  return (
    <>
      <span>{label}</span>
      {description && (
        <span className="ck-ui-suggestion__description">{description}</span>
      )}
    </>
  );
}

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
                data-lead={item.lead ? "" : undefined}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(item)}
              >
                {item.lead ? (
                  <>
                    {item.lead}
                    <span className="ck-ui-suggestion__text">
                      <SuggestionText {...item} />
                    </span>
                  </>
                ) : (
                  <SuggestionText {...item} />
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
  const menu = (
    <div className="ck-ui-document__menu">
      <Menu
        id={id}
        button={<Icon name="menu" />}
        buttonLabel={navigationLabel}
        className="ck-ui-button ck-ui-icon-button"
        align="start"
      >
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
  );
  return (
    <div
      className="ck-ui ck-ui-document"
      data-aside={aside === undefined ? undefined : ""}
    >
      <a className="ck-ui-document__skip" href={"#" + mainId}>
        {skipLabel}
      </a>
      <DocumentHeader brand={brand} status={status} menu={menu} tools={tools} />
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


/**
 * The one action of a `Notice`, such as "Undo" after a reversible action. It takes the focus when it appears, so a
 * keyboard or screen-reader user can reach it at once, and it stays disabled and busy while `onAction` runs. The
 * label is its children; put the `Notice` in a live region (`role="status"`) so the message is announced.
 */
export function NoticeAction({
  onAction,
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, "onClick" | "type"> & {
  onAction: () => void | Promise<void>;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pending, setPending] = useState(false);
  useEffect(() => ref.current?.focus(), []);
  return (
    <Button
      {...props}
      ref={ref}
      tone="ghost"
      className={classes("ck-ui-notice__action", className)}
      aria-busy={pending || undefined}
      aria-disabled={pending || undefined}
      onClick={async () => {
        if (pending) return;
        setPending(true);
        try {
          await onAction();
        } finally {
          setPending(false);
        }
      }}
    >
      {children}
    </Button>
  );
}
