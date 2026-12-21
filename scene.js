// One shared renderer follows the personal identity and technical narrative anchors; content and navigation never depend on it.
const canvas = document.querySelector('#world-canvas');
const body = document.body;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const anchors = [...document.querySelectorAll('[data-world]')].map(section => ({
  element: section.querySelector('.world-anchor'), stage: section.dataset.world
})).filter(anchor => anchor.element);
let paused = body.dataset.motion === 'paused' || reduced.matches;
let overlayPaused = body.classList.contains('overlay-open');
let exploded = body.dataset.assembly !== 'assembled';
let aiStep = body.dataset.aiStep || 'context';
try {
  if (new URLSearchParams(location.search).get('graphics') === 'off') throw new Error('Static display requested');
  const THREE = await import('./vendor/three.module.min.js');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor(0x0b1111, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, .1, 70);
  camera.position.set(0, 0, 8.2);
  scene.add(new THREE.HemisphereLight(0xdceef4, 0x142337, 3.2));
  const key = new THREE.DirectionalLight(0xffffff, 4.4); key.position.set(-3, 5, 5); scene.add(key);
  const rim = new THREE.PointLight(0x86d6e8, 55, 18, 2); rim.position.set(3, 1, 2); scene.add(rim);
  const edge = new THREE.PointLight(0xb7e9e8, 45, 18, 2); edge.position.set(-3, -1, 2); scene.add(edge);
  const metal = new THREE.MeshStandardMaterial({ color: 0x819bad, metalness: .8, roughness: .29 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x162938, metalness: .55, roughness: .37 });
  const circuitMaterial = new THREE.MeshStandardMaterial({ color: 0x244955, metalness: .35, roughness: .5 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xb4e6df, metalness: .7, roughness: .35, emissive: 0x2e626b, emissiveIntensity: .15 });
  function rounded(w, h, radius) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + radius, -h / 2); s.lineTo(w / 2 - radius, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + radius); s.lineTo(w / 2, h / 2 - radius);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - radius, h / 2); s.lineTo(-w / 2 + radius, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - radius); s.lineTo(-w / 2, -h / 2 + radius);
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + radius, -h / 2); return s;
  }
  function plate(w, h, depth, material, radius = .15) {
    const geometry = new THREE.ExtrudeGeometry(rounded(w, h, radius), { depth, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .025, bevelThickness: .025, curveSegments: 12 });
    geometry.translate(0, 0, -depth / 2);
    return new THREE.Mesh(geometry, material);
  }
  const device = new THREE.Group(); scene.add(device);
  const chassis = plate(1.84, 3.88, .17, metal, .23); device.add(chassis);
  const back = plate(1.73, 3.76, .035, darkMetal, .19); back.position.z = -.12; device.add(back);
  const board = new THREE.Group(); board.add(plate(1.64, 3.52, .035, circuitMaterial)); device.add(board);
  const chip = new THREE.Mesh(new THREE.BoxGeometry(.63, .63, .06), darkMetal); chip.position.set(0, .15, .05); board.add(chip);
  const chipTop = new THREE.Mesh(new THREE.BoxGeometry(.46, .46, .015), gold); chipTop.position.set(0, .15, .09); board.add(chipTop);
  const traceMaterial = new THREE.LineBasicMaterial({ color: 0x83bdc9, transparent: true, opacity: .55 });
  for (let i = 0; i < 8; i++) {
    const y = -1.3 + i * .35;
    const points = [new THREE.Vector3(-.74, y, .06), new THREE.Vector3(-.44, y, .06), new THREE.Vector3(-.3, y + .16, .06), new THREE.Vector3(.65, y + .16, .06)];
    board.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), traceMaterial));
    const pin = new THREE.Mesh(new THREE.BoxGeometry(.06, .1, .04), gold); pin.position.set(i % 2 ? .64 : -.64, y, .06); board.add(pin);
  }
  for (let i = 0; i < 6; i++) {
    const component = new THREE.Mesh(new THREE.BoxGeometry(.24, .12, .07), darkMetal);
    component.position.set(i % 2 ? .5 : -.5, -1.3 + Math.floor(i / 2) * .38, .06); board.add(component);
  }
  const front = new THREE.Group(); device.add(front);
  front.add(plate(1.76, 3.8, .045, new THREE.MeshStandardMaterial({ color: 0x07110c, metalness: .4, roughness: .2 }), .21));
  const screenCanvas = document.createElement('canvas'); screenCanvas.width = 640; screenCanvas.height = 1428;
  const ctx = screenCanvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 640, 1428); gradient.addColorStop(0, '#344734'); gradient.addColorStop(.55, '#152b22'); gradient.addColorStop(1, '#242d19');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 640, 1428);
  ctx.strokeStyle = '#cce0b21c'; ctx.lineWidth = 1;
  for (let i = 0; i < 13; i++) { ctx.beginPath(); ctx.arc(475, 770, 90 + i * 35, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = '#c9dfb8'; ctx.font = '23px sans-serif'; ctx.fillText('PREM SINGH', 52, 110);
  ctx.fillStyle = '#91ad91'; ctx.font = '18px sans-serif'; ctx.fillText('MOBILE / AI / LLM EXPERIENCE DESIGN', 52, 154);
  ctx.fillStyle = '#f1f3e6'; ctx.font = 'bold 78px sans-serif'; ctx.fillText('Intent.', 52, 445); ctx.fillText('Context.', 52, 550);
  ctx.fillStyle = '#d6edab'; ctx.fillText('Experience.', 52, 655);
  ctx.strokeStyle = '#b9d69d55'; ctx.beginPath(); ctx.moveTo(52, 1000); ctx.lineTo(588, 1000); ctx.stroke();
  ctx.fillStyle = '#b6cbb2'; ctx.font = '25px sans-serif'; ctx.fillText('Engineering at the core.', 52, 1070); ctx.fillText('Intelligence with a human interface.', 52, 1120);
  ctx.fillStyle = '#8da582'; ctx.font = '19px sans-serif'; ctx.fillText('MOBILE / APPLIED AI / DUBAI', 52, 1300);
  const brandTexture = new THREE.CanvasTexture(screenCanvas); brandTexture.colorSpace = THREE.SRGBColorSpace;
  const screenMaterial = new THREE.MeshBasicMaterial({ map: brandTexture, toneMapped: false });
  const displayGeometry = new THREE.ShapeGeometry(rounded(1.64, 3.66, .16));
  const displayPositions = displayGeometry.getAttribute('position');
  const displayUVs = displayGeometry.getAttribute('uv');
  for (let i = 0; i < displayPositions.count; i++) displayUVs.setXY(i, displayPositions.getX(i) / 1.64 + .5, displayPositions.getY(i) / 3.66 + .5);
  const display = new THREE.Mesh(displayGeometry, screenMaterial); display.position.z = .065; front.add(display);
  let portfolioTexture = null;
  if (body.classList.contains('portfolio')) {
    new THREE.TextureLoader().load('./assets/FintechFlowKMP.png', texture => {
      texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      portfolioTexture = texture; screenMaterial.map = texture; screenMaterial.needsUpdate = true; schedule();
    });
  }
  const notch = new THREE.Mesh(new THREE.CapsuleGeometry(.027, .33, 3, 8), darkMetal); notch.rotation.z = Math.PI / 2; notch.position.set(0, 1.73, .09); front.add(notch);
  const glass = plate(1.75, 3.78, .012, new THREE.MeshPhysicalMaterial({ color: 0xc8e9ef, metalness: .1, roughness: .15, transparent: true, opacity: .13, depthWrite: false }), .2); device.add(glass);
  const edgeStrip = new THREE.Mesh(new THREE.BoxGeometry(.015, 2.65, .025), new THREE.MeshStandardMaterial({ color: 0xb7e9e8, emissive: 0x75a8b9, emissiveIntensity: .8, metalness: .55, roughness: .25 })); edgeStrip.position.set(-.947, 0, .03); device.add(edgeStrip);
  // Floating rounded surfaces supply real parallax behind the main device.
  const satellites = new THREE.Group(); scene.add(satellites);
  for (let i = 0; i < 3; i++) {
    const panel = plate(1.1 + i * .15, .74, .07, i === 1 ? circuitMaterial : darkMetal, .1);
    panel.position.set(i === 1 ? 1.48 : -1.35, i === 0 ? 1.45 : i === 1 ? -.8 : -1.15, -.65 - i * .12);
    panel.rotation.set(.12, i % 2 ? -.4 : .35, i % 2 ? .17 : -.22);
    for (let n = 0; n < 3; n++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(.65 - n * .1, .025, .012), gold); line.position.set(-.06, .18 - n * .15, .065); panel.add(line);
    }
    satellites.add(panel);
  }
  const haloGroup = new THREE.Group(); scene.add(haloGroup);
  for (let i = 0; i < 2; i++) {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(2.45 + i * .2, .009, 6, 140), new THREE.MeshBasicMaterial({ color: 0x8cbcc9, transparent: true, opacity: .2 - i * .05 }));
    halo.rotation.set(.7 + i * .3, .45, -.35); halo.position.z = -.9; haloGroup.add(halo);
  }
  // Original conceptual intelligence field. These particles do not represent live model traffic.
  const neural = new THREE.Group(); scene.add(neural);
  const neuralColor = new THREE.Color(0x91deee);
  const nodeMaterial = new THREE.MeshStandardMaterial({ color: 0x9fe6f4, emissive: 0x43b7d9, emissiveIntensity: 1.25, metalness: .35, roughness: .23 });
  const filamentMaterial = new THREE.MeshStandardMaterial({ color: 0xbee8ff, emissive: 0x326d99, emissiveIntensity: .65, metalness: .6, roughness: .2 });
  const intelligenceCore = new THREE.Mesh(new THREE.IcosahedronGeometry(.39, 2), new THREE.MeshPhysicalMaterial({ color: 0x163a4b, metalness: .82, roughness: .2, clearcoat: 1, iridescence: 1 }));
  neural.add(intelligenceCore);
  const filament = new THREE.Mesh(new THREE.TorusKnotGeometry(.5, .026, 150, 8, 2, 5), filamentMaterial); neural.add(filament);
  const orbitGeometry = new THREE.TorusGeometry(.81, .008, 6, 120);
  const fieldOrbits = new THREE.Group(); neural.add(fieldOrbits);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(orbitGeometry, new THREE.MeshBasicMaterial({ color: 0x87d7e8, transparent: true, opacity: .22 }));
    ring.rotation.set(.4 + i * .8, .3 + i * .65, i * .6); fieldOrbits.add(ring);
  }
  const nodeGeometry = new THREE.SphereGeometry(.025, 7, 5);
  const nodePoints = [];
  const neuralNodes = [];
  for (let i = 0; i < 44; i++) {
    const y = 1 - i / 43 * 2; const radius = Math.sqrt(Math.max(0, 1 - y * y)); const theta = i * 2.399963;
    const position = new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius).multiplyScalar(1.1);
    nodePoints.push(position);
    const node = new THREE.Mesh(nodeGeometry, nodeMaterial); node.position.copy(position); neural.add(node); neuralNodes.push(node);
  }
  const edges = [];
  const edgePairs = [];
  nodePoints.forEach((a, i) => nodePoints.forEach((b, j) => {
    if (j > i && a.distanceTo(b) < .68) { edges.push(a.x, a.y, a.z, b.x, b.y, b.z); edgePairs.push([i, j]); }
  }));
  const edgeGeometry = new THREE.BufferGeometry(); edgeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(edges, 3));
  const networkMaterial = new THREE.LineBasicMaterial({ color: 0x74c3df, transparent: true, opacity: .28 });
  neural.add(new THREE.LineSegments(edgeGeometry, networkMaterial));
  const glowCanvas = document.createElement('canvas'); glowCanvas.width = glowCanvas.height = 256;
  const glowContext = glowCanvas.getContext('2d');
  const glow = glowContext.createRadialGradient(128, 128, 0, 128, 128, 128);
  glow.addColorStop(0, '#e2fbff55'); glow.addColorStop(.25, '#bceeff22'); glow.addColorStop(.65, '#61bdff0b'); glow.addColorStop(1, '#61bdff00');
  glowContext.fillStyle = glow; glowContext.fillRect(0, 0, 256, 256);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);
  const glowMaterial = new THREE.SpriteMaterial({ map: glowTexture, color: 0x90d8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .75 });
  const glowSprite = new THREE.Sprite(glowMaterial); glowSprite.scale.set(3.2, 3.2, 1); neural.add(glowSprite);
  const intelligenceLight = new THREE.PointLight(0x78bfea, 22, 12, 2); intelligenceLight.position.set(-2, 2, 3); scene.add(intelligenceLight);
  const signals = new THREE.Group(); scene.add(signals);
  const signalMaterial = new THREE.MeshBasicMaterial({ color: 0xa9edff });
  const signalGeometry = new THREE.SphereGeometry(.026, 7, 5);
  for (let i = 0; i < 5; i++) signals.add(new THREE.Mesh(signalGeometry, signalMaterial));
  const route = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
  const routeGeometry = new THREE.BufferGeometry();
  const routeLine = new THREE.Line(routeGeometry, new THREE.LineBasicMaterial({ color: 0x7bc5dc, transparent: true, opacity: .24 })); scene.add(routeLine);
  let routeStage = '';
  let morphology = 0;
  const predictionPoint = new THREE.Vector3();
  const starPositions = [];
  for (let i = 0; i < 110; i++) starPositions.push(Math.sin(i * 13.37) * 3.8, Math.cos(i * 7.23) * 2.8, -1.5 - (i % 11) * .22);
  const starGeometry = new THREE.BufferGeometry(); starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0x9cc6df, size: .012, transparent: true, opacity: .48 })); scene.add(stars);
  // Personal opening: a silver-blue sculpture, distinct from the portfolio's model field.
  const identitySculpture = new THREE.Group(); scene.add(identitySculpture);
  const brass = new THREE.MeshPhysicalMaterial({color:0x83bcc9,metalness:.9,roughness:.2,clearcoat:1,clearcoatRoughness:.18});
  const champagne = new THREE.MeshPhysicalMaterial({color:0xc1edea,metalness:.85,roughness:.19,clearcoat:1,clearcoatRoughness:.18});
  const identityStone = new THREE.Mesh(new THREE.IcosahedronGeometry(.98,3),new THREE.MeshPhysicalMaterial({color:0x162937,metalness:.62,roughness:.3,clearcoat:1}));
  identitySculpture.add(identityStone);
  const identityBands = [];
  for(let i=0;i<3;i++){
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.37+i*.18,.075-i*.011,10,112,Math.PI*(1.7+i*.08)),i===1?champagne:brass);
    band.rotation.set(.62+i*.8,.18+i*.7,-.35+i*.45);
    identitySculpture.add(band);identityBands.push(band);
  }
  const identityRing = new THREE.Mesh(new THREE.TorusGeometry(2.05,.007,6,120),new THREE.MeshBasicMaterial({color:0x85cada,transparent:true,opacity:.2}));
  identityRing.rotation.set(.8,.5,-.3);identitySculpture.add(identityRing);
  const contact = new THREE.Group(); scene.add(contact);
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.1, .085, 170, 12, 2, 3), metal); contact.add(knot);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.52, 0), new THREE.MeshStandardMaterial({ color: 0xb7e9e8, metalness: .65, roughness: .22 })); contact.add(core);
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(.8, 0), new THREE.MeshBasicMaterial({ color: 0x9acdd9, wireframe: true, transparent: true, opacity: .32 })); contact.add(wire);
  let viewWidth = 1, viewHeight = 1, active = null, boundsDirty = true;
  let aimX = 0, aimY = 0, mouseX = 0, mouseY = 0, spin = 0, separation = 1, last = 0, frame = 0;
  const mobileFrames = matchMedia('(max-width: 767px), (pointer: coarse)');
  function resize() {
    viewWidth = innerWidth; viewHeight = innerHeight;
    renderer.setSize(viewWidth, viewHeight, false); boundsDirty = true; schedule();
  }
  function selectAnchor() {
    let bestArea = 0; active = null;
    anchors.forEach(anchor => {
      if (anchor.element.closest('details:not([open]),[hidden]')) return;
      const box = anchor.element.getBoundingClientRect();
      const w = Math.max(0, Math.min(viewWidth, box.right) - Math.max(0, box.left));
      const h = Math.max(0, Math.min(viewHeight, box.bottom) - Math.max(90, box.top));
      const area = w * h;
      if (area > bestArea && box.width > 0 && box.height > 0) { bestArea = area; active = { ...anchor, box }; }
    });
    boundsDirty = false;
  }
  function schedule() { if (!frame && !document.hidden) frame = requestAnimationFrame(render); }
  function render(time) {
    frame = 0;
    if (mobileFrames.matches && !paused && !overlayPaused && !boundsDirty && time-last<32) { frame=requestAnimationFrame(render); return; }
    if (boundsDirty) selectAnchor();
    renderer.setScissorTest(false); renderer.clear();
    if (!active) { body.dataset.worldStage = 'rest'; return; }
    const delta = Math.min((time - last) / 1000 || 0, .05); last = time;
    if (!paused && !overlayPaused) {
      spin += delta;
      const ease = 1 - Math.exp(-delta * 8);
      mouseX += (aimX - mouseX) * ease; mouseY += (aimY - mouseY) * ease;
    }
    const box = active.box; const layers = active.stage === 'layers'; const orbit = active.stage === 'orbit'; const intelligence = active.stage === 'intelligence'; const identity = active.stage === 'identity'; const hero = active.stage === 'hero'; const showNeural = intelligence || hero;
    body.dataset.worldStage = active.stage;
    device.visible = !orbit && !identity; satellites.visible = false; haloGroup.visible = !orbit && !identity; contact.visible = orbit; identitySculpture.visible = identity;
    neural.visible = stars.visible = showNeural; signals.visible = routeLine.visible = showNeural && !identity;
    intelligenceLight.intensity = showNeural ? 22 : 0;
    const desiredTexture = intelligence ? brandTexture : (portfolioTexture || brandTexture);
    if (screenMaterial.map !== desiredTexture) { screenMaterial.map = desiredTexture; screenMaterial.needsUpdate = true; }
    const targetSeparation = layers && exploded ? 1 : hero ? .12 : 0;
    separation = paused || reduced.matches ? targetSeparation : separation + (targetSeparation - separation) * (1 - Math.exp(-delta * 5.3));
    board.position.z = .03 + separation * .48;
    front.position.z = .14 + separation * 1.12;
    glass.position.z = .2 + separation * 1.62; glass.visible = layers;
    const t = spin;
    const heroTravel = Math.max(-1,Math.min(1,(viewHeight*.5-box.top-box.height*.5)/viewHeight));
    identitySculpture.position.set(0,.12+Math.sin(t*.38)*.06,0);
    identitySculpture.rotation.set(.12+mouseY*.12,t*.045+mouseX*.22,-.2+heroTravel*.06);
    identityStone.rotation.y=t*-.035;
    identityBands.forEach((band,i)=>{band.rotation.z=-.35+i*.45+Math.sin(t*.18+i)*.14;});
    device.position.set(layers ? -.18 : intelligence ? 1.15 : .42, (intelligence ? -.2 : -.08) + Math.sin(t * .55) * .06, layers ? -.2 : .05);
    device.rotation.set(layers ? -.22 : -.08 + mouseY * .05 + (hero ? heroTravel*.04 : 0), (layers ? -.82 : -.38) + mouseX * .16 + Math.sin(t * .22) * .045, layers ? -.19 : .12);
    device.scale.setScalar(layers ? .85 : intelligence ? .76 : 1);
    const phase = aiStep === 'response' ? 1 : aiStep === 'prediction' ? 2 : aiStep === 'review' ? 3 : 0;
    const phaseColors = [0x8bdced, 0xb5a5f5, 0x9bdfbd, 0xa0d0e0];
    neuralColor.setHex(identity ? 0xade8e8 : phaseColors[phase]);
    nodeMaterial.color.copy(neuralColor); nodeMaterial.emissive.copy(neuralColor).multiplyScalar(.4);
    networkMaterial.color.copy(neuralColor); filamentMaterial.color.copy(neuralColor); glowMaterial.color.copy(neuralColor); signalMaterial.color.copy(neuralColor);
    const targetMorphology = intelligence && phase === 2 ? 1 : 0;
    morphology = paused || reduced.matches ? targetMorphology : morphology + (targetMorphology - morphology) * (1 - Math.exp(-delta * 5));
    neuralNodes.forEach((node, i) => {
      predictionPoint.set((i / 43 - .5) * 2.6, Math.sin(i * .16) * .45 + i * .018 - .38, Math.cos(i * .14) * .4);
      node.position.copy(nodePoints[i]).lerp(predictionPoint, morphology);
    });
    const edgePositions = edgeGeometry.getAttribute('position');
    edgePairs.forEach(([a, b], i) => {
      const first = neuralNodes[a].position; const second = neuralNodes[b].position;
      edgePositions.setXYZ(i * 2, first.x, first.y, first.z); edgePositions.setXYZ(i * 2 + 1, second.x, second.y, second.z);
    });
    edgePositions.needsUpdate = true;
    neural.position.set(identity ? 0 : intelligence ? -.75 : -1.25, identity ? .1 : intelligence ? .2 : .9, -.35);
    neural.scale.setScalar(identity ? 1.75 : intelligence ? 1.28 + phase * .03 : .82);
    neural.rotation.set(.15 + mouseY * .12, t * .1 + mouseX * .16, .18);
    filament.rotation.set(t * .09, t * -.12, .4); intelligenceCore.rotation.y = t * -.14; fieldOrbits.rotation.z = t * .06;
    stars.rotation.y = t * .018;
    if (showNeural && routeStage !== active.stage) {
      routeStage = active.stage;
      route.v0.set(intelligence ? -.75 : -1.25, intelligence ? .2 : .9, -.1);
      route.v1.set(intelligence ? .15 : -.3, intelligence ? 1.25 : 1.3, .75);
      route.v2.set(intelligence ? .9 : .15, -.4, .35);
      routeGeometry.setFromPoints(route.getPoints(50));
    }
    signals.children.forEach((signal, i) => route.getPoint((t * .12 + i / 5) % 1, signal.position));
    satellites.children.forEach((panel, i) => { panel.position.y = (i === 0 ? 1.45 : i === 1 ? -.8 : -1.15) + Math.sin(t * .6 + i) * .07; });
    haloGroup.rotation.z = Math.sin(t * .13) * .05;
    contact.rotation.set(.28 + mouseY * .1, t * .12 + mouseX * .25, .25);
    core.rotation.y = t * -.18; wire.rotation.x = t * .15;
    const narrow = box.width < 450;
    camera.position.z = identity ? (narrow ? 7.5 : 7.6) : orbit ? 6.9 : layers ? (narrow ? 9.2 : 8.7) : intelligence ? (narrow ? 8.8 : 8.1) : (narrow ? 9.1 : 8.5);
    camera.aspect = box.width / box.height; camera.updateProjectionMatrix();
    renderer.setViewport(box.left, viewHeight - box.bottom, box.width, box.height);
    renderer.setScissor(Math.max(0, box.left), Math.max(0, viewHeight - box.bottom), Math.min(box.width, viewWidth - Math.max(0, box.left)), Math.min(box.height, viewHeight - Math.max(0, box.top)));
    renderer.setScissorTest(true); renderer.render(scene, camera); renderer.setScissorTest(false);
    body.classList.add('world-ready');
    if (!overlayPaused && (!paused || Math.abs(targetSeparation - separation) > .002 || Math.abs(targetMorphology - morphology) > .002)) frame = requestAnimationFrame(render);
  }
  anchors.forEach(anchor => {
    anchor.element.addEventListener('pointermove', event => {
      if (paused || reduced.matches || event.pointerType === 'touch') return;
      const box = anchor.element.getBoundingClientRect();
      aimX = (event.clientX - box.left) / box.width - .5; aimY = (event.clientY - box.top) / box.height - .5; schedule();
    }, { passive: true });
    anchor.element.addEventListener('pointerleave', () => { aimX = aimY = 0; schedule(); });
  });
  function layoutChanged() { boundsDirty = true; schedule(); }
  addEventListener('scroll', layoutChanged, { passive: true });
  addEventListener('resize', resize, { passive: true });
  addEventListener('prem-layout-change', layoutChanged);
  addEventListener('prem-motion-change', event => { paused = event.detail.paused; schedule(); });
  addEventListener('prem-overlay-change', event => { overlayPaused = event.detail.paused; schedule(); });
  addEventListener('prem-ai-step-change', event => { aiStep = event.detail.step; schedule(); });
  addEventListener('prem-assembly-change', event => { exploded = event.detail.exploded; schedule(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && frame) { cancelAnimationFrame(frame); frame = 0; } else layoutChanged();
  });
  const resizeObserver = new ResizeObserver(layoutChanged); anchors.forEach(anchor => resizeObserver.observe(anchor.element));
  document.querySelectorAll('details').forEach(details => details.addEventListener('toggle', layoutChanged));
  document.fonts.ready.then(layoutChanged);
  addEventListener('pagehide', event => {
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    if (!event.persisted) { resizeObserver.disconnect(); renderer.dispose(); }
  });
  addEventListener('pageshow', layoutChanged);
  resize();
} catch {
  body.classList.add('world-static');
}
