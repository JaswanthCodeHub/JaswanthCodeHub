// Recheck the same estimator shipped to visitors before publishing any changes.
const fs = require('node:fs'), assert = require('node:assert/strict');
const page = fs.readFileSync('public/index.html','utf8');
const code = page.split('<script>\n').pop().split('</script>')[0];
new Function(code);
const model = code.slice(0, code.indexOf('const $=id=>'));
assert(model.includes('function estimate'));
assert(page.includes('const PRO=false,'));
assert(!page.includes('function projects()'));
assert(!page.includes('%%'));
const checks = fs.readFileSync('checks.js','utf8');
new Function(model + '\n' + checks)();
const address = (process.env.RENDER_EXTERNAL_URL || 'https://scopekite.onrender.com').replace(/\/+$/, '') + '/';
assert(/^https:\/\/[a-z0-9-]+\.onrender\.com\/$/.test(address));
for(const path of ['public/index.html','public/examples.html','public/sitemap.xml','public/robots.txt']){
  const file=fs.readFileSync(path,'utf8');
  fs.writeFileSync(path,file.replaceAll('https://scopekite.onrender.com/',address));
}
assert(fs.statSync('public/scopekite.jpg').size > 10000);
console.log('Free edition, pricing, scope swaps and public assets checked.');
