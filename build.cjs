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
  const probe = async (path,needle) => {
    const res=await fetch(new URL(path,address),{redirect:'error',signal:AbortSignal.timeout(12000)});
    const text=await res.text(),ok=res.ok && text.includes(needle);
    console.log('PUBLIC_CHECK',path.endsWith('.txt')?'verification file':(path||'/'),res.status,ok?'matched':'missing');
    if(!ok)throw new Error('Site check failed');
    return text;
  };
  async function launch(){
    const pages=[['','ScopeKite'],['examples.html','Four ways to quote'],['studio.html','ScopeKite Studio'],['scope-creep.html','Free scope creep calculator']];
    const checks=await Promise.all(pages.map(([p,n])=>probe(p,n)));
    if(checks[0].includes('name="scopekite-release"'))return;
    // One launch notification for these four public pages after their first deployment.
    // No visitor information, drafts, query strings or user-supplied URLs are submitted.
    const key='7c3d98e126b4410fb06c412e03fccee5';
    const manifest=await probe('sitemap.xml','studio.html');
    const proof=await probe(key+'.txt',key);
    if(proof.trim()!==key || !pages.every(([path])=>manifest.includes('<loc>'+address+path+'</loc>')))throw Error('Release metadata mismatch');
    const payload={host:new URL(address).hostname,key,keyLocation:address+key+'.txt',urlList:pages.map(([path])=>address+path)};
    const result=await fetch('https://api.indexnow.org/indexnow',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
    console.log('INDEX_NOTICE',result.status,'URLs',payload.urlList.length);
  }
  launch().catch(e=>console.log('PUBLIC_CHECK or INDEX_NOTICE skipped',e.name,e.message.slice(0,90)));
}
