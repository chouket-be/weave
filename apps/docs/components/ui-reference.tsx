import React, { useEffect, useState } from "react";
import {
  Card,
  CodeBlock,
  Field,
  FilterBar,
  Inline,
  Input,
  Link,
  ListRow,
  ScrollBox,
  Section,
  SplitView,
  Stack,
  Text,
} from "@chouket/weave-ui/components";
import declarations from "../../../docs/ui-api.generated.d.ts?raw";
import componentUsage from "./ui-component-usage.json";
import type { Copy, Language } from "./ui-docs-copy";

type Group = keyof Copy["groups"];
type Category = Group | "all";
const usage: Partial<Record<string, Record<Language, string>>> = componentUsage;

const groups = {
  actions:
    "Button IconButton Field Label FieldHelp FieldError Input Select Textarea Checkbox Switch Choice ChoiceGroup ActionBar Form FormGrid SuggestionField FileField ThemeSelect".split(
      " ",
    ),
  navigation:
    "Tabs ViewSwitcher FilterBar FilterChips MonthNav ModuleViews PageHead HeadActionContent Menu MenuTitle MenuNote MenuLink MenuButton Link LinkProvider HostLink".split(
      " ",
    ),
  feedback:
    "Confirm ConfirmList ConfirmItem Dialog Status StatusPill Notice NoticeAction Progress Pending EmptyState".split(
      " ",
    ),
  records:
    "Avatar RowDot RowDate ListRow ListRowButton ListRowStatic ScrollBox SplitView DetailList StatTiles StatTile".split(
      " ",
    ),
  layout:
    "DocumentLayout DocumentHeader Section Text Stack Inline Grid Card ContentList CodeBlock Disclosure".split(
      " ",
    ),
};
const categories: Category[] = [
  "all",
  "layout",
  "actions",
  "navigation",
  "feedback",
  "records",
  "api",
];
const categoryHref = (category: Category) =>
  category === "all" ? "#components" : "#components-" + category;
const componentId = (name: string) => "component-" + name;

const typeFile =
  "data:text/plain;charset=utf-8," + encodeURIComponent(declarations);
const references = declarations
  .split(/\n(?=\/\*\*|(?:export )?(?:type|declare) |export \{)/)
  .flatMap((statement) => {
    const name = statement.match(
      /^export (?:declare (?:function|const)|type) (\w+)/,
    )?.[1];
    if (!name) return [];
    const group: Group =
      (Object.keys(groups) as (keyof typeof groups)[]).find((key) =>
        groups[key].includes(name),
      ) ?? "api";
    return [{ name, group, declaration: statement.trim() }];
  })
  .sort((first, second) => first.name.localeCompare(second.name));

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

function matchesQuery(
  item: (typeof references)[number],
  query: string,
  text: Copy,
  language: Language,
) {
  const searchable = fold(
    [
      item.name,
      text.groups[item.group],
      usage[item.name]?.[language],
      item.declaration,
    ].join(" "),
  );
  return fold(query.trim())
    .split(/\s+/)
    .every((word) => searchable.includes(word));
}

export function Reference({
  text,
  language,
  fragment,
}: {
  text: Copy;
  language: Language;
  fragment: string;
}) {
  const category = categories.find((key) => fragment === categoryHref(key));
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<Category>(category ?? "all");
  const linked = references.find(
    ({ name }) => fragment === "#" + componentId(name),
  );

  useEffect(() => {
    if (category) setGroup(category);
    if (linked) {
      setGroup((current) => (current === "all" ? current : linked.group));
      setQuery((current) =>
        matchesQuery(linked, current, text, language) ? current : "",
      );
    }
  }, [category, linked, text, language]);

  useEffect(() => {
    if (location.hash.startsWith("#components-")) {
      document.getElementById("components")?.scrollIntoView();
    }
  }, []);

  const matches = references.filter((item) =>
    matchesQuery(item, query, text, language),
  );
  const visible = matches.filter(
    (item) => group === "all" || item.group === group,
  );
  const selected = visible.find((item) => item === linked);
  const detailId = selected && componentId(selected.name);

  useEffect(() => {
    if (!detailId) return;
    const target = document.getElementById(detailId);
    if (!target || target === document.activeElement) return;
    target.scrollIntoView({ block: "start" });
    target.focus({ preventScroll: true });
  }, [detailId]);

  return (
    <Section id="components" title={text.components}>
      <SplitView
        listLabel={text.componentList}
        detailLabel={text.componentDetail}
        detailId={detailId}
        detailOpen={!!selected}
        backLabel={text.componentBack}
        onBack={() => {
          location.hash = categoryHref(group);
        }}
        list={
          <Stack>
            <Stack compact>
              <Field label={text.search}>
                <Input
                  type="search"
                  value={query}
                  placeholder={text.searchHint}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </Field>
              <FilterBar
                label={text.categories}
                filters={categories.map((key) => ({
                  href: categoryHref(key),
                  label: key === "all" ? text.allCategories : text.groups[key],
                  count:
                    key === "all"
                      ? matches.length
                      : matches.filter((item) => item.group === key).length,
                  current: group === key,
                }))}
              />
              <Text tone="muted" role="status">
                {text.results(visible.length)}
              </Text>
            </Stack>
            {visible.length ? (
              <ScrollBox current={selected?.name}>
                <Stack compact>
                  {visible.map(({ name, group: itemGroup }) => (
                    <ListRow
                      key={name}
                      title={name}
                      meta={text.groups[itemGroup]}
                      current={selected?.name === name}
                      href={"#" + componentId(name)}
                    />
                  ))}
                </Stack>
              </ScrollBox>
            ) : (
              <Text>{text.emptySearch}</Text>
            )}
          </Stack>
        }
        detail={
          <Card>
            {selected ? (
              <Section
                title={selected.name}
                level={3}
                description={usage[selected.name]?.[language]}
              >
                <CodeBlock label={text.signature}>
                  {selected.declaration}
                </CodeBlock>
              </Section>
            ) : (
              <Text tone="muted">{text.chooseComponent}</Text>
            )}
          </Card>
        }
      />
      <Inline>
        <Link href={typeFile} download="chouket-ui.d.ts">
          {text.api}
        </Link>
        <Link href="./ui-primitives.html">{text.gallery}</Link>
      </Inline>
    </Section>
  );
}
