export const copy = {
  en: {
    language: "Language",
    theme: "Theme",
    modes: ["System", "Light", "Dark"],
    skip: "Skip to content",
    navigation: "Documentation",
    introduction:
      "Components, tokens and screen patterns for Chouket applications. They ship with Weave UI.",
    start: "Get started",
    build: "Build a screen",
    install: "Install in a React 19 application",
    installHelp:
      "From a Weave checkout at the revision you want, pack the Weave UI packages. In the same terminal, install the archives in your React app. The project needs to compile the package's TSX sources.",
    setup:
      "Load the tokens and fonts, then the Chouket UI stylesheet. Place the React components inside a surface with the ck-ui class.",
    components: "Components",
    search: "Find a component",
    searchHint: "Use, name or property",
    categories: "Component categories",
    allCategories: "All",
    componentList: "Component list",
    componentDetail: "Component details",
    componentBack: "Back to components",
    chooseComponent:
      "Open a component to see how to use it and which props it accepts.",
    signature: "TypeScript declaration",
    results: (count: number) => (count === 1 ? "1 result" : count + " results"),
    emptySearch: "Try a different name or clear the search.",
    api: "Download the TypeScript declarations",
    gallery: "Open the component gallery (French)",
    patterns: "Screen patterns",
    record: "List and record",
    form: "Form",
    dialog: "Confirmation",
    empty: "Empty state",
    recordHelp:
      "Mark the selected item and keep its context visible in the record.",
    formHelp:
      "Associate the label and help with the field. Place the result close to the form.",
    dialogHelp:
      "Describe the change. Put cancellation first and the main action last.",
    emptyHelp: "Give people a way to start when a list is empty.",
    person: "Camille Laurent",
    detail: "Contact details",
    email: "Email address",
    inputHelp: "Used to reply to this request.",
    save: "Save",
    saved: "Contact details saved.",
    archive: "Archive request",
    archiveTitle: "Archive this request?",
    archiveHelp: "The request moves to the archive.",
    cancel: "Cancel",
    archived: "Request archived.",
    emptyTitle: "No requests",
    emptyBody: "Create the first request to get started.",
    add: "Add a request",
    created: "New request",
    rules: "Rules and contribution",
    rulesList: [
      "Use semantic tokens for color, typography and spacing.",
      "Give controls clear names and verify keyboard access, focus and error states in both modes.",
      "Add an example for each new pattern and regenerate the reference with npm run ui:docs.",
    ],
    groups: {
      actions: "Actions and inputs",
      navigation: "Navigation",
      feedback: "Feedback and dialogs",
      records: "Lists and records",
      layout: "Layout and content",
      api: "Types and utilities",
    },
  },
};

export type Copy = typeof copy.en;

export type Language = keyof typeof copy;
