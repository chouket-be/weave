import React, { useState } from "react";
import {
  Avatar,
  Button,
  DetailList,
  ListRow,
  ListRowButton,
  ListRowStatic,
  RowDate,
  RowDot,
  ScrollBox,
  StatTile,
  StatTiles,
  StatusPill,
} from "@chouket/weave-ui/components";

export function RecordSpecimens() {
  const [selected, setSelected] = useState(false);
  const [current, setCurrent] = useState(1);
  return (
    <>
      <section aria-labelledby="records-heading">
        <h2 id="records-heading">Stay records</h2>
        <ul className="specimen-records">
          <li>
            <ListRowButton
              pressed={selected}
              onClick={() => setSelected(!selected)}
              lead={<Avatar initials="CL" online />}
              title="Camille Laurent"
              subtitle="A deposit to confirm"
              meta="Orchard cottage · 24–26 December"
              state="pending"
              side={<StatusPill tone="warning">Pending</StatusPill>}
            />
          </li>
          <li>
            <ListRow
              href="#record-metrics"
              title="Stay details"
              lead={<RowDot lit label="New" />}
              meta="Two nights"
              side="Balance due before the stay"
              clip
            />
          </li>
          <li>
            <ListRowStatic
              lead={<RowDate weekday="Wed" day={9} />}
              title="Cottage unavailable"
              state="outside"
            />
          </li>
          <li>
            <ListRowStatic
              title="Charlotte van der Westhuizen-Delacroix"
              meta="charlotte.vanderwesthuizen@example-hospitality.test"
              side={
                <>
                  <strong>18:30</strong>
                  <StatusPill tone="success">Confirmed</StatusPill>
                </>
              }
              clip
            />
          </li>
        </ul>
        <ul className="specimen-records" aria-label="Discounts">
          <li>
            <ListRow
              href="#record-metrics"
              title="Early booking"
              meta="Stays booked 60 days ahead"
              side={<strong>−10 %</strong>}
            />
          </li>
          <li>
            <ListRow
              href="#record-metrics"
              title="Long stay"
              meta="Seven nights or more"
              side={<strong>−15 %</strong>}
              state="paused"
              stateLabel="Paused"
            />
          </li>
        </ul>
        <StatTiles>
          <StatTile id="record-metrics" label="Deposit received" figure="240 €" />
          <StatTile label="Balance due" figure="120 €" warning />
        </StatTiles>
        <DetailList
          label="Stay dates"
          items={[
            { label: "Arrival", value: "24 December" },
            false,
            { label: "Departure", value: "26 December" },
          ]}
        />
      </section>
      <section aria-labelledby="long-list-heading">
        <header>
          <h2 id="long-list-heading">All stays</h2>
          <Button onClick={() => setCurrent(24)}>
            Show the last stay
          </Button>
        </header>
        <ScrollBox current={String(current)}>
          <ol className="specimen-records">
            {Array.from({ length: 24 }, (_, index) => {
              const number = index + 1;
              return (
                <li key={number}>
                  <ListRow
                    href="#record-metrics"
                    current={number === current}
                    title={"Stay " + number}
                    meta="Orchard cottage"
                  />
                </li>
              );
            })}
          </ol>
        </ScrollBox>
      </section>
    </>
  );
}
