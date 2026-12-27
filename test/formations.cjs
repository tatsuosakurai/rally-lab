let seed=42; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const fs=require('fs'),els={},document={getElementById:id=>!ids.has(id)?null:els[id]??={children:[{},{},{}],style:{},selectedIndex:1,checked:true}},q=[],requestAnimationFrame=f=>q.push(f)
const ids=new Set([...fs.readFileSync('index.html','utf8').matchAll(/\bid="?([\w-]+)/g)].map(x=>x[1]))
eval(fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]+`
for(role of [0,1])for(mode of ['雁行陣','並行陣','二人後ろ'])for(let k=0;k<4;k++){
 $('feed').selectedIndex=k;score=[0,0];drill();if(h!==2||count!==2||$('go').disabled)throw Error('init')
 play();while(q.length)q.shift()(performance.now()+5000)
 if(!['ready','point'].includes(phase)||court.innerHTML.includes('NaN'))throw Error('invalid outcome')
 if(phase==='point'&&!$('tip').textContent)throw Error('missing')}
console.log("24 formations passed")`)
