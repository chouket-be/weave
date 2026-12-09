import React, { useState } from "react";
import {
  ActionBar,
  Avatar,
  Button,
  Field,
  FileField,
  Form,
  FormGrid,
  initialsOf,
  Input,
  SuggestionField,
} from "@chouket/weave-ui/components";

const labels = {
  en: {
    contact: "Related contact",
    noResults: "No contacts found.",
    date: "Follow-up date",
    dateHelp: "Leave it empty for no reminder.",
    attachments: "Attachments",
    choose: "Choose files",
    reset: "Reset form",
  },
};

const contacts = [
  { id: "lou", label: "Lou Martin", description: "lou@example.invalid" },
  { id: "noor", label: "Noor Simon", description: "noor@example.invalid" },
  { id: "sam", label: "Sam Nolan", description: "sam@example.invalid" },
].map((contact) => ({
  ...contact,
  lead: <Avatar initials={initialsOf(contact.label)} />,
}));

export function RequestForm({
  language = "en",
}: {
  language?: keyof typeof labels;
}) {
  const text = labels[language];
  const [query, setQuery] = useState("");
  const [contact, setContact] = useState("");
  const matches = contacts.filter((item) =>
    [item.label, item.description].some((value) =>
      value.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );

  return (
    <Form
      onSubmit={(event) => event.preventDefault()}
      onReset={() => {
        setContact("");
        setQuery("");
      }}
    >
      <FormGrid>
        <SuggestionField
          label={text.contact}
          value={query}
          suggestions={matches}
          emptyMessage={text.noResults}
          onValueChange={(value) => {
            setQuery(value);
            setContact("");
          }}
          onSelect={(item) => {
            setQuery(item.label);
            setContact(item.id);
          }}
        />
        <Input type="hidden" name="contact" value={contact} />
        <Field label={text.date} id="followup" help={text.dateHelp}>
          <Input name="followup" type="date" />
        </Field>
        <FileField
          label={text.attachments}
          chooseLabel={text.choose}
          name="attachments"
          multiple
        />
      </FormGrid>
      <ActionBar>
        <Button type="reset" tone="ghost">
          {text.reset}
        </Button>
      </ActionBar>
    </Form>
  );
}
