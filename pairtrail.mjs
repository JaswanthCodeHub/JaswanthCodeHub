#!/usr/bin/env node
import {execFileSync} from 'node:child_process'
import {writeFileSync,realpathSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {render} from './report.mjs'

const help = `Pairtrail 0.1.0 • Find files that usually change together
Usage: node pairtrail.mjs [repository] [options]
  --staged       Review companions missing from the index
  --file PATH    Explore a repository-relative path (forward slashes)
  --limit N      Recent non-merge commits (default 500, max 5000)
  --min N        Minimum shared commits (default 3)
  --html PATH    Create an offline report at a new path
  --json         Print structured results
  --demo         Explore a synthetic shopping cart project
  --help         Show this guide`

export function history(raw) {
  return raw.split(/(?:^|(?<=\0))\0[0-9a-f]{40}(?:[0-9a-f]{24})?\0\n?/).slice(1)
    .map(row => row.split('\0').filter(Boolean))
}

export function analyze(commits, min=3, focus=null) {
  const counts=new Map(), links=new Map()
  let used=0, skipped=0
  for(const change of commits) {
    const files=[...new Set(change)].sort()
    if(files.length>40) { skipped++; continue }
    if(!files.length) continue
    used++
    for(const [i,a] of files.entries()) {
      counts.set(a,(counts.get(a)||0)+1)
      for(const b of files.slice(i+1)) {
        if(focus && focus.has(a)===focus.has(b)) continue
        if(links.size>=500000) throw Error('Too many distinct pairs. Reduce --limit or use --file.')
        const key=a+'\0'+b
        links.set(key,(links.get(key)||0)+1)
      }
    }
  }
  const rows=[]
  for(const [key,shared] of links) {
    if(shared<min) continue
    let [a,b]=key.split('\0')
    if(focus ? focus.has(b) : counts.get(b)<counts.get(a)) [a,b]=[b,a]
    rows.push({a,b,shared,total:counts.get(a),other:counts.get(b),rate:shared/counts.get(a)})
  }
  rows.sort((x,y)=>y.rate-x.rate || y.shared-x.shared || x.a.localeCompare(y.a) || x.b.localeCompare(y.b))
  return {used,skipped,files:counts.size,min,focus:focus?[...focus]:null,rows}
}

function demo() {
  const a='src/cart.ts', b='tests/cart.spec.ts', c='src/tax.ts', d='docs/checkout.md'
  return Array.from({length:24},(_,i)=>[
    i<12 && a,i<11 && b,i%2===0 && c,i%3===0 && d,
    i>=12 && 'ui/receipt.tsx',i>=14 && 'ui/receipt.css',
    i%4===0 && 'api/orders.ts'
  ].filter(Boolean))
}

function positive(value,max=5000) {
  if(!/^[1-9]\d*$/.test(value)||Number(value)>max) throw Error('Expected an integer from 1 to '+max)
  return Number(value)
}

export function run(args) {
  const {values:v,positionals:p}=parseArgs({args,allowPositionals:true,options:{
    ...Object.fromEntries(['help','demo','json','staged'].map(k=>[k,{type:'boolean'}])),
    ...Object.fromEntries(['file','html','min','limit'].map(k=>[k,{type:'string'}]))
  }})
  if(v.help) return console.log(help)
  if(p.length>1 || (v.staged && (v.demo||v.file!==undefined)) || (v.demo && p.length) || v.file==='')
    throw Error('Invalid option combination. See --help')
  const limit=positive(v.limit??'500'), min=positive(v.min??'3')
  const git=(...args)=>execFileSync('git',['-C',p[0]??'.',...args],
    {encoding:'utf8',maxBuffer:64*1024*1024,stdio:['ignore','pipe','pipe']})
  const focus=v.staged ? new Set(git('diff','--cached','--name-only','--no-renames','-z','--').split('\0').filter(Boolean))
    : v.file ? new Set([v.file]) : null
  if(focus?.size===0) throw Error('No staged changes. Stage a file first or omit --staged.')
  const commits=v.demo ? demo().slice(0,limit) : history(git('log','--no-merges','--no-renames',
    '--no-show-signature','--format=%x00%H','--name-only','-z','-n',String(limit),'HEAD','--'))
  const result={...analyze(commits,min,focus),mode:v.demo?'Demo':v.staged?'Staged review':v.file?'File review':'Repository'}
  if(v.html) writeFileSync(v.html,render(result),{flag:'wx'})
  if(v.json) return console.log(JSON.stringify(result,null,2))
  console.log('Pairtrail / %s / %d commits / %d files / %d large commits skipped',result.mode,result.used,result.files,result.skipped)
  for(const r of result.rows.slice(0,15)) console.log('%s%%  %s/%s  %s → %s',
    Math.round(100*r.rate),r.shared,r.total,JSON.stringify(r.a),JSON.stringify(r.b))
  if(!result.rows.length) console.log('No matching pairs. Check the path and history, or lower --min.')
  if(result.rows.length>15) console.log('Top 15 shown. Use --json or --html for all results.')
}

if(process.argv[1] && realpathSync(process.argv[1])===fileURLToPath(import.meta.url)) {
  try { run(process.argv.slice(2)) }
  catch(e) { console.error('Pairtrail:',e.code==='EEXIST'?'Report exists. Choose a new filename.':e.message); process.exitCode=1 }
}
