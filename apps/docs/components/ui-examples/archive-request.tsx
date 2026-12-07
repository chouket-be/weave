import React, { useState } from "react";
import { ActionBar, Button, Confirm, Notice } from "@chouket/weave-ui/components";

const labels = {
  en: {
    archive: "Archive record",
    confirm: "Archive this record?",
    description: "The request moves to the archive.",
    cancel: "Cancel",
    error: "Archiving failed. Try again.",
  },
};

export function ArchiveRequest({
  language = "en",
  archived,
  onArchive,
}: {
  language?: keyof typeof labels;
  archived: boolean;
  onArchive: () => Promise<void>;
}) {
  const text = labels[language];
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function archive() {
    setPending(true);
    setFailed(false);
    try {
      await onArchive();
      setOpen(false);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <ActionBar divided>
      <Button
        tone="outline"
        aria-disabled={archived}
        onClick={(event) => {
          if (archived) return;
          event.currentTarget.focus();
          setFailed(false);
          setOpen(true);
        }}
      >
        {text.archive}
      </Button>
      <Confirm
        open={open}
        heading={text.confirm}
        description={text.description}
        cancelLabel={text.cancel}
        onDismiss={() => setOpen(false)}
        pending={pending}
        action={{ label: text.archive, onSelect: archive }}
      >
        {failed && (
          <Notice role="alert" tone="danger">
            {text.error}
          </Notice>
        )}
      </Confirm>
    </ActionBar>
  );
}
