# Create a Weave component

This guide adds a business field to a form, connects it to a TypeScript action and checks that the engine accepts and compiles them. The field lets the visitor choose the topic of the request.

## Choose the extension point

| Need | Starting point |
| --- | --- |
| Build a list, a record or a React screen | Compose the **Weave UI** components, then add the module's own components in your application. [API reference](api-reference.md#signatures-and-exports) |
| Reuse sections | Group text sections and forms in a composition, then expose the properties an author can change. [Weave UI guide](weave-ui.md#design-a-reusable-block) |
| Add an input and its behavior to a form | Declare a field and an action in `weave.json`. The project owns their TypeScript files. |

A form definition accepts one custom field. A React page can use the Weave UI components and its own components.

## 1. Prepare a copy of the project

From the Weave repository, with Node 26, run `npm ci`. Copy the whole `templates/callback-request` folder into a working folder. The template contains a form, a complete interaction and the sources of a first field.

## 2. Write the field

Create `src/contact-topic.ts` in the copied project. The function receives its frame's `root` element and `setValue`, which passes a string to the form. Use a native control with a label and pass on every change.

```ts
type FieldContext = {
  root: HTMLElement;
  setValue: (value: string) => void;
};

export default function render({ root, setValue }: FieldContext) {
  const label = document.createElement("label");
  label.textContent = "Request topic";
  const select = document.createElement("select");
  select.add(new Option("Choose a topic", ""));
  select.add(new Option("Quote", "quote"));
  select.add(new Option("Support", "support"));
  select.addEventListener("change", () => setValue(select.value));
  label.append(select);
  root.append(label);
}
```

The frame has its own DOM. Its page, `project-field.html`, gives native inputs, selects and text areas a basic style. Add the field's styles inside this frame if you need a specific presentation. The form sends the value under the name declared in `weave.json`.

## 3. Write the action

Create `src/request-topic.ts`. The action receives the fields as strings. The host that runs the action gives it `deliverRequest` for the delivery. Validate the values before any delivery.

```ts
type ContactRequest = { name: string; email: string; message: string };
const topics = new Map([
  ["quote", "Quote"],
  ["support", "Support"],
]);

export default async function requestTopic(
  fields: Readonly<Record<string, string>>,
  { deliverRequest }: {
    deliverRequest: (request: ContactRequest) => Promise<void>;
  },
) {
  const topic = topics.get(fields.contactTopic);
  if (!topic) throw Error("Choose a topic.");
  await deliverRequest({
    name: fields.name,
    email: fields.email,
    message: `Topic: ${topic}\n\n${fields.message}`,
  });
}
```

A resolved promise follows the **Success** connection. An exception or a rejected promise follows **Failure**. The feedback block decides the message shown and whether the form is reset. Set a useful failure message in the flow's `feedback.error`.

## 4. Declare the entries and connect them

In `weave.json`, replace the `components.callbackForm` definition with this object.

```json
{
  "type": "form",
  "label": "Form with topic",
  "editable": ["title", "button"],
  "field": {
    "name": "contactTopic",
    "entry": "src/contact-topic.ts"
  }
}
```

Add this object to the `actions` array.

```json
{
  "id": "request.topic",
  "label": "Check the topic and send",
  "entry": "src/request-topic.ts"
}
```

The paths are relative to the project folder. Both files have a default export. Give the field a unique name that starts with a lowercase letter. `name`, `email`, `message` and `constructor` are reserved.

The `editable` list names the properties an editor may let an author change: here the heading and the button text.

In `flows.callback`, set `"action": "request.topic"`. Keep the connections: the submission leads to the action, success to the confirmation and failure to the feedback that keeps the input. Adapt the two feedback messages to mention the topic.

## 5. Check the field and the action

Save this script as `check.mjs` at the root of the Weave repository, so it resolves the workspace packages and Vite.

```js
import { validatePublication } from "@chouket/weave";
import { compileEntries, componentEntries, readProject } from "@chouket/weave/node";

const file = process.argv[2];
const project = await readProject(file);
validatePublication(project);
const actions = project.actions.filter((action) => action.entry).map((action) => [action.id, action.entry]);
const code = await compileEntries(file, [...componentEntries(project), ...actions]);
console.log("Compiled:", Object.keys(code).join(", "));
```

Run `npm run build:packages`, then `node check.mjs /path/to/the-project/weave.json`. The script fails with the name of the block or the connection at fault when the project is invalid or incomplete, and with the compiler's message when an entry does not build.

When it prints `Compiled: callbackForm, request.callback, request.topic`, render the project as shown in [Render a project in React](weave-ui.md#render-a-project-in-react) and call the compiled action from the page's `submit` function.

## If something blocks

| Symptom | Check |
| --- | --- |
| The field never appears | Check the `field.entry` path, and that the page serves `project-field.html` next to it. |
| The field shows but the topic is missing from the request | Check the call to `setValue` and that `field.name` matches the key the action reads. |
| The check reports an incomplete flow | Check that `flows.callback.connections` names a destination for `submitted`, `success` and `failure`. |
