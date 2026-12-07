import React, { useEffect, useRef, useState } from "react";

export function ProjectField({
  label,
  code,
  onValue,
  onReady,
}: {
  label: string;
  code: string;
  onValue: (value: string) => void;
  onReady: (ready: boolean) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(86);

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || !event.data) return;
      const { type, value } = event.data;
      if (type === "weave:value" && typeof value === "string") onValue(value);
      if (type === "weave:height" && Number.isFinite(value))
        setHeight(Math.min(Math.max(value, 40), 480));
      if (type === "weave:ready") onReady(true);
      if (type === "weave:error") onReady(false);
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [onValue, onReady]);

  return (
    <iframe
      ref={frame}
      title={label}
      src="./project-field.html"
      sandbox="allow-scripts"
      onLoad={() =>
        frame.current?.contentWindow?.postMessage(
          { type: "weave:mount", code },
          "*",
        )
      }
      style={{ display: "block", border: 0, width: "100%", height }}
    />
  );
}
