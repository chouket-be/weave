// Every visible label of Weave UI comes from the application. This page renders the same
// components with French and Dutch labels to prove it.
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Button,
  DocumentLayout,
  PageHead,
  Confirm,
  Dialog,
  Field,
  FileField,
  FilterBar,
  Input,
  SplitView,
  SuggestionField,
  Switch,
} from "@chouket/weave-ui/components";
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import "@chouket/weave-ui/documentation.css";
import "./ui-primitives.css";
import { docsPath } from "../paths";
import { SiteTools, siteBrand, siteLinks, siteStatus } from "../site";

const locales = {
  fr: {
    heading: "Français",
    save: "Enregistrer",
    cancel: "Annuler",
    name: "Nom",
    open: "Ouvrir le détail",
    dialog: "Détail de la demande",
    dialogText: "La demande est enregistrée.",
    close: "Fermer",
    discard: "Supprimer la demande",
    confirm: "Supprimer la demande ?",
    confirmText: "Cette action est définitive.",
    delete: "Supprimer",
    notifications: "Notifications",
    filters: "Filtres des demandes",
    all: "Toutes",
    open_: "Ouvertes",
    closed: "Fermées",
    list: "Liste des demandes",
    detail: "Détail",
    back: "Retour",
    request: "Demande de rappel",
    city: "Ville",
    noMatch: "Aucune ville trouvée",
    file: "Pièce jointe",
    choose: "Choisir un fichier",
  },
  nl: {
    heading: "Nederlands",
    save: "Opslaan",
    cancel: "Annuleren",
    name: "Naam",
    open: "Details openen",
    dialog: "Details van de aanvraag",
    dialogText: "De aanvraag is opgeslagen.",
    close: "Sluiten",
    discard: "Aanvraag verwijderen",
    confirm: "Aanvraag verwijderen?",
    confirmText: "Deze actie is definitief.",
    delete: "Verwijderen",
    notifications: "Meldingen",
    filters: "Filters voor aanvragen",
    all: "Alle",
    open_: "Open",
    closed: "Gesloten",
    list: "Lijst met aanvragen",
    detail: "Details",
    back: "Terug",
    request: "Terugbelverzoek",
    city: "Stad",
    noMatch: "Geen stad gevonden",
    file: "Bijlage",
    choose: "Bestand kiezen",
  },
};

const cities = [
  { id: "brussels", label: "Bruxelles / Brussel" },
  { id: "liege", label: "Liège / Luik" },
  { id: "ghent", label: "Gand / Gent" },
];

function Locale({ lang }: { lang: keyof typeof locales }) {
  const text = locales[lang];
  const [dialog, setDialog] = useState<"details" | "confirm" | null>(null);
  const [notify, setNotify] = useState(true);
  const [city, setCity] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  return (
    <section lang={lang} aria-labelledby={lang + "-heading"}>
      <h2 id={lang + "-heading"}>{text.heading}</h2>
      <Field label={text.name}>
        <Input name={lang + "-name"} />
      </Field>
      <div className="actions">
        <Button tone="primary">{text.save}</Button>
        <Button>{text.cancel}</Button>
        <Button onClick={() => setDialog("details")}>{text.open}</Button>
        <Button tone="danger" onClick={() => setDialog("confirm")}>
          {text.discard}
        </Button>
      </div>
      <Dialog
        open={dialog === "details"}
        heading={text.dialog}
        description={text.dialogText}
        onDismiss={() => setDialog(null)}
        actions={<Button onClick={() => setDialog(null)}>{text.close}</Button>}
      />
      <Confirm
        open={dialog === "confirm"}
        heading={text.confirm}
        description={text.confirmText}
        cancelLabel={text.cancel}
        onDismiss={() => setDialog(null)}
        action={{
          label: text.delete,
          tone: "danger",
          onSelect: () => setDialog(null),
        }}
      />
      <Switch
        label={text.notifications}
        checked={notify}
        onCheckedChange={setNotify}
      />
      <FilterBar
        label={text.filters}
        filters={[
          { href: "#" + lang + "-all", label: text.all, count: 3, current: true },
          { href: "#" + lang + "-open", label: text.open_, count: 2 },
          { href: "#" + lang + "-closed", label: text.closed, count: 1 },
        ]}
      />
      <SplitView
        list={
          <Button onClick={() => setDetailOpen(true)}>{text.request}</Button>
        }
        listLabel={text.list}
        detail={<p>{text.dialogText}</p>}
        detailLabel={text.detail}
        detailOpen={detailOpen}
        backLabel={text.back}
        onBack={() => setDetailOpen(false)}
      />
      <SuggestionField
        id={lang + "-city"}
        label={text.city}
        value={city}
        suggestions={cities.filter(({ label }) =>
          label.toLowerCase().includes(city.toLowerCase()),
        )}
        onValueChange={setCity}
        onSelect={(suggestion) => setCity(suggestion.label)}
        emptyMessage={text.noMatch}
      />
      <FileField id={lang + "-file"} label={text.file} chooseLabel={text.choose} />
    </section>
  );
}

createRoot(document.getElementById("ui-locales")!).render(
  <DocumentLayout
    brand={siteBrand}
    status={siteStatus}
    navigationLabel="Documentation"
    skipLabel="Skip to content"
    links={siteLinks(docsPath("/components/ui-locales.html"))}
    tools={<SiteTools />}
    aside={null}
  >
    <div id="specimens" className="locale-specimens">
      <PageHead
        title="Components in other languages"
        lead="Every visible label of Weave UI comes from the application. These specimens render the same components with French and Dutch labels."
        editorial
      />
      <Locale lang="fr" />
      <Locale lang="nl" />
    </div>
  </DocumentLayout>,
);
