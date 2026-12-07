# Code a first Weave project

Start from a copy of the callback project to write TypeScript, then check what Weave runs at each step. The repository provides Studio, the Site server and the template's two sources. Open the repository in your editor and use Node 26.

## 1. Run the provided project

From the repository root, on Linux or macOS, copy the template into a new working folder. On Windows, copy the same folder with File Explorer and run the two npm commands at the repository root.

```bash
npm ci
cp -R templates/callback-request ../my-callback
npm run studio
```

In Studio, choose **Open project** and select `my-callback`. Open the same folder in your editor. It contains three files.

| File | What you can change |
| --- | --- |
| `weave.json` | Declarations of the blocks, the field, the action and the connections. |
| `src/preferred-slot.ts` | The input control shown in the form. |
| `src/request-callback.ts` | The validation and delivery run by Site. |

## 2. Add a time slot

In `src/preferred-slot.ts`, add the pair `["evening", "Evening"]` to the list passed to the `for` loop. The first item is the value sent. The second is the visible label. The `change` listener already calls `setValue(select.value)`, and Weave stores the value under the name `preferredSlot` declared in `weave.json`.

In `src/request-callback.ts`, add the same pair to the `slots` table. The action uses `fields.preferredSlot` to find the label. It inserts it into the message sent by `deliverRequest`. Save both files.

## 3. Check the form and the action

Reopen the folder in Studio and click **Load project code** when Studio asks for approval. In **Preview**, check that **Evening** appears. Try **Simulate a failure** to check the form's feedback. Studio shows the real field and simulates the action's result.

To run the real action, start a contact receiver and run Site from the repository root. Replace the two paths with your copy and a publication folder reserved for this test. See [the Site demonstration](https://github.com/chouket-be/weave#site-demonstration) to configure the receiver.

```bash
WEAVE_PROJECT="/path/to/my-callback/weave.json" \
  WEAVE_SITE_STORAGE="/path/to/a-test-folder" \
  WEAVE_TRUST_PROJECT=1 npm run site
```

Open `/edit` at the address printed by Site. Add **Callback form**, click **Publish this page**, then open the published page. Send a request with **Evening** and check that the receiver gets a message containing `Callback slot: Evening`. Then submit a request without a slot and check that the form shows the failure feedback, keeps the input and sends no message.

## 4. Choose the next extension

- [Create your own field and action](create-a-weave-component.md) to replace the control and its behavior.
- [Embed a page in a React application](weave-ui.md#render-a-project-in-react) to use `Page`, `validate` and a submit adapter in your application.
- [Look up the API reference](api-reference.md) to find an import, a signature or the `weave.json` contract.
