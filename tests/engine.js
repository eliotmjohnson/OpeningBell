// Loads the market engine out of the shipped game: every js/engine file, in the order index.html loads them.
const fs = require('fs'), path = require('path'), site = path.join(__dirname, '../site');
const files = [...fs.readFileSync(path.join(site, 'index.html'), 'utf8').matchAll(/src="(js\/engine\/[^"?]+)/g)].map(m => m[1]);
const code = files.map(f => fs.readFileSync(path.join(site, f), 'utf8')).join('\n');
module.exports = names => new Function(code + `;return { ${names} };`)();
