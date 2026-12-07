type Request = { name: string; email: string; message: string };
const slots = new Map([
  ["morning", "Morning"],
  ["afternoon", "Afternoon"],
]);

export default async function requestCallback(
  fields: Readonly<Record<string, string>>,
  { deliverRequest }: { deliverRequest: (request: Request) => Promise<void> },
) {
  const slot = slots.get(fields.preferredSlot);
  if (!slot) throw Error("Choose a callback slot.");
  await deliverRequest({
    name: fields.name,
    email: fields.email,
    message: `Callback slot: ${slot}\n\n${fields.message}`,
  });
}
