declare module "virtual:weave-api" {
  export type ApiExport = {
    id: string;
    name: string;
    kind: string;
    signature: string;
    description: string;
  };

  const api: { id: string; path: string; entries: ApiExport[] }[];
  export default api;
}
