import React, { useEffect, useRef, type PointerEvent } from "react";

export type PlacementDrop = { id: string; after: boolean } | null;

type Drop = {
  indicator: HTMLElement;
  placement: PlacementDrop;
  side: "before" | "after" | "end";
};

type Drag = {
  pointer: number;
  x: number;
  y: number;
  ghost?: HTMLElement;
  drop?: Drop;
  frame?: number;
};

function findDrop(x: number, y: number): Drop | undefined {
  const under = document.elementFromPoint(x, y);
  const row = under?.closest<HTMLElement>("[data-placement-drop]");
  if (row) {
    const bounds = row.getBoundingClientRect();
    const after = y > (bounds.top + bounds.bottom) / 2;
    return {
      indicator: row,
      placement: { id: row.dataset.placementDrop!, after },
      side: after ? "after" : "before",
    };
  }
  const zone = under?.closest<HTMLElement>("[data-placement-zone]");
  if (zone) return { indicator: zone, placement: null, side: "end" };
}

export function BlockDrag({
  label,
  onDrop,
}: {
  label: string;
  onDrop: (placement: PlacementDrop) => void;
}) {
  const pending = useRef<Drag>(null);
  const handle = useRef<HTMLSpanElement>(null);

  function clear() {
    const drag = pending.current;
    pending.current = null;
    if (!drag) return;
    if (drag.frame) cancelAnimationFrame(drag.frame);
    drag.drop?.indicator.removeAttribute("data-drop-side");
    drag.ghost?.remove();
    if (handle.current?.hasPointerCapture(drag.pointer)) {
      handle.current.releasePointerCapture(drag.pointer);
    }
  }

  useEffect(() => {
    window.addEventListener("blur", clear);
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") clear();
    }
    window.addEventListener("keydown", escape);
    return () => {
      clear();
      window.removeEventListener("blur", clear);
      window.removeEventListener("keydown", escape);
    };
  }, []);

  function indicate(drag: Drag) {
    const drop = findDrop(drag.x, drag.y);
    if (
      drag.drop?.indicator !== drop?.indicator ||
      drag.drop?.side !== drop?.side
    ) {
      drag.drop?.indicator.removeAttribute("data-drop-side");
      if (drop) drop.indicator.dataset.dropSide = drop.side;
      drag.drop = drop;
    }
  }

  function scroll(drag: Drag) {
    const panel = document
      .elementFromPoint(drag.x, drag.y)
      ?.closest<HTMLElement>(".studio-sections, .studio-stage");
    const viewport = document.scrollingElement;
    const scroller =
      panel && panel.scrollHeight > panel.clientHeight ? panel : viewport;
    if (scroller) {
      const area =
        scroller === viewport
          ? { top: 0, bottom: window.innerHeight }
          : scroller.getBoundingClientRect();
      const direction =
        drag.y < area.top + 26 ? -1 : drag.y > area.bottom - 26 ? 1 : 0;
      const previous = scroller.scrollTop;
      scroller.scrollTop += direction * 8;
      if (scroller.scrollTop !== previous) indicate(drag);
    }
    drag.frame = requestAnimationFrame(() => scroll(drag));
  }

  function move(event: PointerEvent<HTMLSpanElement>) {
    const drag = pending.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    if (!drag.ghost) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5)
        return;
      drag.ghost = document.createElement("span");
      drag.ghost.className = "block-drag-preview";
      drag.ghost.textContent = label;
      document.body.append(drag.ghost);
      drag.frame = requestAnimationFrame(() => scroll(drag));
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.ghost.style.transform = `translate(${drag.x + 14}px, ${drag.y + 14}px)`;
    indicate(drag);
  }

  return (
    <span
      ref={handle}
      className="block-drag-handle"
      data-block-drag={label}
      title={"Drag: " + label}
      aria-hidden="true"
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        pending.current = {
          pointer: event.pointerId,
          x: event.clientX,
          y: event.clientY,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={move}
      onPointerUp={(event) => {
        const drag = pending.current;
        if (drag?.pointer !== event.pointerId) return;
        const drop = drag.ghost && findDrop(event.clientX, event.clientY);
        clear();
        if (drop) onDrop(drop.placement);
      }}
      onPointerCancel={clear}
      onLostPointerCapture={clear}
    >
      ⠿
    </span>
  );
}
