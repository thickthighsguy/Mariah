// Bump the matching revision headers in site/{index.html,styles.css,script.js}
// together for each release. Run "node build-loader.mjs" to refresh the offline copy.
import { readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';

const site = new URL('site/', import.meta.url);
const read = path => readFileSync(new URL(path, site), 'utf8');
const snapshot = [read('index.html'), read('styles.css'), read('script.js')];
const revisions = snapshot.map(source => Number(source.slice(0, 96).match(/Mariah revision (\d+)/)?.[1]));
if (!revisions[0] || !revisions.every(n => n === revisions[0])) throw Error('Mismatched site revisions');
const mime = {
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg',
  '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ogg': 'audio/ogg',
};
const paths = [
  ...Array.from(snapshot[1].matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi), m => m[1]),
  ...Array.from(snapshot[0].matchAll(/<(?:img|source|audio)\b[^>]*?\bsrc=["']([^"']+)["']/gi), m => m[1]),
];
// Embed the actual links up front, so the icon works before the update check
// and when the file is opened offline. Reuse the same bytes for the artwork.
const icons = new Map();
const iconLinks = snapshot[0].match(/<link rel="(?:icon|apple-touch-icon)"[^>]*>/g)
  .map(tag => tag.replace(/href="(icons\/[\w-]+\.png)"/, (_, path) => {
    const uri = 'data:image/png;base64,' + readFileSync(new URL(path, site), 'base64');
    icons.set(path, uri);
    return `data-asset="${path}" href="${uri}"`;
  })).join('\n');
const files = {};
for (const path of new Set(paths)) {
  if (icons.has(path) || path.startsWith('#') || path.startsWith('data:')) continue;
  const file = new URL(path, site);
  const type = mime[extname(file.pathname)];
  if (!type || !file.href.startsWith(new URL('../', site).href)) throw Error('Unsupported asset ' + path);
  files[path] = 'data:' + type + ';base64,' + readFileSync(file, 'base64');
}

// This function is copied verbatim into the downloadable HTML file.
async function openGift(embedded, files, includedRevision) {
  const root = 'https://raw.githubusercontent.com/thickthighsguy/Mariah/main/site/';
  const filesByURL = new Map(Object.entries(files).map(([name, uri]) => [new URL(name, root).href, uri]));
  for (const link of document.head.querySelectorAll('link[data-asset]')) {
    filesByURL.set(new URL(link.dataset.asset, root).href, link.href);
  }
  document.getElementById('openingSeal').src = document.querySelector('link[rel="apple-touch-icon"]').href;
  const skin = document.querySelector('#skin');
  const font = Object.keys(files).find(name => /400.*\.woff/.test(name));
  const cloth = Object.keys(files).find(name => name.includes('flax'));
  if (font) skin.textContent += '@font-face{font-family:Ink;src:url("' + files[font] + '")}';
  if (cloth) skin.textContent += '#opening{background-image:url("' + files[cloth] + '")}';

  async function latest() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const stamp = Date.now();
    try {
      const sources = await Promise.all(['index.html', 'styles.css', 'script.js'].map(async name => {
        const response = await fetch(root + name + '?v=' + stamp, {
          signal: controller.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
        });
        if (!response.ok) throw Error('Unavailable ' + name);
        return response.text();
      }));
      // Never replace a download with an older or partially cached release.
      const versions = sources.map(source => Number(source.slice(0, 96).match(/Mariah revision (\d+)/)?.[1]));
      if (!versions.every(n => n === versions[0] && n >= includedRevision)) {
        throw Error('Outdated or inconsistent online copy');
      }
      return sources;
    } finally {
      clearTimeout(timer);
      controller.abort();
    }
  }

  function mount([html, css, js]) {
    const page = new DOMParser().parseFromString(html, 'text/html');
    const data = JSON.parse(page.getElementById('writings').textContent);
    const parts = data.book?.parts;
    if (!page.getElementById('app') || !Array.isArray(parts) || !parts.length ||
        !parts.every(part => Array.isArray(part.chapters) && part.chapters.length &&
          part.chapters.every(chapter => typeof chapter.text === 'string')) ||
        !Array.isArray(data.letters) || !data.letters.every(letter => typeof letter.description === 'string') ||
        !css.includes('{') || !js.trim() || /^\s*</.test(css) || /^\s*</.test(js)) {
      throw Error('Incomplete update');
    }

    // Existing artwork and audio are local. Renamed assets resolve to the repository.
    function asset(name) {
      if (/^(#|data:|blob:)/.test(name)) return name;
      const url = new URL(name, root).href;
      return filesByURL.get(url) || url;
    }
    for (const media of page.body.querySelectorAll('audio[src], img[src], source[src]')) {
      media.setAttribute('src', asset(media.getAttribute('src')));
    }
    skin.textContent = css.replace(/url\(\s*["']?([^"')]+)["']?\s*\)/gi,
      (_, path) => 'url("' + asset(path.trim()) + '")');
    document.title = page.title || 'For Mariah';
    document.body.replaceWith(page.body);

    // Classic inline scripts run synchronously. Retry locally on a broken live script.
    let failure;
    const onError = event => { failure = event.error || Error(event.message); };
    window.addEventListener('error', onError);
    try {
      const script = document.createElement('script');
      script.textContent = js;
      document.body.append(script);
    } finally {
      window.removeEventListener('error', onError);
    }
    if (failure) throw failure;
  }

  // Only pick a version at startup. A delayed response cannot reset the reader.
  if (navigator.onLine !== false) {
    try {
      mount(await latest());
      return;
    } catch (error) {
      console.info('Opening the included copy of For Mariah.', error.message);
    }
  }
  mount(embedded);
}

const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const loader = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#ead0a2">
${iconLinks}
<title>For Mariah</title>
<style id="skin">
body { margin:0 }
#opening { min-height:100vh; min-height:100dvh; display:grid; place-content:center; text-align:center;
  font:clamp(40px,10vw,70px)/1.1 Ink,"Segoe Print",cursive; color:#3b281d; background:#efd3a0 center/cover }
#openingSeal { width:1.15em; height:1.15em; margin:0 auto .25em; transform:rotate(-7deg); filter:drop-shadow(1px 3px 2px #54220e63) }
#opening noscript { font:18px Georgia,serif; max-width:25ch; margin:1em auto }
</style>
</head>
<body>
<main id="opening" role="status"><img id="openingSeal" alt="">For Mariah
<noscript>Open this file in a browser with JavaScript enabled.</noscript></main>
<script>
(${openGift})(${json(snapshot)},${json(files)},${revisions[0]});
</script>
<!-- Caveat font licence
${read('OFL.txt')}
-->
</body>
</html>
`;
writeFileSync(new URL('loader.html', import.meta.url), loader);
console.log('Built loader.html with', Object.keys(files).length, 'media files and fonts,', Buffer.byteLength(loader), 'bytes.');
