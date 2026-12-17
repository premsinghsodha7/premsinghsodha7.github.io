const section = document.querySelector('[data-scene]');
const button = document.querySelector('.motion-toggle');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const caption = document.querySelector('.scene-caption-text');
let paused = reduceMotion.matches;
button.textContent = paused ? 'Play motion' : 'Pause motion';
button.setAttribute('aria-pressed', String(paused));
try {
  const THREE = await import('./vendor/three.module.min.js');
  const canvas = document.querySelector('.scene-canvas');
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor(0x080a0a, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x080a0a, .045);
  const camera = new THREE.PerspectiveCamera(33, 1, .1, 80);
  const ambient = new THREE.HemisphereLight(0xb4c3bc, 0x080903, 2); scene.add(ambient);
  const key = new THREE.DirectionalLight(0xffffff, 5); key.position.set(-3, 6, 5); scene.add(key);
  const rim = new THREE.PointLight(0xffae57, 40, 18, 2); rim.position.set(2, .2, 2); scene.add(rim);
  const cool = new THREE.PointLight(0xa3c0c2, 24, 20, 2); cool.position.set(-4, 2, -2); scene.add(cool);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({color:0x0e1210,metalness:.4,roughness:.6}));
  floor.rotation.x=-Math.PI/2; floor.position.y=-3.15; scene.add(floor);
  function rounded(w,h,r) {
    const s=new THREE.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return s;
  }
  const device = new THREE.Group(); scene.add(device);
  const frameGeo = new THREE.ExtrudeGeometry(rounded(1.7,3.45,.2),{depth:.16,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.045,bevelThickness:.045,curveSegments:12});frameGeo.translate(0,0,-.08);
  const frame = new THREE.Mesh(frameGeo,new THREE.MeshStandardMaterial({color:0x858c86,metalness:.95,roughness:.23}));device.add(frame);
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(rounded(1.59,3.33,.16)),new THREE.MeshStandardMaterial({color:0x080c0b,metalness:.4,roughness:.17}));glass.position.z=.136;device.add(glass);
  // Original display artwork drawn in code, not a screenshot of a client product.
  const screen=document.createElement('canvas');screen.width=600;screen.height=1250;const ctx=screen.getContext('2d');
  ctx.fillStyle='#0d1411';ctx.fillRect(0,0,600,1250);
  const glow=ctx.createLinearGradient(0,0,600,1250);glow.addColorStop(0,'#263b26');glow.addColorStop(.55,'#101b15');glow.addColorStop(1,'#b46a2855');ctx.fillStyle=glow;ctx.fillRect(0,0,600,1250);
  ctx.strokeStyle='#e7efd520';ctx.lineWidth=1;for(let i=0;i<12;i++){ctx.beginPath();ctx.arc(300,640,80+i*32,0,Math.PI*2);ctx.stroke();}
  ctx.fillStyle='#d3f280';ctx.font='24px sans-serif';ctx.fillText('PREM SINGH',48,100);ctx.fillStyle='#9da99d';ctx.font='18px sans-serif';ctx.fillText('LEAD MOBILE ENGINEER',48,140);
  ctx.fillStyle='#f5f6ed';ctx.font='bold 84px sans-serif';ctx.fillText('Build.',48,390);ctx.fillText('Refine.',48,490);ctx.fillStyle='#d3f280';ctx.fillText('Repeat.',48,590);
  ctx.fillStyle='#ffffff12';ctx.fillRect(48,780,504,3);ctx.fillStyle='#c6d2bd';ctx.font='22px sans-serif';['Android / iOS','Flutter / Kotlin Multiplatform','Architecture / Mentoring'].forEach((t,i)=>ctx.fillText(t,48,850+i*55));
  ctx.fillStyle='#cfed86';ctx.fillRect(48,1120,504,3);ctx.font='17px sans-serif';ctx.fillText('THOUGHTFUL MOBILE EXPERIENCES',48,1175);
  const texture=new THREE.CanvasTexture(screen);texture.colorSpace=THREE.SRGBColorSpace;
  const display=new THREE.Mesh(new THREE.PlaneGeometry(1.48,3.08),new THREE.MeshBasicMaterial({map:texture}));display.position.z=.145;device.add(display);
  const notch=new THREE.Mesh(new THREE.CapsuleGeometry(.027,.32,3,8),new THREE.MeshStandardMaterial({color:0x020303,roughness:.4}));notch.rotation.z=Math.PI/2;notch.position.set(0,1.54,.16);device.add(notch);
  const seam=new THREE.Mesh(new THREE.BoxGeometry(.014,2.4,.045),new THREE.MeshStandardMaterial({color:0xffb66b,emissive:0xff8a24,emissiveIntensity:2.2}));seam.position.set(-.9,-.1,.06);device.add(seam);
  const back=new THREE.Mesh(new THREE.ShapeGeometry(rounded(1.6,3.3,.17)),new THREE.MeshStandardMaterial({color:0x171d19,metalness:.85,roughness:.3}));back.position.z=-.136;back.rotation.y=Math.PI;device.add(back);
  const emblem=new THREE.Mesh(new THREE.TorusGeometry(.27,.013,8,48),new THREE.MeshStandardMaterial({color:0xd7f280,emissive:0x738f26,emissiveIntensity:.4,metalness:.8,roughness:.3}));emblem.position.z=-.15;device.add(emblem);
  let seed=1639;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
  const stones=[];const stoneMaterial=new THREE.MeshStandardMaterial({color:0x202624,metalness:.15,roughness:.87,flatShading:true});
  for(let i=0;i<20;i++){
    const geometry=new THREE.IcosahedronGeometry(1,0);const stone=new THREE.Mesh(geometry,stoneMaterial);
    const side=i%2?-1:1;stone.position.set(side*(3.3+rand()*4),-1.6+rand()*5,-1-rand()*7);stone.scale.set(.7+rand()*1.7,1+rand()*3,.8+rand());stone.rotation.set(rand()*3,rand()*3,rand()*3);stone.userData.y=stone.position.y;scene.add(stone);stones.push(stone);
  }
  const particlesGeo=new THREE.BufferGeometry();const points=[];for(let i=0;i<110;i++)points.push((rand()-.5)*18,rand()*9-3,(rand()-.5)*12);particlesGeo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const particles=new THREE.Points(particlesGeo,new THREE.PointsMaterial({color:0xc8c7a6,size:.012,transparent:true,opacity:.45}));scene.add(particles);
  const halo=new THREE.Mesh(new THREE.TorusGeometry(1.65,.012,8,100),new THREE.MeshBasicMaterial({color:0xce9d5c,transparent:true,opacity:.23}));halo.rotation.x=-Math.PI/2;halo.position.y=-3.05;scene.add(halo);
  let width=1,height=1,mobile=false,progress=0,scrollTarget=0,mouseX=0,mouseY=0,visible=true,raf=0,clock=0,last=0;
  function resize(){width=canvas.parentElement.clientWidth;height=canvas.parentElement.clientHeight;mobile=width<650;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();camera.position.set(mobile?0:-.25,mobile ? .05 : .5,mobile?11.7:10.8);schedule();}
  function scroll(){const rect=section.getBoundingClientRect();const travel=section.offsetHeight-canvas.parentElement.offsetHeight;scrollTarget=travel>0?Math.max(0,Math.min(1,-rect.top/travel)):0;section.style.setProperty('--scene-progress',reduceMotion.matches?'0':scrollTarget.toFixed(4));section.classList.toggle('scene-past-intro',!reduceMotion.matches&&scrollTarget>.55);schedule();}
  function schedule(){if(!raf&&!document.hidden&&visible)raf=requestAnimationFrame(render);}
  function render(ts){raf=0;const delta=Math.min((ts-last)/1000||0,.04);last=ts;if(!paused)clock+=delta;progress=paused?scrollTarget:progress+(scrollTarget-progress)*.1;
    const t=paused?0:clock;device.position.set(mobile?0:1.35,mobile?-1.4:.02+Math.sin(t*.6)*.07,0);
    device.rotation.set(-.08+mouseY*.045, -.38+progress*2.8+mouseX*.12, .13-progress*.33+Math.sin(t*.35)*.015);
    device.scale.setScalar(mobile ? .78 : 1.02+progress*.1);rim.intensity=38+Math.sin(t*.8)*4;rim.color.setHex(section.dataset.scene==='social'?0xffa45b:0xe7bd71);
    stones.forEach((s,i)=>{s.position.y=s.userData.y+Math.sin(t*.2+i)*.045;s.rotation.y+=paused?0:.00016;});particles.rotation.y=t*.007;
    caption.textContent=progress>.6?'Craft becomes experience.':'Ideas take shape.';
    renderer.render(scene,camera);if(!paused&&visible&&!document.hidden)raf=requestAnimationFrame(render);
  }
  button.addEventListener('click',()=>{paused=!paused;button.textContent=paused?'Play motion':'Pause motion';button.setAttribute('aria-pressed',String(paused));schedule();});
  reduceMotion.addEventListener('change',e=>{paused=e.matches;button.textContent=paused?'Play motion':'Pause motion';button.setAttribute('aria-pressed',String(paused));scroll();});
  section.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||reduceMotion.matches)return;const b=canvas.getBoundingClientRect();mouseX=(e.clientX-b.left)/b.width-.5;mouseY=(e.clientY-b.top)/b.height-.5;schedule();},{passive:true});
  section.addEventListener('pointerleave',()=>{mouseX=0;mouseY=0;schedule();});
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible&&raf){cancelAnimationFrame(raf);raf=0;}else schedule();});observer.observe(section);
  addEventListener('resize',resize,{passive:true});addEventListener('scroll',scroll,{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0;}else schedule();});
  addEventListener('pagehide',()=>{if(raf)cancelAnimationFrame(raf);observer.disconnect();renderer.dispose();});
  resize();scroll();section.classList.add('scene-ready');
} catch (error) {
  // Content and native navigation remain usable when graphics are unavailable.
  section.classList.add('scene-static');button.hidden=true;const indicator=document.querySelector('.scene-indicator');if(indicator)indicator.textContent='MOBILE ENGINEERING';
}
const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.remove('reveal-pending');revealObserver.unobserve(entry.target);}}),{threshold:.08});
if(!reduceMotion.matches)document.querySelectorAll('.section-title,.project-card,.contribution,.about-panel,.writing,.experience').forEach(el=>{el.classList.add('reveal','reveal-pending');revealObserver.observe(el);});
