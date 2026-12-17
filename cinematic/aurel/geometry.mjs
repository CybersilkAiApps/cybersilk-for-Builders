// AUREL v1.0 | Digital set for the fictional property demo only.
// Metres, Z up. Origin at southwest corner of enclosed plate, X east, Y north.
// Use node --input-type=module -e "import('./cinematic/aurel/geometry.mjs').then(m=>console.log(m.audit))"
// All rectangles are [west, south, width, depth]. No packages required.
const sum = xs => xs.reduce((a,b)=>a+b,0)
const area = r => r[2]*r[3]
const east = r => r[0]+r[2]
const north = r => r[1]+r[3]
const eps = 1e-7
const overlaps = (a,b) => Math.min(east(a),east(b))-Math.max(a[0],b[0])>eps &&
  Math.min(north(a),north(b))-Math.max(a[1],b[1])>eps
const contains = (r,s) => r[0]<=s[0]+eps && r[1]<=s[1]+eps &&
  east(r)>=east(s)-eps && north(r)>=north(s)-eps
const plate = [0,0,33,29.12]
const core = [12.5,0,8,29.12]
const shafts = {
  stairA:[14.42,1.7,4.16,5.6], stairB:[14.42,21.82,4.16,5.6],
  lift1:[14.3,13.36,2.2,2.4], lift2:[16.5,13.36,2.2,2.4],
  serviceA:[14.42,7.3,4.16,1],serviceB:[14.42,20.82,4.16,1]
}
// Preserve all 501 points in the render mesh. Older cutaway sampled every fifth.
const xs = Array.from({length:501},(_,i)=>i/40)
const raw = xs.map(x=>2.25-.35*Math.cos((x-6.25)*Math.PI/4.1)
  -1.3*Math.max(0,1-Math.min(x,12.5-x)/1.5)**3)
const integral = sum(raw.slice(1).map((d,i)=>(d+raw[i])/80))
const balcony = [[0,0],...xs.map((x,i)=>[x,-raw[i]*28/integral]),[12.5,0]]
function polygonArea(points){
  return Math.abs(sum(points.map(([x,y],i)=>{
    const [a,b]=points[(i+1)%points.length]
    return x*b-y*a
  })))/2
}
const unit01 = {
  // Bedroom dimensions before joinery, measured to inner faces.
  bedrooms:{main:[.1,.1,4,3.6],second:[.1,3.9,3.2,3.1],third:[.1,7.2,3.2,3.1]},
  entry:[12.5,9.29,12.5,10.29],
  glazing:[[0,0,.1,10.4],[0,0,5.28,.1],[7.74,0,4.6,.1]],
  // Proposed clear slider intervals along the southern facade.
  sliders:{main:[2.25,3.75],living:[10.6,11.95]},
  walls:[[0,10.4,12.5,.16],[12.34,0,.16,9.29],[12.34,10.29,.16,.11],
    [0,3.7,4.22,.2],[0,7,3.42,.2],[0,10.3,3.42,.1],
    [3.3,3.9,.12,1.97],[3.3,6.73,.12,1.9],[3.3,9.49,.12,.91],
    [4.1,0,.12,2.65],[4.1,3.55,.12,.15],
    [5.28,0,2.46,.15],[5.28,.15,.12,2.79],[5.28,3.84,.12,2.24],
    [7.62,.15,.12,5.93],[5.4,2.72,1.13,.12],[5.4,4.22,2.22,.12],
    [5.28,7.26,.12,3.14],[7.62,7.26,.12,3.14],
    ...[5.96,7.26].flatMap(y=>[[5.4,y,.62,.12],[6.96,y,.66,.12]])],
  furniture:{
    bedMain:[.24,.9,2.15,1.84],bed2:[.19,4.66,2.02,1.51],bed3:[.19,7.96,2.02,1.51],
    robeMain:[.3,3.1,2.55,.56],robe2:[.22,3.92,2.29,.55],robe3:[.22,7.22,2.29,.55],
    shower:[5.45,.19,.84,.9],vanity:[5.45,1.29,.55,1.32],wc:[6.94,.3,.62,.46],
    bathShower:[5.45,7.57,.84,.9],bathVanity:[5.47,9.38,2.09,.57],bathWC:[6.94,7.68,.62,.46],
    wardrobe:[7.04,2.88,.53,1.28],laundry:[5.46,4.36,2.08,.6],
    kitchen:[7.8,9.73,3.28,.62],pantry:[7.8,7.83,.6,1.9],island:[9.32,7.5,2.07,.88],
    dining:[9.09,4.98,2.25,.91],sofa:[8.18,.63,.9,3.02],chaise:[9.08,.63,1.47,.87],
    coffee:[9.76,1.88,1.07,.92],console:[12,1.16,.3,2.04]
  }, balcony
}
const seats=(name,xs,ys,w,h)=>Object.fromEntries(xs.flatMap((x,i)=>ys.map((y,j)=>[name+i+j,[x,y,w,h]])))
Object.assign(unit01.furniture,seats('chair',[9.27,9.99,10.71],[4.47,5.98,7.02],.43,.43))
unit01.outdoor={table:[1.7,-1.67,1.67,.78],...seats('seat',[1.8,2.84],[-2.18,-.83],.43,.43),
  ...seats('lounge',[8.82,10.66],[-2.03,-1.02],.65,.62),lowTable:[9.68,-1.58,.68,.63]}
function rect([x,y,w,h]){return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]}
function corner(id,right,top){
  const map=([x,y])=>[right?33-x:x,top?29.12-y:y]
  return {id,beds:3,box:[right?20.5:0,top?18.56:0,12.5,10.56],outside:[balcony.map(map)],mirrorX:right,mirrorY:top}
}
const typical=[corner('01',false,false),corner('03',false,true),corner('04',true,true),corner('06',true,false),
  {id:'02',beds:2,box:[0,10.56,12.5,8],outside:[rect([-1.875,10.56,1.875,8])]},
  {id:'05',beds:2,box:[20.5,10.56,12.5,8],outside:[rect([33,10.56,1.875,8])]}]
const upper=[0,20.5].map((x,i)=>({id:i?'08':'07',beds:4,box:[x,4.96,12.5,19.2],
  outside:[rect([x,0,12.5,4.96]),rect([x,24.16,12.5,4.96])]}))
const levels=[-6.4,-3.2,0,4.2,7.4,10.6,13.8,17,20.2,23.4,26.6,29.8].map((z,i)=>({
  id:i<2?'B'+(2-i):'L'+String(i-1).padStart(2,'0'),z,
  use:i<2?'parking':i===2?'lobby & amenities':i<8?'typical':i<11?'upper':'roof',
  homes:i>=3&&i<8?typical:i>=8&&i<11?upper:[]
}))
const geometry={version:'1.0.0',site:[-13.5,-15.44,60,60],sea:'east',plate,core,shafts,levels,
  unit01,roof:{pool:[23,8,7.6,13],lounge:[.65,6,10.9,8],liftOverrunZ:33.6},
  demo:'L06-01',outlook:'south and west, no guaranteed ocean view'}
const checks=[]
function check(pass,name){if(!pass)throw Error(name);checks.push(name)}
function eq(a,b,name){check(Math.abs(a-b)<eps,name)}
function separate(rs,name){
  check(rs.every((a,i)=>rs.slice(i+1).every(b=>!overlaps(a,b))),name)
}
separate(Object.values(shafts),'core separation')
check(Object.values(shafts).every(s=>contains(core,s)),'vertical alignment inside common core')
for(const level of levels.filter(l=>l.homes.length)){
  const boxes=level.homes.map(h=>h.box)
  separate([core,...boxes],level.id+' homes and core')
  check(boxes.every(r=>contains(plate,r)),level.id+' envelope')
  eq(sum(boxes.map(area)),level.use==='typical'?728:480,level.id+' area')
}
const homes=levels.flatMap(l=>l.homes)
eq(homes.length,36,'homes')
for(const [beds,n] of [[2,10],[3,20],[4,6]])eq(homes.filter(h=>h.beds===beds).length,n,beds+' bed homes')
eq(sum(homes.map(h=>area(h.box))),5080,'internal m2')
eq(sum(homes.flatMap(h=>h.outside.map(polygonArea))),1454,'outdoor m2')
eq(polygonArea(balcony),28,'balcony')
eq(area(typical[0].box),132,'unit envelope')
const fixtures=Object.values(unit01.furniture)
separate(fixtures,'furniture')
check(fixtures.every(r=>contains(typical[0].box,r)&&!unit01.walls.some(w=>overlaps(w,r))),'fixture and wall separation')
for(const [room,r] of Object.entries(unit01.bedrooms)){
  check(!unit01.walls.some(w=>overlaps(w,r)),room+' bedroom clear of partitions')
}
const outside=Object.values(unit01.outdoor)
separate(outside,'balcony furniture')
check(outside.every(r=>north(r)<=0&&r[0]>=0&&east(r)<=12.5&&balcony.slice(1,-1)
  .filter(([x])=>x>=r[0]-.025&&x<=east(r)+.025).every(([,y])=>y<=r[1])),'balcony furniture containment')
eq(unit01.entry[3]-unit01.entry[1],1,'entry width')
separate([geometry.roof.pool,geometry.roof.lounge,core],'roof separation')
// Check camera access in plan on a 5 cm grid with a 40 cm square footprint.
// Optimistic open doors. This is not an access, egress or headroom test.
const targets={entry:[12,9.7],living:[11.55,3.5],dining:[8.38,5.5],kitchen:[10,9],
  hall:[4.55,6.6],bath:[6.62,8.6],laundry:[6.5,5.5],wardrobe:[6.1,3.45],
  ensuite:[6.65,1.6],main:[3.45,2],second:[2.85,5.55],third:[2.85,8.95],
  terrace:[6.5,-.95]}
geometry.cameraAccessTargets=targets
const barriers=[...fixtures,...outside,...unit01.walls,[0,0,2.25,.1],[3.75,0,1.53,.1],
  [7.74,0,2.86,.1],[11.95,0,.39,.1]]
const key=([x,y])=>Math.round(20*x)+Math.round(20*y)*300
const start=key(targets.entry)
const queue=[start], visited=new Set([start])
for(let i=0;i<queue.length;i++){
  for(const next of [queue[i]+1,queue[i]-1,queue[i]+300,queue[i]-300]){
    if(visited.has(next))continue
    const a=((next%300)+300)%300,x=a/20,y=(next-a)/6000
    if(x<.3||x>12.1||y< -1.35||y>10.15)continue
    const footprint=[x-.2,y-.2,.4,.4]
    if(barriers.some(r=>overlaps(r,footprint)))continue
    visited.add(next)
    queue.push(next)
  }
}
for(const [name,p] of Object.entries(targets))check(visited.has(key(p)),'camera access '+name)
function freeze(obj){
  if(obj && typeof obj==='object'&&!Object.isFrozen(obj)){
    Object.freeze(obj)
    Object.values(obj).forEach(freeze)
  }
  return obj
}
const audit=freeze({version:geometry.version,passed:checks.length,checks})
freeze(geometry)
export {geometry,audit}
