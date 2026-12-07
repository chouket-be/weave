import type { ComponentCode, Project } from "../../packages/runtime/project";
declare global {
  interface Window {
    studio?: {
      open(): Promise<Project | null>;
      approve(): Promise<ComponentCode | null>;
      save(project: Project): Promise<void>;
    };
  }
}
