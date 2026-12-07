import React, { useEffect, useState, type ReactNode } from "react";
import {
  EmptyState,
  Field,
  Inline,
  Notice,
  Select,
  Status,
  Text,
} from "./components";
import markDark from "@chouket/weave-brand/weave/weave-mark-dark.svg?no-inline";
import markLight from "@chouket/weave-brand/weave/weave-mark.svg?no-inline";
import "./theme.css";
import "./studio.css";

export {
  Button,
  Checkbox,
  Confirm,
  Field,
  Input,
  Notice,
  Select,
  Status,
  Switch,
  Textarea,
  ViewSwitcher,
} from "./components";

type Theme = "system" | "light" | "dark";
const defaultThemeOptions: { value: Theme; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function StudioWorkspace({
  title = "Weave Studio",
  name,
  status,
  tone,
  message,
  actions,
  emptyAction,
  context,
  views,
  sections,
  content,
  inspector,
  children,
  themeLabel = "Theme",
  themeOptions = defaultThemeOptions,
  sectionsLabel = "Project sections",
  workspaceLabel = "Workspace",
  viewsLabel = "Studio views",
  inspectorLabel = "Inspector",
  projectFileLabel = "weave.json",
  emptyHeading = "Open a Weave project",
  emptyText = "Choose the folder that contains the file",
}: {
  title?: string;
  name?: string;
  status: string;
  tone: "success" | "warning";
  message?: {
    text: string;
    tone: "neutral" | "danger";
    role?: "alert" | "status";
  };
  actions: ReactNode;
  emptyAction: ReactNode;
  context?: ReactNode;
  views: ReactNode;
  sections: ReactNode;
  content: ReactNode;
  inspector: ReactNode;
  children?: ReactNode;
  /** Visible and accessible labels. Apps pass their own language; the defaults are English. */
  themeLabel?: string;
  themeOptions?: { value: Theme; label: string }[];
  sectionsLabel?: string;
  workspaceLabel?: string;
  viewsLabel?: string;
  inspectorLabel?: string;
  projectFileLabel?: string;
  emptyHeading?: string;
  emptyText?: string;
}) {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("weave-studio-theme");
    return saved === "light" || saved === "dark" ? saved : "system";
  });

  useEffect(() => {
    localStorage.setItem("weave-studio-theme", theme);
    if (theme === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    return () => {
      delete document.documentElement.dataset.theme;
    };
  }, [theme]);

  const feedback = message && (
    <Notice
      role={message.role ?? (message.tone === "danger" ? "alert" : "status")}
      tone={message.tone}
    >
      {message.text}
    </Notice>
  );
  return (
    <div className="ck-ui studio-ui">
      <header className="studio-toolbar">
        <div className="studio-identity">
          <picture className="studio-mark">
            {theme === "system" && (
              <source media="(prefers-color-scheme: dark)" srcSet={markDark} />
            )}
            <img
              src={theme === "dark" ? markDark : markLight}
              width={35}
              height={20}
              alt=""
            />
          </picture>
          <h1>{title}</h1>
          {name && (
            <Text
              as="span"
              tone="muted"
              className="studio-project-name"
              title={name}
            >
              {name}
            </Text>
          )}
        </div>
        <Inline>
          <div className="studio-save-status" role="status">
            {status && <Status tone={tone}>{status}</Status>}
          </div>
          {actions}
          <Field label={themeLabel} inline>
            <Select
              aria-label={themeLabel}
              value={theme}
              options={themeOptions}
              onChange={(event) => setTheme(event.target.value as Theme)}
            />
          </Field>
        </Inline>
      </header>
      {name ? (
        <main className="studio-main">
          {context && <div className="studio-context">{context}</div>}
          <div
            className={
              inspector
                ? "studio-workbench"
                : "studio-workbench studio-workbench--wide"
            }
          >
            <aside className="studio-sections" aria-label={sectionsLabel}>
              {sections}
            </aside>
            <div className="studio-editor" aria-label={workspaceLabel}>
              <nav className="studio-views" aria-label={viewsLabel}>
                {views}
              </nav>
              <div className="studio-stage">
                {feedback}
                {content}
              </div>
            </div>
            {inspector && (
              <aside className="studio-inspector" aria-label={inspectorLabel}>
                {inspector}
              </aside>
            )}
          </div>
        </main>
      ) : (
        <main className="studio-start">
          <EmptyState heading={emptyHeading} actions={emptyAction}>
            <Text>
              {emptyText} <Text as="code">{projectFileLabel}</Text>.
            </Text>
            {feedback}
          </EmptyState>
        </main>
      )}
      {children}
    </div>
  );
}
