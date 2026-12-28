// 디자인시스템 tokens.json → app/tokens.css. 색은 OS의 밝기 설정과 data-theme을 모두 따른다.
import fs from 'node:fs';
const t = JSON.parse(fs.readFileSync('design/tokens.json', 'utf8'));
const ref = (v) => String(v).replace(/\{([\w-]+)\}/g, 'var(--$1)');
const light = [], dark = [];
for (const group of ['color', 'spacing', 'radius', 'shadow', 'size', 'borderWidth', 'zIndex'])
  for (const k of t[group].tokens) {
    const v = typeof k.value === 'object' ? k.value : { light: k.value };
    light.push(`--${k.name}:${ref(v.light)};`);
    if (v.dark) dark.push(`--${k.name}:${ref(v.dark)};`);
  }
const type = t.type.groups.filter((g) => !/PPT/.test(g.name)).flatMap((g) => g.styles).map((s) =>
  `.${s.name}{font-size:${s.fontSize};font-weight:${s.fontWeight};line-height:${s.lineHeight};letter-spacing:${s.letterSpacing}}`);
fs.writeFileSync('app/tokens.css', `/* scripts/build-tokens.mjs가 만든 파일. 직접 고치지 않는다. */
:root{color-scheme:light dark;${light.join('')}}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){${dark.join('')}}}
:root[data-theme=light]{color-scheme:light}
:root[data-theme=dark]{color-scheme:dark;${dark.join('')}}
${type.join('\n')}
`);
console.log('tokens', light.length, 'dark', dark.length, 'type', type.length);
