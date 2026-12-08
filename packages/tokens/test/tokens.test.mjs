import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const root = new URL('../',import.meta.url);
const load=async path=>readFile(new URL(path,root),'utf8');
const data=JSON.parse(await load('source.json'));
function luminance(hex){
  const c=hex.replace('#','').match(/../g).map(h=>parseInt(h,16)/255)
    .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return c[0]*.2126+c[1]*.7152+c[2]*.0722;
}
function contrast(a,b) {
  const [l,h]=[luminance(a),luminance(b)].sort((x,y)=>x-y);
  return (h+.05)/(l+.05);
}
test('necessary tokens and dark mode exist',()=>{
  for(const mode of ['light','dark']){
    assert.ok(data.modes[mode]);
    for(const key of ['bg','surface','text','text-muted','heading','primary','primary-text','focus','border','danger']){
      assert.match(data.modes[mode][key],/^#[0-9a-f]{6}$/i);
    }
  }
});
test('essential contrast pairs meet AA normal text (4.5:1)',()=>{
  for(const [mode,t] of Object.entries(data.modes)){
    for(const [a,b] of [['text','bg'],['text','surface'],['text-muted','bg'],['heading','bg'],
      ['primary-text','primary'],['primary-text','primary-hover'],['secondary-text','secondary'],['danger','surface'],['on-showcase','showcase'],['on-accent','accent'],
      ['petrol-ink','bg'],['petrol-ink','surface-raised'],['accent-ink','bg'],['accent-ink','surface-raised']]){
      assert.ok(contrast(t[a],t[b])>=4.5,`${mode}: ${a}/${b} ${contrast(t[a],t[b]).toFixed(2)} < 4.5`);
    }
  }
});
test('generated artifacts reflect source tokens and dark theme',async()=>{
 const css=await load('dist/tokens.css');
 const js=await load('dist/tokens.js');
 assert.match(css,/:root\[data-theme="dark"\]/);
 assert.match(css,/prefers-color-scheme: dark/);
 assert.match(css,/--ck-radius-organic:/);
 assert.match(js,/Custom applications and websites/);
 assert.match(css,/--ck-font-serif: Newsreader/);
 assert.ok(css.includes(data.modes.dark.primary));
});
test('application roles resolve to readable foreground and surface pairs', async () => {
  const role = name => data.roles[name].match(/^var\(--ck-(.+)\)$/)[1];
  for (const [mode, values] of Object.entries(data.modes)) {
    for (const [foreground, background] of [
      ['on-accent-current', role('accent-current')],
      ...['status-success', 'status-warning', 'status-danger', 'status-accent']
        .flatMap(status => ['bg', 'surface-raised'].map(surface => [status, surface])),
    ]) {
      assert.ok(contrast(values[role(foreground)], values[background]) >= 4.5,
        `${mode}: ${foreground}/${background}`);
    }
  }
  const css = await load('dist/tokens.css');
  for (const [key, value] of Object.entries(data.roles)) assert.ok(css.includes(`--ck-${key}: ${value};`));
});

test('switch thumb and track remain distinguishable in both modes', () => {
  for (const [mode, values] of Object.entries(data.modes)) {
    for (const [a,b] of [
      ['surface-raised', 'border-strong'],
      ['on-showcase', 'showcase'],
      ...['bg', 'surface', 'surface-soft', 'surface-raised'].map(surface => ['border-strong', surface]),
    ]) {
      assert.ok(contrast(values[a], values[b]) >= 3, `${mode}: ${a}/${b} needs 3:1 contrast`);
    }
  }
});
