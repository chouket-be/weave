# Create a component for a Weave project

This guide adds a business field to a form, connects it to a TypeScript action and checks the result after publication. The field lets the visitor choose the topic of the request.

## Choose the extension point

| Need | Starting point |
| --- | --- |
| Build a list, a record or a React screen | Compose the **Chouket UI** components, then add the module's own components in your application. [API reference](api-reference.md#signatures-and-exports) |
| Reuse sections in Studio | Assemble text sections and forms with **Compose a block**, then expose the properties the page author can change. [Weave UI guide](weave-ui.md#design-a-reusable-block) |
| Add an input and its behavior to a Studio form | Declare a field and an action in `weave.json`. The project owns their TypeScript files. |

Studio currently accepts one custom field per form definition. A React page can use the Chouket UI components and its own components.

## 1. Prepare a copy of the project

From the Weave repository, with Node 26, run `npm ci`. Copy the whole `templates/callback-request` folder into a working folder. The template contains a form, a complete interaction and the sources of a first field. Keep Studio closed while you edit `weave.json`.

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

The frame has its own DOM. Studio and Site give `input`, `select` and `textarea` a basic style there. Add the field's styles inside this frame if you need a specific presentation. The form sends the value under the name declared in `weave.json`.

## 3. Write the action

Create `src/request-topic.ts`. The action receives the fields as strings. The server runs the function and gives it `deliverRequest` for the contact delivery. Validate the values before any delivery.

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

A resolved promise follows the **Success** connection. An exception or a rejected promise follows **Failure**. The feedback block decides the message shown and whether the form is reset. Set a useful failure message in Studio.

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

The paths are relative to the project folder. Both files have a default export. Give the field a unique name that starts with a lowercase letter. `name`, `email`, `message` and `constructor` are reserved. The `editable` list makes the heading and the button text adjustable in Site.

Run `npm run studio` and open the copy. Select **Your request**, then **Interactions**. Choose **Check the topic and send** as the action. Check that the form triggers the action, that **Success** leads to the confirmation and that **Failure** leads to the feedback that keeps the input. Adapt the template's messages to mention the topic, then save the draft.

## 5. Check the field, the action and the publication

1. In Studio, click **Load project code** and approve this copy. In **Preview**, move with the keyboard to **Request topic**, select **Quote** and test both outcomes with **Simulate a failure**. This preview runs the field in its frame and simulates the action's result.
2. Run Site on the saved copy with a separate publication folder. For the delivery test, give the server the settings of a contact receiver. See [the Site demonstration](https://github.com/chouket-be/weave#site-demonstration).

   ```bash
   WEAVE_PROJECT="/path/to/the-project/weave.json" \
     WEAVE_SITE_STORAGE="/path/to/a-test-folder" \
     WEAVE_TRUST_PROJECT=1 npm run site
   ```

3. Open the `/edit` editor at the address printed by Site. Add **Form with topic**, then click **Publish this page**. Close Studio and open the published page.
4. With an empty topic, check that the failure feedback appears, that the input is kept and that the receiver gets nothing. With **Quote**, check the confirmation and that **Topic: Quote** is in the request the receiver gets.
5. To change the published code, edit the sources in the project, then republish the page. Publication bundles the configuration, the field and the compiled action into one version.

## If something blocks

| Symptom | Check |
| --- | --- |
| The field waits for the project code | Approve the copy in Studio and check the `field.entry` path. To preview a source change, reload the project code. |
| The field shows but the topic is missing from the request | Check the call to `setValue` and that `field.name` matches the key the action reads. |
| Site refuses to publish | Check the connections, the TypeScript entries and the approval of the local project. |
| Studio shows a confirmation and Site shows the failure | Check the server validation and the contact settings of the Site process. |
