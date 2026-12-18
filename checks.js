function check(v,msg){if(!v)throw Error('Test failure: '+msg);}
function bad(f){try{f()}catch(e){return true}return false}
const basic={project:'Luma 🪁',request:'Add a portal',hours:'8',rate:'90',currency:'USD',capacity:'6',costs:'0',swap:true,credit:'4',swapName:'Intro'};
const calc=d=>estimate({...basic,...d});
const p=calc({});check(p.amount===72000&&p.days===2&&p.swapAmount===36000&&p.swapDays===1,'base');
check(calc({hours:'4',costs:'12.79'}).swapAmount===1279&&calc({hours:'4'}).swapDays===0,'fixed cost');
check(calc({hours:'4.25',rate:'22.50',costs:'0.01'}).amount===9564,'rounding');
check(calc({hours:'6'}).days===1&&calc({hours:'6.01'}).days===2,'round days');
check(!('rate' in p)&&!('hours' in p)&&!('capacity' in p)&&!('credit' in p),'internal fields');
check(options(calc({swap:false,credit:''})).length===2,'no swap');
check(estimate({...basic,capacity:'0.10',hours:'4.10'}).days===41,'precision');
for(let change of [{credit:12},{rate:0},{hours:NaN},{hours:'1.001'},{costs:'-1'},{capacity:25},{capacity:0},{project:' '},{request:''},{currency:'unknown'},{brand:'ABC',accent:'url(test)'},{credit:''},{hours:'100001'},{costs:'NaN'},{request:'x'.repeat(431)}])check(bad(()=>calc(change)),'reject '+JSON.stringify(change));
for(let change of [{amount:-1},{days:0},{v:2},{swapDays:99},{currency:'__proto__'},{swapName:' '},{brand:'Foo',accent:'#fff'}])check(bad(()=>validPacket({...p,...change})),'tampered '+JSON.stringify(change));
for(let cur of Object.keys(units))check(fee(calc({currency:cur})).length>0,'format '+cur);
for(let t of TEMPLATES)check(calc({project:t[0],request:t[1],hours:t[2],swapName:t[3],credit:t[4]}).amount>0,'template '+t[0]);