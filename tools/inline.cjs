#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.resolve(process.argv[2] || 'lanternloop.html');
if (!/\.html$/i.test(output)) throw new Error('Choose a new output file ending in .html');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
let styles = 0;
const scripts = [];
const document = read('index.html')
  .replace(/<link rel="stylesheet" href="(src\/[a-z]+\.css)">/g, (_, file) => {
    styles++;
    return '<style>\n' + read(file) + '\n</style>';
  })
  .replace(/<script defer src="(src\/[a-z]+\.js)"><\/script>/g, (_, file) => {
    scripts.push('<script>\n' + read(file).replace(/<\/script/gi, '<\\/script') + '\n</script>');
    return '';
  })
  .replace('</body>', () => scripts.join('\n') + '\n<!--\n' + read('LICENSE') + '-->\n</body>');
if (styles !== 1 || scripts.length !== 6 || /(?:href|src)="src\//.test(document)) {
  throw new Error('Asset inventory changed. Check inline.cjs before distributing.');
}
fs.writeFileSync(output, document, { flag: 'wx', encoding: 'utf8' });
console.log('Built', output, '(' + Buffer.byteLength(document) + ' bytes)');
