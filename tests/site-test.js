// Checks that the page, the offline list and the files on disk agree. Usage: node tests/site-test.js [folder]
const fs = require('fs'), path = require('path'), site = path.resolve(process.argv[2] || path.join(__dirname, '../site'));
const read = f => fs.readFileSync(path.join(site, f), 'utf8'), bare = f => f.split('?')[0];
const page = [...read('index.html').matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]);
const offline = new Function('self', read('sw.js') + ';return FILES;')({ addEventListener() { } }), out = [];
const disk = ['js', 'css'].flatMap(d => fs.readdirSync(path.join(site, d), { recursive: true }).map(f => d + '/' + f).filter(f => /\.(js|css)$/.test(f)));
for (const f of offline) if (f !== './' && !fs.existsSync(path.join(site, bare(f)))) out.push('sw.js lists a missing file: ' + f);
for (const f of page) { if (!fs.existsSync(path.join(site, bare(f)))) out.push('index.html loads a missing file: ' + f); if (!offline.includes(f)) out.push('not available offline: ' + f); }
for (const f of disk) if (!page.some(p => bare(p) === f)) out.push('never loaded: ' + f);
console.log(out.length ? out.join('\n') : `Site files: ok (${page.length} loaded, ${offline.length} offline)`); process.exit(out.length ? 1 : 0);
