import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {analyze,history} from './pairtrail.mjs'
import {render} from './report.mjs'

const cli=(...args)=>execFileSync(process.execPath,[fileURLToPath(new URL('./pairtrail.mjs',import.meta.url)),...args],{encoding:'utf8',stdio:'pipe'})
const input=[['a','b'],['a','b'],['b'],['a','c'],['a']]
test('directional rate includes solo changes',()=>{
  const [row]=analyze(input,2,new Set(['a'])).rows
  assert.deepEqual(row,{a:'a',b:'b',shared:2,total:4,other:3,rate:.5})
  assert.equal(analyze(input,2).rows[0].rate,2/3)
})
test('already staged companions are excluded',()=>{
  assert.equal(analyze(input,2,new Set(['a','b'])).rows.length,0)
})
test('large changes are excluded from both counts',()=>{
  const r=analyze([...input,Array.from({length:41},(_,i)=>String(i))],3)
  assert.deepEqual([r.used,r.skipped,r.files,r.rows.length],[5,1,3,0])
})
test('NUL format supports hash-like paths, Unicode and newlines',()=>{
  const h='a'.repeat(40)
  assert.deepEqual(history('\0'+h+'\0\n🙂\nx\0'+h+'\0\0'+h+'\0\n\nb\0'),[['🙂\nx',h],['\nb']])
})
test('report safely embeds paths',()=>{
  const html=render(analyze([['</script><script>alert(1)','b']],1))
  assert.equal(html.match(/<script>/g).length,1)
  new Function(html.split('<script>')[1].split('</script>')[0])
})
test('demo output is reproducible',()=>{
  const r=JSON.parse(cli('--demo','--json','--file','src/cart.ts'))
  assert.deepEqual([r.used,r.rows[0].shared,r.rows[0].total],[24,11,12])
})
test('rejects unsupported limits and combinations',()=>{
  assert.throws(()=>cli('--limit','0','--demo'))
  assert.throws(()=>cli('--staged','--demo'))
})
test('real Git repository, staged changes and exclusive report creation',t=>{
  const dir=mkdtempSync(join(tmpdir(),'pairtrail-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const git=(...args)=>execFileSync('git',['-C',dir,'-c','user.name=Test','-c','user.email=test@example.invalid','-c','commit.gpgsign=false',...args],{stdio:'pipe'})
  git('init')
  const paths=['one file','two','three']
  for(let i=0;i<3;i++){
    for(const p of paths) writeFileSync(join(dir,p),String(i))
    git('add','.')
    git('commit','-m','sample')
  }
  assert.throws(()=>cli(dir,'--staged'))
  for(const p of paths.slice(0,2)) writeFileSync(join(dir,p),'changed')
  git('add','.')
  const file=join(dir,'report.html')
  const r=JSON.parse(cli(dir,'--staged','--json','--html',file))
  assert.deepEqual(r.rows.map(x=>x.b),['three','three'])
  assert.equal(r.rows[0].shared,3)
  assert.match(readFileSync(file,'utf8'),/one file/)
  assert.throws(()=>cli(dir,'--html',file))
})
