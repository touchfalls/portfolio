import * as T from './three.min.js';

function sticker(item) {
  const paper = document.createElement('canvas');
  paper.width = 900;
  paper.height = 540;
  const ctx = paper.getContext('2d');
  ctx.fillStyle = '#edece4';
  ctx.fillRect(0, 0, 900, 540);
  ctx.fillStyle = getComputedStyle(item).getPropertyValue('--accent-bar');
  ctx.fillRect(0, 0, 900, 96);
  ctx.fillStyle = '#fff';
  ctx.font = '600 52px Onest, sans-serif';
  ctx.fillText(item.querySelector('.cart-label-title').textContent, 27, 66, 570);
  ctx.font = '500 29px Onest, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(item.querySelector('.cart-label-code').textContent, 874, 59, 235);
  ctx.globalCompositeOperation = 'multiply';
  ctx.filter = getComputedStyle(item.querySelector('img')).filter;
  ctx.drawImage(item.querySelector('img'), 240, 108, 420, 420);
  const texture = new T.CanvasTexture(paper);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export async function mount(viewport, items) {
  const stage = viewport.querySelector('.rack-stage');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true });
  if (!context) return;
  await Promise.all([document.fonts.ready, ...items.map(item => item.querySelector('img').decode())]);
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.autoClear = false;
  const camera = new T.PerspectiveCamera(14);
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xfffaf0, 2.3);
  key.position.set(-2, 4, 5);
  scene.add(key, new T.HemisphereLight(0xffffff, 0x75768a, 1.05));

  // All dimensions are in millimetres. Each shell is a single closed mesh.
  const shell = new T.RoundedBoxGeometry(110, 72, 10, 4, 1.55);
  const connector = new T.RoundedBoxGeometry(95, 10, 8, 2, .65);
  const socket = new T.RoundedBoxGeometry(4.6, .5, 3.2, 2, .22);
  const recess = new T.RoundedBoxGeometry(96, 59, 1, 2, .45);
  const print = new T.PlaneGeometry(94, 56.4);
  const dark = new T.MeshStandardMaterial({ color: 0x171719 });
  const models = items.map(item => {
    const group = new T.Group();
    const plastic = new T.MeshStandardMaterial({ roughness: .58 });
    function part(geometry, material, x, y, z) {
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      group.add(mesh);
    }
    part(shell, plastic, 0, 0, 0);
    part(connector, plastic, 0, -34, 0);
    for (const x of [-44, 44]) part(socket, dark, x, 35.9, 0);
    part(recess, dark, 0, 1, 4.65);
    part(print, new T.MeshStandardMaterial({ map: sticker(item), roughness: .48 }), 0, 1, 5.2);
    return { item, group, plastic, body: item.querySelector('.cart-body'), link: item.querySelector('a') };
  });

  const flip = new DOMMatrix().scale(1, -1, 1);
  let frame = 0;
  function schedule() {
    if (!frame && !context.isContextLost()) frame = requestAnimationFrame(draw);
  }
  function draw() {
    frame = 0;
    const rect = canvas.getBoundingClientRect();
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
    }
    renderer.clear();
    // Use the same animated transforms as the hit targets and the CSS fallback.
    const layers = viewport.dataset.mode === 'open'
      ? [...models].sort((a, b) => b.item.inert - a.item.inert)
      : models;
    for (const { item, group, plastic, body, link } of layers) {
      const box = link.getBoundingClientRect();
      if (box.bottom < rect.top - body.clientHeight || box.top > rect.bottom) continue;
      const style = getComputedStyle(item);
      const pose = new DOMMatrix(style.transform).multiply(new DOMMatrix(getComputedStyle(body).transform));
      // CSS points down the Y axis, Three.js points up.
      group.matrix.fromArray(flip.multiply(pose).multiply(flip).toFloat32Array());
      group.quaternion.setFromRotationMatrix(group.matrix);
      plastic.color.set(style.getPropertyValue('--shell').trim());
      const x = box.left + box.width / 2 - rect.left;
      const visual = body.parentElement.getBoundingClientRect();
      const y = visual.top + visual.height / 2 - rect.top;
      camera.position.z = height * 55 / (link.offsetWidth * Math.tan(Math.PI * 7 / 180));
      // Keep submillimetre label and socket details distinct in the depth buffer.
      camera.near = camera.position.z - 100;
      camera.far = camera.position.z + 100;
      camera.setViewOffset(width, height, width / 2 - x, height / 2 - y, width, height);
      renderer.clearDepth();
      scene.add(group);
      renderer.render(scene, camera);
      scene.remove(group);
    }
    stage.classList.add('rendered');
    if (stage.getAnimations({ subtree: true }).some(a => a.playState === 'running')) schedule();
  }
  canvas.className = 'rack-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  for (const event of ['transitionrun', 'animationstart', 'transitionend', 'animationend']) stage.addEventListener(event, schedule);
  new ResizeObserver(schedule).observe(canvas);
  new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new MutationObserver(schedule).observe(viewport, { attributes: true, attributeFilter: ['data-mode'] });
  canvas.addEventListener('webglcontextlost', () => {
    stage.classList.remove('rendered');
    cancelAnimationFrame(frame);
    frame = 0;
  });
  canvas.addEventListener('webglcontextrestored', schedule);
  schedule();
}
