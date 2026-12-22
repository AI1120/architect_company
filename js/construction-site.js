// Temporary works use independent instanced batches. Scrubbing the schedule changes
// the active floors, hoist and work zone without reallocating geometry.
import * as THREE from './lib/three.js';
import { Kit, wBeam } from './bim.js';
import { mulberry32, lerp, smoothstep } from './noise.js';
import { createShared, Kit as Landscape } from './scene-kit.js';
import { plant } from './studio-detail.js';

const solid = (color, roughness = .72, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const Y = 2.5;
const H = 80;
const MAST_X = -11.8, MAST_Z = -27;

// Collect related parts of each machine into one mesh per material/primitive.
function batch(mats, make) {
  const k = new Kit();
  const block = (m,...points) => k.box(0,'arch',m,...points);
  const rod = (m,a,b,r,rect = true) => k.pipe(0,'arch',m,a,b,r,rect ? 'box' : 'cyl');
  const disk = (m,x,y,z,r,h) => k.cyl(0,'arch',m,x,y,z,r,h);
  make(block,rod,disk,k);
  return k.build(mats).root;
}

function liftingGear(m) {
  const crane = batch(m,(box,bar,disk) => {
    box('concrete',-3.7,0,-3.7,3.7,1.4,3.7);
    for (const i of [-1,1]) for (const j of [-1,1]) {
      bar('yellow',[i,1,j],[i,H,j],.125);
      box('basalt',i-.26,1.4,j-.26,i+.26,1.58,j+.26);
    }
    // Alternating diagonals on all four faces, rest platforms and internal ladder.
    for (let i=0;i<40;i++) {
      const y = 2*i, s = i%2 ? 1 : -1;
      for (const a of [-1,1]) {
        bar('yellow',[-1,y,a],[1,y,a],.064);
        bar('yellow',[a,y,-1],[a,y,1],.064);
        bar('yellow',[s,y,a],[-s,y+2,a],.073);
        bar('yellow',[a,y,-s],[a,y+2,s],.073);
      }
      if (i%5===1) box('patina',-1.21,y,-1.21,1.21,y+.12,1.21);
    }
    for (const a of [-.32,.32]) bar('metal',[a,1.5,-.6],[a,H,-.6],.034);
    for (let y=1.5;y<H;y+=.45) bar('metal',[-.32,y,-.6],[.32,y,-.6],.022);
    box('yellow',-2,H-2,-2.1,2,H-1.73,2.1);
    disk('basalt',0,H-1.72,0,1.63,1.3);
    disk('yellow',0,H-.42,0,1.85,.35);
  });
  const jib = batch(m,(box,bar,disk) => {
    for (const z of [-.94,.94]) bar('yellow',[-18,0,z],[60,0,z],.115);
    bar('yellow',[-18,2,0],[60,2,0],.12);
    for (let u=-18;u<60;u+=2) {
      bar('yellow',[u,0,-.94],[u,0,.94],.055);
      for (const z of [-.94,.94]) {
        bar('yellow',[u,0,z],[u+1,2,0],.068);
        bar('yellow',[u+1,2,0],[u+2,0,z],.068);
      }
    }
    // Head frame, stays, counterweights and maintenance walkway.
    for (const z of [-.71,.71]) {
      for (const x of [-1.35,1.35]) bar('yellow',[x,0,z],[0,10.4,z*.4],.118);
      for (const x of [-16,20,46]) bar('cable',[0,10.4,z*.4],[x,1.87,0],.05);
    }
    box('yellow',-17.8,-.36,-1.52,0,.02,1.52);
    for (let x=-17.5;x< -12;x+=1.15) box('concrete',x,-3.35,-1.27,x+1.07,.42,1.27);
    box('basalt',-11,.1,-1.46,-6,1.47,1.46);
    for (const z of [-1.49,1.49]) {
      bar('yellow',[-17,1.28,z],[0,1.28,z],.045);
      for (let x=-17;x<0;x+=1.6) bar('yellow',[x,0,z],[x,1.28,z],.04);
    }
    for (const x of [.72,2.78]) box('white',x,-2.46,1.06,x+.1,.35,2.77);
    box('carglass',.8,-2.39,1.09,2.8,.26,2.73);
    box('white',.56,.24,1,3.04,.48,2.88);
    box('yellow',.44,-2.62,.81,3.21,-2.31,2.94);
    box('white',1.83,-2.31,2.72,1.9,.34,2.79);
    for (const x of [0,59.9,-17.9]) disk('beacon',x,x===0?10.42:2.04,0,.18,.27);
  });
  const trolley = batch(m,box => {
    box('basalt',-1.1,-.67,-1.09,1.1,-.19,1.09);
    box('yellow',-.97,-.64,-1.11,.97,-.27,1.11);
  });
  const lines = batch(m,(box,bar) => {
    for (const x of [-.28,.28]) bar('cable',[x,-.97,0],[x,-.03,0],.03);
  });
  const hook = batch(m,(box,bar,disk) => {
    box('yellow',-.48,-.99,-.34,.48,0,.34);
    for (const x of [-.4,-.1,.2]) box('basalt',x,-.93,-.35,x+.12,-.06,.35);
    disk('cable',0,-1.43,0,.12,.49);
    for (const x of [-2.83,2.83]) bar('cable',[0,-1.3,0],[x,-3.9,0],.046);
  });
  const lift = batch(m,(box,bar,disk,k) => {
    for (const z of [-.25,.25]) wBeam(k,0,'x',-4.15,4.15,z,-3.88,.62,.37);
    for (const x of [-2.83,2.83]) box('yellow',x-.07,-4.55,-.46,x+.07,-3.84,.46);
  });
  hook.add(lift);
  trolley.add(hook,lines);
  jib.add(trolley);
  jib.position.y=H;
  crane.add(jib);
  crane.position.set(MAST_X,Y,MAST_Z);
  return { crane, position(p, highest) {
    crane.visible = p < .93;
    if (!crane.visible) return;
    // Within each cycle the slings climb clear before a load slews over the deck.
    const phase = (p*17)%1;
    const swing = smoothstep(.1,.56,phase) - smoothstep(.7,1,phase);
    jib.rotation.y = -.47 - .64 * swing;
    trolley.position.x = 36.6 + 7.8 * swing;
    const drop = Math.min(H-9, highest-Y + 7 + 5*Math.sin(phase*Math.PI));
    const length = H-drop;
    lines.scale.y=length;
    hook.position.y=-length;
    hook.visible = p>.085 && p<.58;
    lines.visible = hook.visible;
  }};
}

export function constructionSite({ materials:m, landscape, addEnv, lvl, levels, podium, tower }) {
  Object.assign(m, {
    yellow:solid('#f7ad17',.42,.13), cable:solid('#343638',.54,.5),
    safety:solid('#fc6c17'), soil:solid('#947358'), blue:solid('#254559',.61,.25),
    rebar:solid('#684137',.65,.36), wrap:solid('#dedcd1',.9),
    beacon:new THREE.MeshStandardMaterial({color:'#ff3a13',emissive:'#fc1805',emissiveIntensity:2}),
  });
  const gear = liftingGear(m);
  addEnv(gear.crane);
  const rnd = mulberry32(1051);
  const mat = batch(m,(box,bar) => {
    // Formwork, parallel reinforcement and column starter cages.
    box('soil',-7.8,.13,-21.8,49.1,.19,21.8);
    for (let x=-6.8;x<=48.9;x+=.54) bar('rebar',[x,.24,-20.9],[x,.24,20.9],.034);
    for (let z=-20.9;z<=21;z+=.54) bar('rebar',[-6.96,.29,z],[48.94,.29,z],.034);
    for (const x of [-6,0,8.4,16.8,25.2,33.6,42,48]) for (const z of [-20,-14,-4.67,4.67,14,20]) {
      for (const dx of [-.32,.32]) for (const dz of [-.32,.32])
        bar('rebar',[x+dx,.2,z+dz],[x+dx,1.56,z+dz],.035);
      for (let h=.42;h<1.39;h+=.39) for (const s of [-.33,.33]) {
        bar('rebar',[x+s,h,z-.33],[x+s,h,z+.33],.029);
        bar('rebar',[x-.33,h,z+s],[x+.33,h,z+s],.029);
      }
    }
    for (const z of [-21,21]) box('osb',-7,.14,z-.1,49,.59,z+.1);
    for (const x of [-7,49]) box('osb',x-.1,.14,-21,x+.1,.59,21);
  });
  mat.position.y=Y;
  addEnv(mat);
  const yard = batch(m,(box,bar,disk,k) => {
    // Gates left clear on the promenade side of the fence.
    for (const z of [-40,29.5]) for (let x=-16;x<48;x+=2.5) {
      if (z>0 && x>5 && x<14) continue;
      box('blue',x,.12,z,x+2.48,2.39,z+.1);
      box('porcelain',x,1.84,z-.015,x+2.48,2.18,z+.12);
      box('metal',x-.032,.1,z-.04,x+.032,2.56,z+.14);
    }
    for (const x of [-16,49.38]) {
      box('blue',x,.12,-40,x+.1,2.37,29.5);
      box('porcelain',x-.03,1.84,-40,x+.13,2.18,29.5);
      for (let z=-40;z<29.5;z+=2.5) box('metal',x-.05,.13,z,x+.16,2.53,z+.075);
    }
    for (let i=0;i<3;i++) {
      const x=3+i*13.6, z=-36;
      box(i===1?'blue':'white',x,.16,z,x+11.8,3.12,z+3.8);
      box('metal',x-.1,3.12,z-.1,x+11.9,3.27,z+3.92);
      for (const dx of [1,3.1,8.7]) box('carglass',x+dx,1.39,z+3.79,x+dx+1.4,2.65,z+3.84);
      box('patina',x+6.4,.19,z+3.79,x+7.6,2.64,z+3.84);
    }
    for (const x of [-10,-7,18,22,43,46]) {
      const z=25.8;
      for (let i=0;i<3;i++) {
        box('wood',x,.14+i*.68,z,x+2,.24+i*.68,z+1.45);
        box(i===2?'wrap':'osb',x,.24+i*.68,z,x+2,.8+i*.68,z+1.45);
      }
      for (const dx of [.4,1.61]) box('blue',x+dx,.15,z-.02,x+dx+.065,2.18,z+1.48);
    }
    for (const z of [23.8,24.45,25.1]) for(let i=0;i<3;i++) wBeam(k,0,'x',29,39,z,.61+i*.48,.43,.3);
    for (let i=0;i<10;i++) {
      const x = 15 + 3.3*i;
      box(i%2?'safety':'wrap',x,.12,30.57,x+3.27,.53,31.18);
      box(i%2?'safety':'wrap',x,.53,30.73,x+3.27,1.01,31.02);
    }
    for (const x of [5,14.1]) for (let z=28;z<35;z+=1.72) {
      box('basalt',x-.29,.1,z-.29,x+.29,.17,z+.29);
      k.cyl(0,'arch','safety',x,.17,z,.226,.83,'cone');
      disk('wrap',x,.48,z,.151,.103);
    }
    // Flatbed delivering steel at the gate, twin rear axles with exposed hubs.
    box('basalt',-4,.73,23.25,8.32,1.09,25.8);
    box('yellow',5.76,1.09,23.26,8.27,3.32,25.79);
    box('carglass',6.14,2.19,23.23,8.31,3.09,25.82);
    box('white',5.67,3.31,23.18,8.41,3.5,25.88);
    for (const x of [-2.79,-1.14,6.93]) for (const z of [23.14,25.93]) {
      bar('tyre',[x,.69,z-.04],[x,.69,z+.04],.55,false);
      bar('metal',[x,.69,z-.35],[x,.69,z+.35],.27,false);
    }
    for (const z of [23.7,24.5,25.3]) for(let i=0;i<2;i++)
      wBeam(k,0,'x',-3.88,5.36,z,1.53+i*.47,.44,.32);
  });
  yard.position.y=Y;
  addEnv(yard);
  // Edge protection follows installed decks and comes down as glazing closes each level.
  const rails = new Kit();
  for(let f=1;f<=levels;f++) {
    const y=lvl(f), {x0,x1,z0,z1}=f<=2?podium:tower;
    for(const [a,b] of [[[x0,z0],[x1,z0]],[[x1,z0],[x1,z1]],[[x1,z1],[x0,z1]],[[x0,z1],[x0,z0]]]) {
      const point=(t,h)=>[lerp(a[0],b[0],t),y+h,lerp(a[1],b[1],t)];
      const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/3);
      for(let i=0;i<count;i++) rails.pipe(f,'arch','yellow',point(i/count,0),point(i/count,1.13),.041,'box');
      for(const h of [.56,1.1]) rails.pipe(f,'arch','yellow',point(0,h),point(1,h),.045,'box');
      rails.pipe(f,'arch','safety',point(0,.1),point(1,.1),.083,'box');
    }
  }
  const protection=rails.build(m);
  addEnv(protection.root);
  const group=new THREE.Group();
  group.position.y=Y;
  const shared=createShared();
  const garden=new Landscape(group,landscape,shared,747);
  // Tree canopies follow the sidewalk grid, with the lower-detail botanical
  // meshes reserved for blocks behind the site.
  for(let j=1;j<=5;j++) for(let i=-3;i<8;i++) for(let n=0;n<4;n++) {
    const x=i*64-20+n*13.4+rnd()*3, z=-64*j;
    garden.tree(x,z-21,.88+rnd()*.84,0,true);
    if (i>=3 || j>=2) garden.tree(x,z+21,.76+rnd()*.87,0,true);
  }
  for(const z of [-18,19]) for(let x=77;x<289;x+=11) garden.tree(x,z,.98+rnd()*.78,0,true);
  for(let x=79;x<211;x+=32) {
    garden.ctxHouse(x,-7,0,15,11,4,landscape.roofTile,landscape.stuccoCream);
    garden.ctxHouse(x+15,5,Math.PI,12,9,6.3,landscape.roofMetal,landscape.stucco);
  }
  for(let x=-123;x<174;x+=19) garden.tree(x,-81,.94+rnd()*.72,0,false);
  for (const x of [-13,44]) for(let z=-26;z<23;z+=8) {
    garden.tree(x+(x>0 ? 21 : -22),z,1.23,0,false);
  }
  for (let i=0;i<14;i++) garden.person(-35+i*7.8,84+rnd()*3,Math.PI/2,.14,i%3?landscape.stucco:landscape.timber);
  for(const x of [-7,3.8,33.6,41.6]) garden.cafe(x,.12,45);
  for(const z of [-62,-50]) for(let i=0;i<11;i++) garden.car(-11+i*5.24,z,Math.PI/2,.14);
  for(let x=-14;x<47;x+=2.62) garden.ext(landscape.precast,x,x+.08,.094,.1,-65,-47);
  for(const x of [-7.8,39.9]) for(let z=35;z<56;z+=2.4)
    garden.shrubRow(x,z,x+1.7,z,.71,1,.12);
  for(let x=-163;x<181;x+=13.5) garden.palm(x,87,.91+rnd()*.35,Math.floor(rnd()*4));
  for(const x of [-12.3,-.6,36.8,45.1]) for(const z of [36,54]) {
    garden.ext(landscape.precast,x-2.2,x+2.2,.09,.66,z-2.4,z+2.4);
    garden.ext(landscape.hedge,x-2.1,x+2.1,.66,.75,z-2.3,z+2.3);
    garden.palm(x,z,1.07+rnd()*.29,Math.floor(rnd()*2),.73);
    garden.shrubRow(x-1.63,z+1.6,x+1.63,z+1.6,.8,.9,.7);
  }
  for (const x of [-15.2,47.6]) for(let z=-49;z<21;z+=10)
    garden.palm(x,z,.85+rnd()*.2,Math.floor(rnd()*2),.12);
  for (let x=-108;x<183;x+=10) garden.tree(x,-71,1+rnd()*.58,0,false);
  for (const x of [64,92,120,148]) {
    garden.palm(x-1,47,1,2);
    garden.palm(x+18,43,.86,3);
    garden.car(x+3,51,Math.PI*.5,.11);
    garden.shrubRow(x+7,46,x+15,46,1.24,.96);
  }
  for(const x of [-85,-52,69,111,159]) {
    garden.ctxBlock(x,x+23,-65,-42,2+Math.round(3*rnd()),3.5,landscape.stuccoCream);
  }
  for(let x=-145;x<-28;x+=25) garden.ctxHouse(x,24,0,15,10,4.4);
  for(let x=-140;x<-32;x+=12) garden.tree(x,38,.9+rnd()*.5);
  for(let x=-118;x<166;x+=18) garden.palm(x,62,.85+rnd()*.2,1);
  // Free-standing rigs and stacked stock follow the top active floor.
  const rig=batch(m,(box,bar,disk,k) => {
    for (const [x,z] of [[2.35,10.7],[4.48,10.9],[16.1,9.8],[30,-10.8]]) {
      for(const s of [-1,1]) {
        bar('blue',[x+s*.13,.12,z+s*.1],[x+s*.086,.9,z],.09,false);
        box('basalt',x+s*.13-.09,0,z+s*.1-.14,x+s*.13+.09,.16,z+s*.1+.19);
        bar('blue',[x+.19*s,1.35,z],[x+.23*s,1.01,z+.16],.074,false);
      }
      k.ball(0,'arch','safety',x,1.17,z,.245,.389,.166);
      disk('yellow',x,1.06,z,.23,.065);
      k.ball(0,'arch','cedar',x,1.62,z,.11,.143,.119);
      disk('yellow',x,1.7,z,.16,.043);
      k.ball(0,'arch','yellow',x,1.756,z,.135,.081,.143);
    }
    for (const x of [6.4,9.9,28,31.5]) {
      box('timber',x,0,7.6,x+2.8,.14,9.22);
      for(let i=0;i<5;i++)box('osb',x,.14+i*.137,7.6,x+2.8,.24+i*.137,9.22);
      for(const u of [.56,2.23]) box('blue',x+u,.14,7.56,x+u+.065,.82,9.26);
    }
    for(const z of [-9.9,-9,-8.1]) wBeam(k,0,'x',3,11.2,z,.64,.55,.43);
    for(const x of [16.4,25.6]) for(let z=-4.6;z<5;z+=1.3) {
      bar('safety',[x,.1,z],[x,1.27,z],.065);
      bar('yellow',[x,1.2,z],[x,1.2,z+1.28],.063);
    }
    // Two temporary lighting stands above the working floor.
    for(const z of [-11.72,11.72]) {
      disk('basalt',22,0,z,.42,.13);
      disk('metal',22,.13,z,.062,2.6);
      box('yellow',21.45,2.51,z-.23,22.55,2.97,z+.12);
      box('strip',21.5,2.54,z+.12,22.5,2.92,z+.14);
    }
  });
  addEnv(rig);
  garden.finish();
  addEnv(group);
  return (p,deck,closed,highest) => {
    rig.position.y=lvl(deck);
    rig.visible=p>.065 && p<.575;
    gear.position(p,highest);
    mat.visible=p<.065;
    yard.visible=p<.945;
    for (const [f, { group }] of protection.floors) group.visible=f<=deck && f>=closed;
  };
}

// A recessed band of tinted glass between paired fins, with rock-faced podium
// piers and continuous cap flashing. Local s follows a face and d points out.
export function towerSkin(k, f, fp, y, top, roof) {
  const podium = f<2;
  const faces = [[true,fp.z1,fp.x0,fp.x1,1],[true,fp.z0,fp.x0,fp.x1,-1],
    [false,fp.x0,fp.z0,fp.z1,-1],[false,fp.x1,fp.z0,fp.z1,1]];
  const rnd=mulberry32(127+f);
  for(const [along,c,a,b,dir] of faces) {
    const face = (mat, u,v,lo,hi,i,o) => {
      const p = c+dir*i, q = c+dir*o;
      if(along) k.box(f,'arch',mat,u,lo,p,v,hi,q);
      else k.box(f,'arch',mat,p,lo,u,q,hi,v);
    };
    const n = Math.round((b-a)/1.4), bay=(b-a)/n;
    const cap = podium ? 1.29 : f%4===1 ? .94 : .52;
    face('spandrel',a-.27,b+.27,top-1,top,.29,.4);
    face('mullion',a-.41,b+.41,y,y+.13,.28,.45);
    face('mullion',a-.41,b+.41,top-1.04,top-.94,.29,.49);
    face('porcelain',a-cap,b+cap,top-.38,top,.4,cap);
    face('patina',a-cap,b+cap,top-.48,top-.38,.35,cap-.055);
    if(podium || f%4===1) face('strip',a-.75,b+.75,top-.54,top-.48,.68,cap-.08);
    for(let i=0;i<=n;i++) {
      const s=a+i*bay;
      face('mullion',s-.045,s+.045,y,top-.37,.22,.53);
      if(i===n) continue;
      // Seams sit behind the mullions. Each panel can be set independently.
      face('glass',i===0?a-.26:s,i===n-1?b+.26:s+bay,y,top-1,.32,.355);
      if(!podium && rnd()<.36) {
        const drop = rnd()**2*1.9 + .33;
        face('shade',s+.063,s+bay-.063,top-1-drop,top-.92,.136,.15);
      }
      if(podium && i%4===0) face('limestone',s-.29,s+.29,y,top-.48,.38,.95);
      if(!podium && (i<2 || i>=n-2 || (along && i>=12 && i<15))) {
        for (let j=0;j<4;j++) {
          const u=s+j*bay/4;
          face('bronze',u,u+.135,y,top-.4,.47,.99);
        }
      } else if (!podium && i%3===0) face('metal',s-.068,s+.068,y,top-.39,.42,.81);
    }
    if (f===2) {
      const edge = along ? 20.2 : 6.2;
      const d = along ? edge - 14 : edge;
      const u = along ? -6.2 : a-6.2, v = along ? 48.2 : b+6.2;
      face('patina',u,v,y+1.12,y+1.19,d,d+.11);
      for(let s=u;s<v;s+=2.52) face('metal',s,s+.065,y+.1,y+1.14,d,d+.085);
    }
    if (f===roof-1) {
      face('porcelain',a-1.34,b+1.34,top+.95,top+1.29,.28,1.34);
      face('strip',a-1.18,b+1.18,top+.84,top+.95,.3,1.19);
    }
  }
  if(f===2) {
    for(const x of [-3.55,45.55]) for(const z of [-12,-5,2,9]) {
      k.box(f,'arch','porcelain',x-.72,y+.12,z,x+.72,y+.91,z+4.8);
      for(let i=0;i<7;i++) plant(k,f,x,y+.89,z+.37+i*.65,1.17+.34*rnd());
    }
    for(let x=-3;x<46;x+=7) for(let i=0;i<5;i++)
      plant(k,f,x+.44+i*.77,y+.81,17.5,1.12+.55*rnd());
  }
}
