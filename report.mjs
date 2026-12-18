export function render(result) {
  const data=JSON.stringify(result).replaceAll('<','\\u003c')
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>Pairtrail • Git review</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f5ee;color:#172f28;font:16px system-ui}
main{max-width:1060px;padding:4vw;margin:auto}header,section,footer,nav{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
header{border-bottom:1px solid #cdd4c9;padding-bottom:22px}b{font-size:24px;letter-spacing:-1px}
small,footer,nav{font:13px monospace}h1{font-size:clamp(36px,6vw,68px);line-height:1.04;letter-spacing:-.055em;margin:46px 0 14px}
p{line-height:1.6;color:#456259}section{margin:34px 0 16px}
input,select,button{font:inherit;color:inherit;background:white;border:1px solid #bdcbbc;border-radius:9px;padding:12px}
input{flex:1;min-width:180px}button{cursor:pointer}button:disabled{opacity:.4}
article{border:1px solid #ccd3c8;border-radius:16px;overflow:hidden;background:white}
.row{display:grid;grid-template-columns:1fr 24px 1fr 25%;gap:12px;align-items:center;padding:20px;border-bottom:1px solid #e1e6df;font:14px monospace;overflow-wrap:anywhere;white-space:pre-wrap}
.row:last-child{border:0}.head{background:#163e34;color:white;font:12px system-ui;letter-spacing:.08em}
meter{width:100%;display:block;height:12px;accent-color:#128564}meter::-webkit-meter-optimum-value{background:#16855e}
nav,footer{margin-top:20px}footer{margin-top:50px;color:#53665a}
@media(max-width:640px){.row{grid-template-columns:1fr 15px 1fr;padding:14px;gap:6px}.row>:last-child{grid-column:1/-1}.head>:last-child{display:none}}
</style>
<main><header><b>⤳ Pairtrail</b><small id="mode"></small></header>
<h1>What changes together?</h1>
<p id="summary"></p><p id="focus"></p>
<section><input type="search" id="search" aria-label="Filter by path" placeholder="Filter by file or directory…">
<select id="sort" aria-label="Sort pairs"><option>Highest percentage</option><option>Most shared commits</option></select></section>
<article><div class="row head"><span>WHEN THIS CHANGED</span><span>→</span><span>SO DID THIS</span><span>SHARED / FIRST FILE</span></div>
<div id="pairs"></div></article>
<nav><button id="prev">Previous</button><span aria-live="polite" id="count"></span><button id="next">Next</button></nav>
<p>Read each row left to right. A score of 80% means the second file changed in 8 out of 10 commits touching the first. Check the sample size before acting.</p>
<footer><span>PAIRTRAIL / 0.1.0</span><span>Offline report · Contains file paths</span></footer></main>
<script>
const data=${data}
const el=id=>document.getElementById(id)
el('mode').textContent=data.mode+' / '+data.used+' commits'
el('summary').textContent=data.files+' files · Minimum '+data.min+' shared commits · '+data.skipped+' large commits skipped'
el('focus').textContent=data.focus?'Reviewing '+data.focus.join(', '):'Each pair appears once, with the less frequently changed file first.'
let page=0
function draw(){
  const q=el('search').value.toLowerCase()
  const rows=data.rows.filter(r=>[r.a,r.b].some(path=>path.toLowerCase().includes(q)))
  if(el('sort').selectedIndex)rows.sort((a,b)=>b.shared-a.shared)
  const start=page*12, list=el('pairs')
  list.replaceChildren()
  for(const r of rows.slice(start,start+12)){
    const row=document.createElement('div')
    row.className='row'
    for(const value of [r.a,'→',r.b,Math.round(100*r.rate)+'% · '+r.shared+'/'+r.total]){
      const cell=document.createElement('span')
      cell.textContent=value
      row.append(cell)
    }
    const bar=document.createElement('meter')
    bar.value=r.rate
    bar.setAttribute('aria-label','Co-change rate')
    row.lastChild.append(bar)
    list.append(row)
  }
  el('count').textContent=rows.length?(start+1)+'–'+Math.min(start+12,rows.length)+' of '+rows.length:'No matching pairs'
  el('prev').disabled=!page
  el('next').disabled=start+12>=rows.length
}
el('search').oninput=el('sort').onchange=()=>{page=0;draw()}
el('prev').onclick=()=>{page--;draw()}
el('next').onclick=()=>{page++;draw()}
draw()
</script></html>`
}
