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


assert(fs.statSync('public/demo.mp4').size>100000);

// Supply only a verified, reusable ScopeKite Studio public checkout URL.
// No private payment credentials are used by this static project.
function setCheckout(link,main,offer){
  if(!link)return {main,offer};
  const url=new URL(link);
  const hosts=new Set(['buy.stripe.com','pages.razorpay.com']);
  if(url.protocol!=='https:'||!hosts.has(url.hostname)||url.username||url.password||url.port||url.hash||url.search||
    !/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\/?$/.test(url.pathname)||/test_|sandbox|demo-checkout/i.test(url.pathname)){
     throw Error('Use a public Stripe or Razorpay live checkout without credentials or parameters.');
  }
  assert(main.includes('CHECKOUT=""'));
  main=main.replace('CHECKOUT=""','CHECKOUT='+JSON.stringify(url.href));
  offer=offer.replace(/id="order" href="mailto:[^"]+">Request an invoice<\/a>/,'id="order" href="'+url.href+'" rel="noopener noreferrer">Buy Studio · US$29</a>')
    .replace('Opens your email app. No payment is taken here.','Pay on the provider’s checkout. Delivery follows verified payment.')
    .replace('Request the invoice by email. Confirm the amount and payment method before paying.','Confirm the amount and merchant on the hosted payment page before paying.');
  assert(offer.includes('id="order" href="'+url.href+'"'));
  return {main,offer};
}
const testMain='CHECKOUT=""',testOffer='<a id="order" href="mailto:example">Request an invoice</a>';
assert.equal(setCheckout('',testMain,testOffer).offer,testOffer);
for(const bad of ['http://buy.stripe.com/abc','https://buy.stripe.com/test_123','https://bad.example/abc','https://buy.stripe.com:8080/demo','https://buy.stripe.com@bad.example/x','https://pages.razorpay.com/x?token=q','https://buy.stripe.com/']){
  assert.throws(()=>setCheckout(bad,testMain,testOffer));
}
for(const u of ['https://buy.stripe.com/SampleForUnitTest','https://pages.razorpay.com/SampleForUnitTest']){
  const result=setCheckout(u,testMain,testOffer);assert(result.main.includes(u)&&result.offer.includes(u));
}
const configuration=(process.env.SCOPEKITE_CHECKOUT_URL||'').trim();
if(configuration){
  const main=fs.readFileSync('public/index.html','utf8'),offer=fs.readFileSync('public/studio.html','utf8');
  const output=setCheckout(configuration,main,offer);
  fs.writeFileSync('public/index.html',output.main);fs.writeFileSync('public/studio.html',output.offer);
}

if(process.env.RENDER_EXTERNAL_URL && address==='https://scopekite.onrender.com/'){
    // The current public release stays available during deployment of new changes.
    // Log mismatches for review without preventing a build from repairing the old version.
    const paths=[['','ScopeKite'],['examples.html','Four ways to quote'],['studio.html','ScopeKite Studio'],['scope-creep.html','Free scope creep calculator']];
    Promise.all(paths.map(async ([path,marker])=>{
      const response=await fetch(new URL(path,address),{signal:AbortSignal.timeout(10000),redirect:'error'});
      const matched=response.ok && (await response.text()).includes(marker);
      console.log('PUBLIC_CHECK',path || '/',response.status,matched?'matched':'missing');
    })).catch(e=>console.log('PUBLIC_CHECK unavailable',e.name));
}
