export async function closeVerifierStudio(studio) {
  if (!studio) return;

  await studio.evaluate(({ dialog }) => {
    // Choose “Discard changes” if teardown finds unsaved edits.
    dialog.showMessageBoxSync = () => 1;
  });
  await studio.close();
}
