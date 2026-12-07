# Create a contact page

You will open the **Contact page** template in Studio, change the form's connections, test both outcomes of a submission and publish the page in Site.

## 1. Open the project in Studio

From the repository, with Node 26, install the dependencies and prepare a copy of the template. If `~/weave-contact/weave.json` already exists, the command reuses it.

```bash
npm ci
mkdir -p "$HOME/weave-contact"
test -f "$HOME/weave-contact/weave.json" ||
  cp templates/contact-page/weave.json "$HOME/weave-contact/"
npm run studio
```

Click **Open project** and select the `~/weave-contact` folder. In **Sections**, click **Your message**. The **Interface** view shows the form's properties and how it renders.

Drag a block's **⠿** handle from **Add a block** to **Sections** or to the page. To reorder blocks, use their handle in the list or on the page. The marker shows where the block will land. With the keyboard, a block's button adds it, and **Move up** or **Move down** changes its place.

![Weave Studio with Your message selected and the form's properties shown](screenshots/studio-interface.png)

## 2. Change the connections

Open **Interactions**. The template connects **Form submitted** to **Send the request**. The **Success** output leads to the confirmation and the **Failure** output leads to the block that shows the error and keeps the input.

![The canvas shows the form trigger, the send action and the two feedback blocks](screenshots/studio-interactions.png)

Drag the grid background to pan the view and the **⠿** handle to move a card. The **−** and **+** buttons set the zoom. You can also hold **Ctrl** or **⌘** while using the wheel. **Fit cards** brings the cards back into view. With the focus on the board, the arrow keys pan the view. With the focus on a handle, they move the card. Cards keep their position when the draft is saved and reopened.

Drag an output or an existing connection to a compatible input to change the link. **Escape** cancels the current gesture. Then try removing and restoring the failure connection.

1. Click the **Failure** output of the **Send the request** block, then **Remove the selected connection**.
2. Click **Save draft**. You can close Studio and reopen the project folder. The canvas still shows the output to fix, and Site blocks publication if the page uses this form.

![Reopened draft with the Failure output to connect and the block to fix shown above the graph](screenshots/studio-interactions-draft.png)

To restore the connection, select **Failure**, then click **Input** in **Show the error and keep the input**. With the keyboard, press **Tab** to the output, **Enter** to select it, then **Tab** to the input you want and **Space** to connect it.

When **Connections complete** appears, you can customize the **Confirmation message**, for example with **Message received.**, then save the draft.

If several sections use the same interaction, the **Used by** list shows which. To change the selected form alone, first click **Detach a variant**.

## 3. Test the form in the preview

Open **Preview** and fill in the three fields with test data, for example `Example`, `contact@example.invalid` and `Form test`.

1. Check **Simulate a failure**, then click **Send message**. The error message appears and the fields stay filled in.
2. Uncheck **Simulate a failure** and click **Send message** again. The confirmation appears and the fields are cleared.

The preview simulates the submission locally. The connections you just made decide which feedback block runs.

![Studio preview after a simulated failure, with the error message and the three fields still filled in](screenshots/studio-preview-failure.png)

## 4. Publish in Site

From the repository, run Site in another terminal. If Site is already running with this copy of the project, open its editor directly.

```bash
WEAVE_PROJECT="$HOME/weave-contact/weave.json" npm run site
```

1. Open the editor at the address printed in the terminal, usually `http://127.0.0.1:4173/edit`.
2. In **Add a block**, click **Contact form** or drag its handle onto the page. Give it a heading, for example **Write to us**.
3. Click **Publish this page**. When **Page published.** appears, open `http://127.0.0.1:4173/`. The page stays available while Site runs, even if you close Studio.

![Site editor after publishing the Contact form block with the heading Write to us](screenshots/site-editor.png)

To check a submission from the published page, give the Site process two environment variables:

- `WEAVE_CONTACT_URL`: the address of an HTTP receiver.
- `WEAVE_CONTACT_TOKEN`: a token that Site sends to the receiver as a bearer token.

The receiver accepts a JSON `POST` with `name`, `email` and `message`.

The receiver answers `201` when it accepts the request. With the template's flow, a successful submission shows the confirmation and clears the fields. Without a receiver, the form follows the failure connection.

![Published page showing the confirmation after the demonstration receiver accepted the request](screenshots/site-publication.png)

## 5. Check that a new connection takes effect

In Studio, temporarily connect the **Success** output to **Show the error and keep the input**. Replace that block's message with **Request handled. Your input is still here.**, then save. In **Preview**, leave **Simulate a failure** unchecked and send a form. The new message appears and the fields stay filled in.

In Site, click **Publish this page** again to apply the saved project. With a receiver configured, the published page follows the new connection after a successful submission. To go back to the original behavior, connect **Success** to **Show the confirmation** again, restore the original error message, save and republish.

![Canvas with the Success output rerouted to the block that keeps the input](screenshots/studio-interactions-rerouted.png)

## If startup fails

- If Site shows `ENOENT` for `weave.json`, check that the file is in `~/weave-contact` and that `WEAVE_PROJECT` points to it. In the Studio picker, choose the parent folder.
- If Electron reports a `chrome-sandbox` error on Linux, use `npm run studio -- --no-sandbox` for this local test with your copy of the template. The usual start uses the system's Chromium sandbox.
