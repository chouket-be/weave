import { readFile, writeFile, mkdir } from 'node:fs/promises';

const data = JSON.parse(await readFile(new URL('./source.json', import.meta.url), 'utf8'));
const safe = value => String(value).replaceAll('*/', '');
const custom = (obj, prefix = '') => Object.entries(obj)
  .map(([key,value]) => `  --ck-${prefix}${key}: ${safe(value)};`).join('\n');
const dark = custom(data.modes.dark);
const css = `/* Generated from source.json — do not hand edit. */
:root {
  color-scheme: light;
${custom(data.palette,'palette-')}
${custom(data.space,'space-')}
${custom(data.radius,'radius-')}
${custom(data.type,'font-')}
${custom(data.elevation,'shadow-')}
${custom(data.motion,'duration-')}
${custom(data.layout,'layout-')}
${custom(data.roles)}
${custom(data.modes.light)}
}
:root[data-theme="dark"] {
  color-scheme: dark;
${dark}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]):not([data-theme="dark"]) {
    color-scheme: dark;
${dark}
  }
}
`;
const js = `// Generated from source.json — do not hand edit.\nexport const tokens = ${JSON.stringify(data,null,2)};\nexport const palette = tokens.palette;\nexport const modes = tokens.modes;\nexport const spacing = tokens.space;\nexport default tokens;\n`;
const declaration = `/** Generated from source.json — do not hand edit. */
export type ChouketTokens = {
  meta: Record<string,string>;
  palette: Record<string,string>;
  modes: { light: Record<string,string>; dark: Record<string,string> };
  space: Record<string,string>;
  radius: Record<string,string>;
  type: Record<string,string>;
  elevation: Record<string,string>;
  motion: Record<string,string>;
  layout: Record<string,string>;
  roles: Record<string,string>;
};
export declare const tokens: ChouketTokens;
export declare const palette: ChouketTokens['palette'];
export declare const modes: ChouketTokens['modes'];
export declare const spacing: ChouketTokens['space'];
export default tokens;
`;
await mkdir(new URL('./dist/', import.meta.url), {recursive:true});
await Promise.all([
  writeFile(new URL('./dist/tokens.css', import.meta.url),css),
  writeFile(new URL('./dist/tokens.js', import.meta.url),js),
  writeFile(new URL('./dist/tokens.d.ts', import.meta.url),declaration)
]);
console.log('Generated dist/tokens.css, tokens.js and tokens.d.ts');
