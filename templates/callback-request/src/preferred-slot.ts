export default function render({
  root,
  setValue,
}: {
  root: HTMLElement;
  setValue: (value: string) => void;
}) {
  const label = document.createElement("label");
  label.textContent = "Preferred slot";
  const select = document.createElement("select");
  for (const [value, text] of [
    ["", "Choose a slot"],
    ["morning", "Morning"],
    ["afternoon", "Afternoon"],
  ]) {
    select.add(new Option(text, value));
  }
  select.addEventListener("change", () => setValue(select.value));
  label.append(select);
  root.append(label);
}
