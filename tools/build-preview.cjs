// Usage: node tools/build-preview.cjs <path to a standalone HTML file>
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = filename => fs.readFileSync(path.join(root,filename),'utf8');
const encode = data => JSON.stringify(data).replaceAll('<','\\u003c');
const pages = {};
const assets = {};
const scriptNames = new Set(['script.js','stats-counter.js']);

function connectLinks() {
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || link.hasAttribute('data-photo')) return;
    const href = link.getAttribute('href');
    if (/^(mailto:|tel:|https:)/.test(href)) return;
    event.preventDefault();
    if (href.startsWith('#')) {
      const section = document.getElementById(href.slice(1));
      section?.scrollIntoView();
      if (section?.hasAttribute('tabindex')) section.focus({ preventScroll: true });
    } else {
      parent.postMessage({ alperLink: href }, '*');
    }
  });
  document.querySelector('#contact-form')?.addEventListener('submit', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}

function renderPreview(pages,assets) {
  const frame = document.querySelector('iframe');
  const urls = new Map();
  function assetURL(src) {
    if (!urls.has(src)) {
      const { type, bytes } = assets[src];
      if (type.startsWith('font/')) return 'data:' + type + ';base64,' + bytes;
      const data = Uint8Array.from(atob(bytes), c => c.charCodeAt(0));
      urls.set(src, URL.createObjectURL(new Blob([data],{ type })));
    }
    return urls.get(src);
  }
  function render() {
    const route = location.hash.slice(1) || 'index.html';
    const [page,anchor] = route.split('#');
    const [filename,query] = page.split('?');
    let html = Object.hasOwn(pages,filename) ? pages[filename] : pages['index.html'];
    if (query === 'asunto=asesoria-tecnica') {
      html = html.replace('id="subject"','id="subject" value="Asesoría técnica"');
    }
    if (anchor && /^[a-z-]+$/.test(anchor)) {
      const scroll = 'document.fonts.ready.then(()=>document.getElementById("' + anchor + '")?.scrollIntoView())';
      html = html.replace('</body>', '<script>' + scroll + ';<\/script></body>');
    }
    frame.srcdoc = html.replace(/(?:images|fonts)\/[^"'<>\r\n]+?\.(?:png|jpg|svg|otf|mp4)/g, assetURL);
    document.title = (html.match(/<title>(.*?)<\/title>/)?.[1] || 'Alper Power Services') + ' · Vista previa';
  }
  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || typeof event.data?.alperLink !== 'string') return;
    const route = event.data.alperLink;
    if (!Object.hasOwn(pages,route.split(/[?#]/)[0])) return;
    if (location.hash === '#' + route) render();
    else location.hash = route;
  });
  window.addEventListener('hashchange',render);
  render();
}

const types = { '.jpg': 'image/jpeg', '.png':'image/png', '.svg':'image/svg+xml', '.otf':'font/otf', '.mp4':'video/mp4' };
for (const file of ['index.html','services.html','about.html','contact.html','privacy.html','terms.html']) {
  const scripts = [];
  let html = read(file).replace(/<script src="([^"?]+)(?:\?[^"]*)?"[^>]*><\/script>/g, (_,src) => {
    if (scriptNames.has(src)) scripts.push(read(src));
    else assert(src.startsWith('https://web3forms.com/'));
    return '';
  });
  html = html.replace(/<link rel="stylesheet" href="([^"?]+)(?:\?[^"]*)?"[^>]*>/g, (_,src) => '<style>'+read(src)+'</style>');
  html = html.replace(/ action="https:[^"]+" method="POST"/,'')
             .replace(/<input type="hidden" name="access_key"[^>]+>/,'')
             .replace('<div class="h-captcha" data-captcha="true"></div>',
               '<p role="note" class="offline-notice">Vista previa sin conexión. El envío de mensajes está desactivado.</p>')
             .replace('<button type="submit">Enviar mensaje',
               '<button type="submit" disabled style="opacity:.65;cursor:default">Enviar mensaje');
  const client = '('+connectLinks.toString()+')();\n'+scripts.join('\n;\n');
  html = html.replace('</body>', () => '<script>'+client+'</script></body>');
  for (const [src] of html.matchAll(/(?:images|fonts)\/[^"'<>\r\n]+?\.(?:png|jpg|svg|otf|mp4)/g)) {
    if (!assets[src]) {
      assets[src] = { type:types[path.extname(src)],bytes:fs.readFileSync(path.join(root,src)).toString('base64') };
    }
  }
  assert(!/name="access_key"|<script src=|<link rel="stylesheet"/.test(html));
  for (const [,code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(code);
  pages[file] = html;
}
assert(Object.keys(assets).length >= 37);
const license = read('fonts/OFL.txt').replace(/-{2,}/g,'');
const shell = '<!doctype html><html lang="es"><head><meta charset="utf-8">'+
  '<meta name="viewport" content="width=device-width, initial-scale=1">'+
  '<title>Alper Power Services · Vista previa</title>'+
  '<style>html,body{height:100%;margin:0;overflow:hidden;background:#0c1e33;color:white}iframe{display:block;position:absolute;inset:0;width:100%;height:100%;border:0}</style></head>'+
  '<body><noscript>Active JavaScript para ver el sitio.</noscript><iframe title="Alper Power Services"></iframe>'+
  '<!-- Inter\n'+license+' -->'+
  '<script>('+renderPreview.toString()+')('+encode(pages)+','+encode(assets)+');</script></body></html>';
assert.equal(shell.match(/<\/script>/gi).length,1);
if (!process.argv[2] || path.resolve(process.argv[2]).startsWith(root+path.sep)) {
  throw Error('Choose an HTML output path outside the website directory.');
}
fs.writeFileSync(process.argv[2],shell,{flag:'wx'});
console.log('Packed',Object.keys(pages).length,'pages and',Object.keys(assets).length,'assets.');

