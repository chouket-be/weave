export const destinations = {
  submitted: ["action"],
  success: ["confirmation", "error"],
  failure: ["confirmation", "error"],
} as const;

export type Output = keyof typeof destinations;
export type Input = (typeof destinations)[Output][number];
export type Connections = {
  [Port in Output]?: (typeof destinations)[Port][number];
};
export const flowCards = ["event", "action", "confirmation", "error"] as const;
export type FlowCard = (typeof flowCards)[number];
export type BoardPoint = { x: number; y: number };

export type Flow = {
  action: string;
  connections: Connections;
  feedback: Record<"confirmation" | "error", string>;
  layout?: Partial<Record<FlowCard, BoardPoint>>;
};

export const outputLabels = {
  submitted: "Form submitted",
  success: "Success",
  failure: "Failure",
};
export const feedbackLabels = {
  confirmation: "Show the confirmation",
  error: "Show the error and keep the input",
};

export function compatible(output: Output, input: unknown): input is Input {
  return destinations[output].some((destination) => destination === input);
}

export function missingOutputs(flow: Flow): Output[] {
  return (Object.keys(destinations) as Output[]).filter(
    (output) => !flow.connections[output],
  );
}

export function connectionIssue(output: Output, action = "Action"): string {
  return output === "submitted"
    ? "Form submitted · Connect the output to the action's input."
    : action +
        " · Connect the “" +
        outputLabels[output] +
        "” output to a feedback block.";
}

export type Submit = (
  action: string,
  data: Record<string, FormDataEntryValue>,
  blockId: string,
) => Promise<void>;

export async function executeFlow(
  flow: Flow,
  submit: (action: string) => Promise<void>,
): Promise<{ message: string; reset: boolean }> {
  const [missing] = missingOutputs(flow);
  if (missing) throw Error(connectionIssue(missing));

  let outcome: "success" | "failure" = "success";
  try {
    await submit(flow.action);
  } catch {
    outcome = "failure";
  }
  const destination = flow.connections[outcome]!;
  return {
    message: flow.feedback[destination],
    reset: destination === "confirmation",
  };
}
