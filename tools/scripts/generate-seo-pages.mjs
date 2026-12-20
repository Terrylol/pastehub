import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const site = 'https://www.defu5.top';
const stamp = (() => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; })();

const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const ld = obj => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...obj }).replaceAll('<', '\\u003c')}</script>`;

const shell = readFileSync(resolve(dist, 'index.html'), 'utf8');
const assets = shell.match(/<script type="module"[^>]*><\/script>\s*<link rel="stylesheet"[^>]*>/);
if (!assets) throw new Error('dist/index.html: built asset tags not found (run vite build first)');
const assetTags = assets[0];

const toolsYml = Object.fromEntries(
  ['en', 'zh'].map(loc => [loc, YAML.parse(readFileSync(resolve(root, `locales/${loc}.yml`), 'utf8')).tools]),
);

function extractField(source, field) {
  const translated = source.match(new RegExp(`${field}:\\s*translate\\(\\s*['"]([^'"]+)['"]`));
  if (translated) return { key: translated[1] };
  const literal = source.match(new RegExp(`${field}:\\s*(['"])((?:\\\\.|(?!\\1).)*)\\1`, 's'));
  if (literal) return { literal: literal[2].replace(/\\(['"])/g, '$1') };
  return null;
}

function resolveField(loc, field, fieldName, dir) {
  if (field.key) {
    const key = field.key.split('.').slice(1, -1).join('.');
    const entry = toolsYml[loc][key];
    if (entry && entry[fieldName]) return String(entry[fieldName]);
  }
  const entry = toolsYml[loc][dir];
  if (field.literal && entry && entry[fieldName]) return String(entry[fieldName]);
  return null;
}

const dirs = readdirSync(resolve(root, 'src/tools')).filter(d => existsSync(resolve(root, `src/tools/${d}/index.ts`)));
const tools = dirs
  .map(dir => {
    const source = readFileSync(resolve(root, `src/tools/${dir}/index.ts`), 'utf8');
    const pathMatch = source.match(/path:\s*['"]([^'"]+)['"]/);
    const nameField = extractField(source, 'name');
    const descField = extractField(source, 'description');
    if (!pathMatch || !nameField || !descField) throw new Error(`Cannot read tool metadata: ${dir}`);
    const keywords = (source.match(/keywords:\s*\[([\s\S]*?)\]/)?.[1] ?? '')
      .split(',')
      .map(k => k.trim().replace(/^['"]|['"]$/g, ''))
      .filter(Boolean);
    const nameEn = resolveField('en', nameField, 'title', dir) ?? nameField.literal;
    const descEn = resolveField('en', descField, 'description', dir) ?? descField.literal;
    const nameZh = resolveField('zh', nameField, 'title', dir) ?? nameEn;
    const descZh = resolveField('zh', descField, 'description', dir) ?? descEn;
    if (!nameEn || !descEn) throw new Error(`Missing tool name/description: ${dir}`);
    return { dir, path: pathMatch[1], nameEn, descEn, nameZh, descZh, keywords };
  })
  .sort((a, b) => a.path.localeCompare(b.path));

const byPath = new Map(tools.map(t => [t.path, t]));
if (byPath.size !== tools.length) throw new Error('Duplicate tool paths');

const enUrl = (path = '/') => `${site}/tools${path === '/' ? '/' : path}`;
const zhUrl = path => `${site}/zh/tools${path}/`;

const FALLBACK_CSS = `.seo-fallback{max-width:780px;margin:0 auto;padding:24px 16px;color:#11213b;font:16px/1.7 system-ui,sans-serif}.seo-fallback a{color:#225fe1;text-decoration:none}.seo-fallback h1{font-size:clamp(28px,4vw,44px);line-height:1.2}.seo-fallback ul{padding-left:20px}.seo-fallback li{margin:6px 0}.seo-fallback .cta{display:inline-block;background:#225fe1;color:#fff;font-weight:600;padding:10px 18px;border-radius:10px}`;

function head({ lang, title, desc, url, alternates, schemas, fallbackCss = false }) {
  const alt = alternates.map(([tag, href]) => `<link rel="alternate" hreflang="${tag}" href="${href}" />`).join('\n    ');
  return `<!DOCTYPE html>
<html lang="${lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <link rel="canonical" href="${url}" />
    ${alt}
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" sizes="180x180" href="/icon-180.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
    <link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png" />
    <meta name="theme-color" content="#225fe1" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="PasteHub" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:image" content="${site}/share-clipboard.png" />
    <meta property="og:locale" content="${lang === 'zh-CN' ? 'zh_CN' : 'en_US'}" />
    <meta property="og:locale:alternate" content="${lang === 'zh-CN' ? 'en_US' : 'zh_CN'}" />
    <meta name="twitter:card" content="summary_large_image" />
    ${schemas.map(ld).join('\n    ')}
    ${fallbackCss ? `<style>${FALLBACK_CSS}</style>` : ''}
    ${assetTags}
  </head>
  <body>
    <div id="app">__APP__</div>
  </body>
</html>
`;
}

const toolsIndexTitle = 'Tools - PasteHub';
const toolsIndexDesc = `PasteHub Tools: ${tools.length} free developer tools that run in your browser — JSON formatter, timestamp converter, URL parser, Base64, hashing, regex tester and more.`;
const toolsIndexSchema = {
  '@type': 'CollectionPage',
  name: 'PasteHub Tools',
  description: toolsIndexDesc,
  url: enUrl('/'),
  inLanguage: 'en',
  isPartOf: { '@type': 'WebSite', name: 'PasteHub', url: `${site}/` },
  mainEntity: {
    '@type': 'ItemList',
    numberOfItems: tools.length,
    itemListElement: tools.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.nameEn, url: enUrl(t.path) })),
  },
};
const toolsIndexList = tools
  .map(t => `<li><a href="${enUrl(t.path)}">${esc(t.nameEn)}</a> — ${esc(t.descEn)}</li>`)
  .join('');
const toolsIndexFallback = `<main class="seo-fallback"><header><a href="/">PasteHub</a> · Tools</header><h1>Free developer tools</h1><p>${esc(toolsIndexDesc)}</p><p><a href="/zh/tools/">中文版工具箱</a></p><ul>${toolsIndexList}</ul></main>`;

writeFileSync(
  resolve(dist, 'index.html'),
  head({
    lang: 'en',
    title: toolsIndexTitle,
    desc: toolsIndexDesc,
    url: enUrl('/'),
    alternates: [['en', enUrl('/')], ['zh-CN', `${site}/zh/tools/`], ['x-default', enUrl('/')]],
    schemas: [toolsIndexSchema],
    fallbackCss: true,
  }).replace('__APP__', toolsIndexFallback),
);

for (const tool of tools) {
  const url = enUrl(tool.path);
  const altZh = zhUrl(tool.path);
  const title = `${tool.nameEn} - Tools | PasteHub`;
  const schema = {
    '@type': 'WebApplication',
    name: tool.nameEn,
    description: tool.descEn,
    url,
    inLanguage: 'en',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    keywords: tool.keywords.join(', '),
    isPartOf: { '@type': 'WebSite', name: 'PasteHub Tools', url: enUrl('/') },
    publisher: { '@type': 'Organization', name: 'PasteHub', url: `${site}/` },
  };
  const breadcrumb = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'PasteHub', item: `${site}/` },
      { '@type': 'ListItem', position: 2, name: 'Tools', item: enUrl('/') },
      { '@type': 'ListItem', position: 3, name: tool.nameEn, item: url },
    ],
  };
  const fallback = `<main class="seo-fallback"><nav><a href="/">PasteHub</a> · <a href="/tools/">Tools</a> · ${esc(tool.nameEn)}</nav><h1>${esc(tool.nameEn)}</h1><p>${esc(tool.descEn)}</p>${tool.keywords.length ? `<p>Keywords: ${esc(tool.keywords.join(', '))}</p>` : ''}<p>Runs locally in your browser.</p><p><a href="${altZh}">中文页面</a> · <a href="/tools/">All tools</a></p></main>`;
  const page = head({
    lang: 'en',
    title,
    desc: tool.descEn,
    url,
    alternates: [['en', url], ['zh-CN', altZh], ['x-default', url]],
    schemas: [schema, breadcrumb],
    fallbackCss: true,
  }).replace('__APP__', fallback);
  const dir = resolve(dist, `.${tool.path}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, 'index.html'), page);
}

writeFileSync(
  resolve(dist, 'seo-manifest.json'),
  JSON.stringify(
    {
      stamp,
      site,
      tools: tools.map(t => ({
        path: t.path,
        nameEn: t.nameEn,
        descEn: t.descEn,
        nameZh: t.nameZh,
        descZh: t.descZh,
        keywords: t.keywords,
      })),
    },
    null,
    2,
  ) + '\n',
);

console.log(`SEO pages generated: /tools/ + ${tools.length} tool pages (${stamp})`);
