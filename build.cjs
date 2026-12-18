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
for(const path of ['public/index.html','public/examples.html','public/studio.html','public/scope-creep.html','public/sitemap.xml','public/robots.txt']){
  const file=fs.readFileSync(path,'utf8');
  fs.writeFileSync(path,file.replaceAll('https://scopekite.onrender.com/',address));
}
assert(fs.statSync('public/scopekite.jpg').size > 10000);
console.log('Free edition, pricing, scope swaps and public assets checked.');

if(process.env.RENDER_EXTERNAL_URL && address==='https://scopekite.onrender.com/'){
  // Verify the existing public release during the next build. Only public, non-customer data is requested.
  const smoke = async (path,marker) => {
    const res = await fetch(new URL(path,address),{signal:AbortSignal.timeout(12000),redirect:'error'});
    const ok = res.ok && (await res.text()).includes(marker);
    console.log('PUBLIC_CHECK',path || '/',res.status,ok?'matched':'missing');
    return ok;
  };
  Promise.all([smoke('', 'ScopeKite'),smoke('examples.html','Four ways to quote')])
    .catch(e=>console.log('PUBLIC_CHECK unavailable',e.name));
}
