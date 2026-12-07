import React, {
  useLayoutEffect,
  useRef,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Button, Inline, Stack, Text } from "@chouket/weave-ui/components";
import {
  compatible,
  type BoardPoint,
  type Flow,
  type FlowCard,
  type Input,
  type Output,
} from "../../packages/runtime/interaction";

type View = BoardPoint & { scale: number };
type Drag = {
  pointer: number;
  start: BoardPoint;
  moved: boolean;
} & (
  | { kind: "pan"; initial: View }
  | { kind: "card"; initial: BoardPoint; node: HTMLElement; card: FlowCard }
  | { kind: "wire"; output: Output }
);

const zero = { x: 0, y: 0 };
export const cardPosition = ({ x, y }: BoardPoint) =>
  `translate(${x}px, ${y}px)`;
const arrows: Record<string, BoardPoint> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

function center(element: Element): BoardPoint {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function path(start: BoardPoint, end: BoardPoint) {
  const bend = Math.max(24, Math.abs(end.x - start.x) / 2);
  return `M ${start.x} ${start.y} C ${start.x + bend} ${start.y}, ${end.x - bend} ${end.y}, ${end.x} ${end.y}`;
}

export function Blueprint({
  flow,
  children,
  onMove,
  onGrabOutput,
  onConnect,
  onCancelOutput,
}: {
  flow: Flow;
  children: ReactNode;
  onMove: (card: FlowCard, point: BoardPoint) => void;
  onGrabOutput: (output: Output) => void;
  onConnect: (output: Output, input: Input) => void;
  onCancelOutput: () => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const graph = useRef<HTMLDivElement>(null);
  const zoomLabel = useRef<HTMLOutputElement>(null);
  const ghost = useRef<SVGPathElement>(null);
  const view = useRef<View>({ ...zero, scale: 1 });
  const drag = useRef<Drag>(null);
  const autoFit = useRef(true);
  const suppressedClick = useRef(false);
  const pendingFrame = useRef(0);

  function toGraph(point: BoardPoint, frame: DOMRect): BoardPoint {
    return {
      x: (point.x - frame.left) / view.current.scale,
      y: (point.y - frame.top) / view.current.scale,
    };
  }

  function drawWires() {
    const node = graph.current;
    if (!node) return;
    const frame = node.getBoundingClientRect();
    const points = new Map(
      Array.from(node.querySelectorAll<HTMLElement>("[data-port]"), (port) => [
        port.dataset.port,
        toGraph(center(port), frame),
      ]),
    );
    for (const wire of node.querySelectorAll<SVGPathElement>("[data-wire]")) {
      const start = points.get(wire.dataset.wire);
      const end = points.get(wire.dataset.destination);
      if (!start || !end) continue;
      const shape = path(start, end);
      wire.setAttribute("d", shape);
      wire.parentElement
        ?.querySelector("[data-drag-wire]")
        ?.setAttribute("d", shape);
    }
  }

  function drawSoon() {
    if (pendingFrame.current) return;
    pendingFrame.current = requestAnimationFrame(() => {
      pendingFrame.current = 0;
      drawWires();
    });
  }

  function show(next: View) {
    view.current = next;
    graph.current!.style.transform =
      cardPosition(next) + ` scale(${next.scale})`;
    const board = viewport.current!;
    board.style.backgroundSize = `${16 * next.scale}px ${16 * next.scale}px`;
    board.style.backgroundPosition = `${next.x}px ${next.y}px`;
    zoomLabel.current!.value = Math.max(1, Math.round(next.scale * 100)) + "%";
  }

  function fit() {
    const scene = graph.current!;
    const board = viewport.current!;
    const frame = scene.getBoundingClientRect();
    const boxes = Array.from(
      scene.querySelectorAll("[data-flow-card]"),
      (node) => node.getBoundingClientRect(),
    );
    const start = toGraph(
      {
        x: Math.min(...boxes.map((box) => box.left)),
        y: Math.min(...boxes.map((box) => box.top)),
      },
      frame,
    );
    const end = toGraph(
      {
        x: Math.max(...boxes.map((box) => box.right)),
        y: Math.max(...boxes.map((box) => box.bottom)),
      },
      frame,
    );
    const scale = Math.min(
      1,
      Math.max(1, board.clientWidth - 32) / (end.x - start.x),
      Math.max(1, board.clientHeight - 32) / (end.y - start.y),
    );
    autoFit.current = true;
    show({
      x: (board.clientWidth - (start.x + end.x) * scale) / 2,
      y: (board.clientHeight - (start.y + end.y) * scale) / 2,
      scale,
    });
  }

  function zoom(factor: number, anchor?: BoardPoint) {
    const current = view.current;
    const board = viewport.current!;
    const point = anchor ?? {
      x: board.clientWidth / 2,
      y: board.clientHeight / 2,
    };
    const scale = Math.min(
      2.5,
      Math.max(Math.min(0.2, current.scale), current.scale * factor),
    );
    const ratio = scale / current.scale;
    autoFit.current = false;
    show({
      x: point.x - (point.x - current.x) * ratio,
      y: point.y - (point.y - current.y) * ratio,
      scale,
    });
  }

  useLayoutEffect(() => {
    const board = viewport.current!;
    const scene = graph.current!;
    fit();
    const boardObserver = new ResizeObserver(() => {
      if (autoFit.current && !drag.current) fit();
    });
    const sceneObserver = new ResizeObserver(drawSoon);
    boardObserver.observe(board);
    sceneObserver.observe(scene);
    scene
      .querySelectorAll("[data-flow-card]")
      .forEach((node) => sceneObserver.observe(node));
    function wheel(event: WheelEvent) {
      if ((!event.ctrlKey && !event.metaKey) || drag.current) return;
      event.preventDefault();
      const bounds = board.getBoundingClientRect();
      zoom(event.deltaY < 0 ? 1.12 : 1 / 1.12, {
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });
    }
    board.addEventListener("wheel", wheel, { passive: false });
    return () => {
      boardObserver.disconnect();
      sceneObserver.disconnect();
      board.removeEventListener("wheel", wheel);
      cancelAnimationFrame(pendingFrame.current);
      pendingFrame.current = 0;
    };
  }, []);

  useLayoutEffect(() => {
    drawWires();
    const focused = document.activeElement;
    if (
      focused?.matches("[data-move-card]") &&
      graph.current?.contains(focused)
    ) {
      reveal(focused);
    }
  }, [flow.connections, flow.layout]);

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary || drag.current) return;
    suppressedClick.current = false;
    const target = event.target as Element;
    const start = { x: event.clientX, y: event.clientY };
    const base = { pointer: event.pointerId, start, moved: false };
    const handle = target.closest<HTMLElement>("[data-move-card]");
    const output =
      target.closest<HTMLElement>("[data-output]")?.dataset.output ??
      target.closest<SVGPathElement>("[data-drag-wire]")?.dataset.dragWire;
    if (handle) {
      const card = handle.dataset.moveCard as FlowCard;
      drag.current = {
        ...base,
        kind: "card",
        card,
        node: handle.closest<HTMLElement>("[data-flow-card]")!,
        initial: flow.layout?.[card] ?? zero,
      };
    } else if (output) {
      drag.current = {
        ...base,
        kind: "wire",
        output: output as Output,
      };
    } else if (!target.closest("[data-flow-card]")) {
      drag.current = { ...base, kind: "pan", initial: view.current };
    }
  }

  function cardOffset(
    current: Extract<Drag, { kind: "card" }>,
    x: number,
    y: number,
  ) {
    return {
      x: Math.round(
        current.initial.x + (x - current.start.x) / view.current.scale,
      ),
      y: Math.round(
        current.initial.y + (y - current.start.y) / view.current.scale,
      ),
    };
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    const x = event.clientX - current.start.x;
    const y = event.clientY - current.start.y;
    if (!current.moved) {
      if (Math.hypot(x, y) < 5) return;
      current.moved = true;
      suppressedClick.current = true;
      autoFit.current = false;
      event.currentTarget.setPointerCapture(current.pointer);
      event.currentTarget.dataset.dragging = current.kind;
      if (current.kind === "wire") onGrabOutput(current.output);
      if (current.kind === "card") current.node.dataset.draggingCard = "";
    }
    if (current.kind === "pan") {
      show({
        ...current.initial,
        x: current.initial.x + x,
        y: current.initial.y + y,
      });
    } else if (current.kind === "card") {
      current.node.style.transform = cardPosition(
        cardOffset(current, event.clientX, event.clientY),
      );
      drawSoon();
    } else {
      const scene = graph.current!;
      const port = scene.querySelector(`[data-port="${current.output}"]`)!;
      const frame = scene.getBoundingClientRect();
      ghost.current!.setAttribute(
        "d",
        path(
          toGraph(center(port), frame),
          toGraph(
            {
              x: event.clientX,
              y: event.clientY,
            },
            frame,
          ),
        ),
      );
      ghost.current!.dataset.failure = String(current.output === "failure");
    }
  }

  function stop(event?: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || (event && current.pointer !== event.pointerId)) return;
    drag.current = null;
    delete viewport.current!.dataset.dragging;
    ghost.current?.removeAttribute("d");
    if (viewport.current!.hasPointerCapture(current.pointer)) {
      viewport.current!.releasePointerCapture(current.pointer);
    }
    if (!current.moved) return;
    if (current.kind === "pan" && !event) show(current.initial);
    if (current.kind === "card") {
      delete current.node.dataset.draggingCard;
      const next = event
        ? cardOffset(current, event.clientX, event.clientY)
        : current.initial;
      current.node.style.transform = cardPosition(next);
      drawSoon();
      if (
        event &&
        (next.x !== current.initial.x || next.y !== current.initial.y)
      )
        onMove(current.card, next);
    }
    if (current.kind === "wire") {
      const hit =
        event &&
        document
          .elementFromPoint(event.clientX, event.clientY)
          ?.closest<HTMLElement>("[data-input]");
      const input = hit && viewport.current?.contains(hit) && hit.dataset.input;
      if (compatible(current.output, input)) onConnect(current.output, input);
      else onCancelOutput();
    }
  }

  function reveal(target: Element) {
    if (target === viewport.current || drag.current) return;
    const board = viewport.current!.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const delta = (start: number, end: number, low: number, high: number) =>
      start < low ? low - start : end > high ? high - end : 0;
    const x = delta(box.left, box.right, board.left + 8, board.right - 8);
    const y = delta(box.top, box.bottom, board.top + 8, board.bottom - 8);
    if (x || y) {
      autoFit.current = false;
      show({ ...view.current, x: view.current.x + x, y: view.current.y + y });
    }
  }

  return (
    <Stack compact>
      <Inline>
        <Button aria-label="Zoom out" onClick={() => zoom(1 / 1.25)}>
          −
        </Button>
        <output ref={zoomLabel} aria-label="Zoom level">
          100%
        </output>
        <Button aria-label="Zoom in" onClick={() => zoom(1.25)}>
          +
        </Button>
        <Button onClick={fit}>Fit cards</Button>
      </Inline>
      <Text tone="muted" id="blueprint-help">
        Drag the background to pan, the handles to place the cards
        and an output or a connection to an input to link it.
      </Text>
      <div
        className="flow-scroll"
        ref={viewport}
        role="region"
        aria-label="Connection board"
        aria-describedby="blueprint-help"
        tabIndex={0}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={stop}
        onPointerLeave={() => {
          if (!drag.current?.moved) stop();
        }}
        onPointerCancel={() => stop()}
        onLostPointerCapture={(event) => {
          if (event.target === event.currentTarget) stop();
        }}
        onClickCapture={(event) => {
          if (suppressedClick.current && event.detail) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        onFocusCapture={(event) => reveal(event.target)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && drag.current) {
            event.preventDefault();
            event.stopPropagation();
            stop();
          }
          if (event.target !== event.currentTarget) return;
          const direction = arrows[event.key];
          if (direction) {
            event.preventDefault();
            autoFit.current = false;
            show({
              ...view.current,
              x: view.current.x - direction.x * 32,
              y: view.current.y - direction.y * 32,
            });
          } else if (event.key === "+" || event.key === "-") {
            event.preventDefault();
            zoom(event.key === "+" ? 1.25 : 1 / 1.25);
          }
        }}
      >
        <div className="flow-graph" ref={graph}>
          <svg className="flow-wires" aria-hidden="true">
            {Object.entries(flow.connections).map(([port, destination]) => (
              <g key={port}>
                <path data-wire={port} data-destination={destination} />
                <path data-drag-wire={port} className="flow-wire-hit" />
              </g>
            ))}
            <path ref={ghost} className="flow-wire-preview" />
          </svg>
          {children}
        </div>
      </div>
    </Stack>
  );
}

export function BlueprintCardHandle({
  card,
  title,
  position = zero,
  onMove,
}: {
  card: FlowCard;
  title: string;
  position?: BoardPoint;
  onMove: (card: FlowCard, point: BoardPoint) => void;
}) {
  return (
    <Button
      tone="ghost"
      className="flow-card-handle"
      data-move-card={card}
      aria-label={"Move card " + title}
      title="Drag or use the arrow keys"
      onKeyDown={(event) => {
        const direction = arrows[event.key];
        if (!direction) return;
        event.preventDefault();
        onMove(card, {
          x: position.x + direction.x * 16,
          y: position.y + direction.y * 16,
        });
      }}
    >
      ⠿
    </Button>
  );
}
