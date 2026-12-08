"use client";

import { createContext, useContext, type ComponentProps, type ComponentType, type ReactNode } from "react";

export type HostLinkProps = Omit<ComponentProps<"a">, "href"> & { href: string };

/** The link component of the host application, such as the one of its router. */
export type HostLinkComponent = ComponentType<HostLinkProps>;

const HostLinkContext = createContext<HostLinkComponent | null>(null);

/**
 * Gives every Weave link the host's link component, so that a client-routed application navigates without a page
 * reload. Without it, links are plain `<a>` elements.
 */
export function LinkProvider({ component, children }: { component: HostLinkComponent; children: ReactNode }) {
  return <HostLinkContext.Provider value={component}>{children}</HostLinkContext.Provider>;
}

/** A link rendered with the host's link component, or with `<a>` when no `LinkProvider` is above it. */
export function HostLink(props: HostLinkProps) {
  const Component = useContext(HostLinkContext);
  return Component ? <Component {...props} /> : <a {...props} />;
}
