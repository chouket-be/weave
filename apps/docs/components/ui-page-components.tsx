import React, { useState } from "react";
import {
  ActionBar,
  Button,
  Choice,
  ChoiceGroup,
  FieldError,
  FieldHelp,
  Icon,
  Input,
  Label,
  Menu,
  MenuButton,
  MenuLink,
  MenuNote,
  MenuTitle,
  ModuleViews,
  MonthNav,
  Notice,
  NoticeAction,
  PageHead,
} from "@chouket/weave-ui/components";

const monthFormat = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function monthLink(offset: number) {
  const date = new Date(Date.UTC(2026, 11 + offset, 15));
  const label = monthFormat.format(date);
  return {
    href: "?month=" + offset + "#page-examples",
    label: label.charAt(0).toUpperCase() + label.slice(1),
  };
}

export function PageSpecimens() {
  const [submitted, setSubmitted] = useState(false);
  const [discarded, setDiscarded] = useState(false);
  const [stay, setStay] = useState("");
  const params = new URLSearchParams(location.search);
  const archives = params.get("view") === "archives";
  const offset = Number.parseInt(params.get("month") ?? "", 10);
  const month = Math.abs(offset) <= 1200 ? offset : 0;
  const missing = !stay.trim();
  return (
    <section id="page-examples" aria-labelledby="page-examples-heading">
      <h2 id="page-examples-heading">Header and actions</h2>
      <PageHead
        eyebrow="Cottages"
        title="Stays"
        lead="Manage this month's arrivals and departures."
        actions={[
          { href: "#page-preferences", icon: "settings", label: "Settings" },
          {
            href: "#page-preferences-name",
            icon: "plus",
            label: "New stay",
            short: "Stay",
            primary: true,
          },
        ]}
      />
      <ModuleViews
        label="Stay views"
        views={[
          {
            href: "?view=upcoming#page-examples",
            label: "Upcoming",
            current: !archives,
          },
          {
            href: "?view=archives#page-examples",
            label: "Archives",
            current: archives,
          },
        ]}
      />
      {[
        ["Requests", "Messages", "Contacts"],
        ["Stays", "Mail", "People", "Settings"],
        ["All", "Open", "Sent", "Draft", "Tags"],
      ].map((labels) => (
        <ModuleViews
          key={labels.length}
          label={`Module views, ${labels.length}`}
          views={labels.map((label, index) => ({
            href: "#page-examples",
            label,
            current: index === 1,
          }))}
        />
      ))}
      <MonthNav
        label="Stay months"
        title={monthLink(month).label}
        previous={monthLink(month - 1)}
        next={monthLink(month + 1)}
        current={
          month ? { ...monthLink(0), label: "Current month" } : undefined
        }
      />
      <div className="specimen-page-menu">
        <Menu
          id="sample-page-menu"
          button={
            <>
              <Icon name="more" size={18} /> Module actions
            </>
          }
          navigationKey={archives ? "archives" : "upcoming"}
          rise
        >
          {(close) => (
            <>
              <MenuTitle>Stays</MenuTitle>
              <MenuNote>Actions on the current draft</MenuNote>
              <MenuLink
                href="#page-preferences"
                mark={<Icon name="settings" />}
                tone="petrol"
                onClick={close}
              >
                Settings
              </MenuLink>
              <MenuLink
                href="#record-metrics"
                mark={<Icon name="income" />}
                tone="success"
                onClick={close}
              >
                Revenue
              </MenuLink>
              <MenuLink
                href="#records-heading"
                mark={<Icon name="grid" />}
                tone="muted"
                onClick={close}
              >
                Team
              </MenuLink>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  setDiscarded(true);
                  close();
                }}
              >
                <MenuButton>Discard the draft</MenuButton>
              </form>
            </>
          )}
        </Menu>
      </div>
      <form
        id="page-preferences"
        onSubmit={(event) => {
          event.preventDefault();
          if (!missing) setSubmitted(true);
        }}
        onReset={() => {
          setStay("");
          setSubmitted(false);
        }}
      >
        <Label htmlFor="page-preferences-name">Stay name</Label>
        <Input
          id="page-preferences-name"
          aria-describedby={missing ? "stay-help stay-error" : "stay-help"}
          aria-invalid={missing}
          name="stay"
          value={stay}
          required
          onChange={(event) => setStay(event.currentTarget.value)}
        />
        <FieldHelp id="stay-help">Shown in the list of stays.</FieldHelp>
        {missing && (
          <FieldError id="stay-error">
            Enter a name for the stay.
          </FieldError>
        )}
        <ChoiceGroup legend="Stay status" look="segmented">
          <Choice
            type="radio"
            name="stay-state"
            value="draft"
            title="Draft"
            defaultChecked
          />
          <Choice
            type="radio"
            name="stay-state"
            value="confirmed"
            title="Confirmed"
          />
        </ChoiceGroup>
        <ChoiceGroup legend="Preferences" look="row">
          <Choice
            type="checkbox"
            name="reminder"
            title="Reminder"
            help="Notify the day before."
          />
          <Choice type="checkbox" name="options" title="Self check-in" />
        </ChoiceGroup>
        <ActionBar divided sticky bleed="var(--ck-space-5)">
          <button type="reset" className="ck-btn ck-btn--outline">
            Reset
          </button>
          <Button tone="primary" type="submit">
            Save
          </Button>
        </ActionBar>
      </form>
      {submitted && (
        <Notice role="status" tone="success">
          Preferences saved.
        </Notice>
      )}
      {discarded && (
        <Notice role="status">
          Draft discarded.
          <NoticeAction onAction={() => setDiscarded(false)}>Undo</NoticeAction>
        </Notice>
      )}
    </section>
  );
}
