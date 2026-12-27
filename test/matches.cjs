let seed=42; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const fs=require('fs'),els={},document={getElementById:id=>!ids.has(id)?null:els[id]??={children:[{},{},{}],style:{},selectedIndex:1,checked:true}},q=[],requestAnimationFrame=f=>q.push(f)
const ids=new Set([...fs.readFileSync('index.html','utf8').matchAll(/\bid="?([\w-]+)/g)].map(x=>x[1]))
eval(fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]+`
let stats=[0,0,0,0],passes=0,cover=0,rounds=0
for(role=0;role<2;role++)for(let lv=0;lv<3;lv++)for(let game=0;game<3;game++){
$('level').selectedIndex=lv;reset();let n=0
while(phase!=='end'){
setView(n%2);if(n++>500)throw Error('stall')
let pass=role===1&&h>=2&&rand()<.5&&phase==='ready'
if(pass)passes++
if(phase==='ready'){stats[h]++;if(role===h)$('shots').children[n%2].onclick()}
play(pass);while(q.length){let f=q.shift();f(performance.now()+3000)}
if(pass&&h===0&&phase==='ready')cover++
if((phase==="point"||phase==="end")&&!$("reason").textContent)throw Error("missing reason");if(court.innerHTML.includes('NaN')||score.some(x=>x>5))throw Error('invalid')
}
rounds++}
console.log({stats,passes,cover,rounds})`)
