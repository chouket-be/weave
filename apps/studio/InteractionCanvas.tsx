import React, { useRef, useState, type ReactNode } from "react";
import { Blueprint, BlueprintCardHandle, cardPosition } from "./Blueprint";
import {
  Button,
  Card,
  Field,
  Inline,
  Notice,
  Section,
  Stack,
  StatusPill,
  Text,
  Textarea,
} from "@chouket/weave-ui/components";
import {
  compatible,
  connectionIssue,
  feedbackLabels,
  missingOutputs,
  outputLabels,
  type BoardPoint,
  type Flow,
  type FlowCard,
  type Input,
  type Output,
} from "../../packages/runtime/interaction";
import type { Project } from "../../packages/runtime/project";

const returns = ["confirmation", "error"] as const;

export function InteractionCanvas({
  flow,
  actions,
  edit,
}: {
  flow: Flow;
  actions: Project["actions"];
  edit: (update: (flow: Flow) => void) => void;
}) {
  const [active, setActive] = useState<Output | null>(null);
  const [announcement, announce] = useState("");
  const editor = useRef<HTMLDivElement>(null);
  const action = actions.find((option) => option.id === flow.action)!;
  const labels = { action: action.label, ...feedbackLabels };
  const missing = missingOutputs(flow);

  function moveCard(card: FlowCard, position: BoardPoint) {
    edit((draft) => {
      draft.layout = { ...draft.layout, [card]: position };
    });
  }

  function focusOutput(port: Output) {
    editor.current
      ?.querySelector<HTMLButtonElement>('[data-output="' + port + '"]')
      ?.focus({ preventScroll: true });
  }

  function cancel() {
    if (!active) return;
    focusOutput(active);
    setActive(null);
    announce("Selection cancelled.");
  }

  function output(port: Output) {
    const target = flow.connections[port];
    return (
      <Button
        type="button"
        data-output={port}
        className="flow-port flow-output"
        aria-label={"Output " + outputLabels[port]}
        aria-pressed={active === port}
        aria-describedby={"route-" + port}
        data-connected={!!target}
        onClick={() => {
          if (active === port) return cancel();
          setActive(port);
          announce("Output “" + outputLabels[port] + "” selected.");
        }}
      >
        <Text as="span">
          {port === "submitted" ? "Submitted" : outputLabels[port]}
        </Text>
        <Text as="span" id={"route-" + port} className="flow-route">
          {target ? labels[target] : "Not connected"}
        </Text>
        <span className="flow-dot" data-port={port} aria-hidden="true" />
      </Button>
    );
  }

  function connect(output: Output, input: Input) {
    edit((draft) => Object.assign(draft.connections, { [output]: input }));
    announce("Connected to “" + labels[input] + "”.");
    focusOutput(output);
    setActive(null);
  }

  function input(port: Input) {
    return (
      <Button
        type="button"
        className="flow-port flow-input"
        data-input={port}
        aria-label={"Input " + labels[port]}
        disabled={!active || !compatible(active, port)}
        onClick={() => {
          if (!active || !compatible(active, port)) return;
          connect(active, port);
        }}
      >
        <span className="flow-dot" data-port={port} aria-hidden="true" />
        Input
      </Button>
    );
  }

  function card(id: FlowCard, kind: string, title: string, content: ReactNode) {
    const position = flow.layout?.[id];
    return (
      <div
        key={id}
        className={`flow-node flow-${id}`}
        data-flow-card={id}
        style={position && { transform: cardPosition(position) }}
      >
        <Card>
          <Stack compact>
            <div className="flow-card-title">
              <Text tone="muted">{kind}</Text>
              <BlueprintCardHandle
                card={id}
                title={title}
                position={position}
                onMove={moveCard}
              />
            </div>
            <Section title={title} level={3}>
              {content}
            </Section>
          </Stack>
        </Card>
      </div>
    );
  }

  return (
    <div
      className="interaction-editor"
      ref={editor}
      onKeyDown={(event) => {
        if (event.key === "Escape" && active) {
          event.preventDefault();
          cancel();
        }
      }}
    >
      <Section
        title="Interaction canvas"
        description="Select an output, then a compatible input."
      >
        <Inline>
          <StatusPill tone={missing.length ? "warning" : "success"}>
            {missing.length === 0 ? "Connections complete" : "Connections incomplete"}
          </StatusPill>
          <Button
            type="button"
            disabled={!active || !flow.connections[active]}
            onClick={() => {
              if (!active) return;
              edit((draft) => {
                delete draft.connections[active];
              });
              focusOutput(active);
              announce("Connection “" + outputLabels[active] + "” removed.");
            }}
          >
            Remove the selected connection
          </Button>
          <Text role="status">{announcement}</Text>
        </Inline>
        {missing.length > 0 && (
          <Notice tone="warning">
            <ul className="flow-issues" aria-label="Connections to fix">
              {missing.map((port) => (
                <li key={port}>{connectionIssue(port, action.label)}</li>
              ))}
            </ul>
          </Notice>
        )}
        <Blueprint
          flow={flow}
          onMove={moveCard}
          onGrabOutput={(output) => setActive(output)}
          onConnect={connect}
          onCancelOutput={() => {
            setActive(null);
            announce("Drag the output to a compatible input.");
          }}
        >
          {card(
            "event",
            "Trigger",
            "Form submitted",
            output("submitted"),
          )}
          {card(
            "action",
            "Project action",
            action.label,
            <Stack compact>
              {input("action")}
              {output("success")}
              {output("failure")}
            </Stack>,
          )}
          {returns.map((port) =>
            card(
              port,
              "Back to the form",
              labels[port],
              <Stack compact>
                {input(port)}
                <Field
                  label={
                    port === "confirmation"
                      ? "Confirmation message"
                      : "Error message"
                  }
                >
                  <Textarea
                    rows={2}
                    value={flow.feedback[port]}
                    onChange={(event) =>
                      edit((draft) => {
                        draft.feedback[port] = event.target.value;
                      })
                    }
                  />
                </Field>
              </Stack>,
            ),
          )}
        </Blueprint>
      </Section>
    </div>
  );
}
