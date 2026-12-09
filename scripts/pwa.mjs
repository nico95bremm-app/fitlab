// Macht aus dem Web-Export eine installierbare App für GitHub Pages.
// Aufruf: node scripts/pwa.mjs <Export-Ordner> <Unterpfad, z. B. /fitlab>
import fs from 'node:fs';
import path from 'node:path';

const [dir, baseArg = '/fitlab'] = process.argv.slice(2);
const base = baseArg.replace(/\/$/, '') + '/';
const preview = process.env.EXPO_PUBLIC_FITLAB_PREVIEW === '1';
const appName = preview ? 'FitLab Vorschau' : 'FitLab';
const indexPath = path.join(dir, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

// GitHub Pages ignoriert Ordner, die mit _ beginnen (ohne .nojekyll bliebe die Seite schwarz).
// Darum _expo in app umbenennen.
if (fs.existsSync(path.join(dir, '_expo'))) {
  fs.rmSync(path.join(dir, 'app'), { recursive: true, force: true });
  fs.renameSync(path.join(dir, '_expo'), path.join(dir, 'app'));
  html = html.split(base + '_expo/').join(base + 'app/');
}

const manifest = {
  name: appName,
  short_name: preview ? 'Vorschau' : 'FitLab',
  description: 'Training, Körperwerte und Wissen fürs Gym',
  lang: 'de',
  start_url: base,
  scope: base,
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#0A0C0F',
  theme_color: '#0A0C0F',
  icons: [
    { src: base + 'icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: base + 'icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: base + 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
fs.writeFileSync(path.join(dir, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));

const head = `
    <link rel="manifest" href="${base}manifest.webmanifest" />
    <link rel="apple-touch-icon" href="${base}apple-touch-icon.png" />
    <meta name="theme-color" content="#0A0C0F" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="${appName}" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black" />
    <style>html,body{background:#0A0C0F;overscroll-behavior:none}</style>
    <script>if('serviceWorker' in navigator){addEventListener('load',function(){navigator.serviceWorker.register('${base}sw.js',{scope:'${base}'})})}</script>
`;
html = html.replace(/<title>[^<]*<\/title>/, `<title>${appName}</title>`);
html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />');
if (!html.includes('manifest.webmanifest')) html = html.replace('</head>', head + '</head>');
fs.writeFileSync(indexPath, html);

// GitHub Pages: Unterseiten (z. B. /fitlab/progress) beim Neuladen auf die App leiten
fs.writeFileSync(path.join(dir, '404.html'), html);
// GitHub Pages würde sonst den Ordner _expo ignorieren
fs.writeFileSync(path.join(dir, '.nojekyll'), '');
// Neue Version = neuer Offline-Speicher
// und alle Dateien gleich beim Installieren speichern, damit die App offline startet
const list = (d, rel = '') =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? list(path.join(d, e.name), rel + e.name + '/') : [rel + e.name],
  );
const precache = list(dir).filter((f) => !/^(404\.html|index\.html|sw\.js|\.nojekyll|metadata\.json|news\.json)$/.test(f) && !/(FontAwesome|Material|Feather|Zocial|EvilIcons|Octicons|Fontisto|Entypo|Foundation|SimpleLineIcons|AntDesign)/.test(f));
const swPath = path.join(dir, 'sw.js');
fs.writeFileSync(
  swPath,
  fs.readFileSync(swPath, 'utf8').replace('__BUILD__', Date.now().toString(36)).replace('[/*FILES*/]', JSON.stringify(precache)),
);

const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
console.log(`Fertig: ${count(dir)} Dateien in ${dir} (Unterpfad ${base})`);
