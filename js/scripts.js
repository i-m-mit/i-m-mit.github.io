const menu = document.querySelector('.menu');
menu.hidden = false;
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', menu.getAttribute('aria-expanded') !== 'true');
});
document.querySelector('nav').addEventListener('click', () => menu.setAttribute('aria-expanded', 'false'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    menu.setAttribute('aria-expanded', 'false');
    menu.focus();
  }
});

const dialog = document.querySelector('dialog');
if (dialog.showModal) {
  document.querySelectorAll('article a').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      const story = document.querySelector(link.hash).cloneNode(true);
      story.removeAttribute('id');
      story.querySelector('h2').id = 'story-title';
      dialog.querySelector('.story').replaceChildren(story);
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}

// Sample a tube around a trefoil. The tangent and two perpendicular
// unit vectors define the local plane for each ring of particles.
function createKnot() {
  const points = [];
  const { sin, cos, hypot, PI } = Math;
  for (let i = 0; i < 540; i++) {
    const t = 2 * PI * i / 540;
    const x = sin(t) + 2 * sin(2*t);
    const y = cos(t) - 2 * cos(2*t);
    const z = -1.2 * sin(3*t);
    const dx = cos(t) + 4 * cos(2*t);
    const dy = -sin(t) + 4 * sin(2*t);
    const dz = -3.6 * cos(3*t);
    const flat = hypot(dx, dy);
    const length = hypot(flat, dz);
    for (let j = 0; j < 92; j++) {
      const a = 2 * PI * j / 92 + t * 2;
      const r = .86 + .09 * sin(3*a + 4*t);
      const u = r * cos(a), v = r * sin(a);
      points.push([
        x - u*dy/flat - v*dx*dz/(flat*length),
        y + u*dx/flat - v*dy*dz/(flat*length),
        z + v*flat/length
      ]);
    }
  }
  return points;
}

function animateKnot(canvas) {
  const ctx = canvas.getContext('2d');
  const control = document.querySelector('.playback');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const points = createKnot();
  let playing = !motion.matches, visible = false;
  let frame, last = 0, phase = 0;

  function draw() {
    const {sin, cos} = Math;
    const tilt = .38 + .18 * sin(phase);
    const turn = -.45 + .26 * sin(phase * .7);
    const ct = cos(tilt), st = sin(tilt), cr = cos(turn), sr = sin(turn);
    // Keep every pose inside the canvas as the knot rotates.
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (let i = 0; i < points.length; i += 5) {
      const [x, y, z] = points[i];
      const height = y*ct - z*st;
      const px = x*cr - height*sr, py = x*sr + height*cr;
      left = Math.min(left, px);
      right = Math.max(right, px);
      top = Math.min(top, py);
      bottom = Math.max(bottom, py);
    }
    const scale = .96 * Math.min(canvas.width/(right-left), canvas.height/(bottom-top));
    const cx = (canvas.width - (left+right)*scale)/2;
    const cy = (canvas.height - (top+bottom)*scale)/2;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#123eff';
    for (const [x, y, z] of points) {
      const height = y*ct - z*st;
      const depth = y*st + z*ct;
      const px = (x*cr - height*sr) * scale + cx;
      const py = (x*sr + height*cr) * scale + cy;
      const size = (1.7 + depth*.26) * canvas.width / 550;
      ctx.globalAlpha = .57 + depth*.165;
      ctx.fillRect(px, py, size, size);
    }
  }

  function tick(now) {
    if (now - last >= 32) {
      phase += Math.min(now - last, 60) / 3200;
      draw();
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(frame);
    if (visible && playing) frame = requestAnimationFrame(tick);
    control.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
    control.querySelector('path').setAttribute('d', playing ? 'M8 6v12m8-12v12' : 'M7 5v14l11-7Z');
  }

  new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(canvas);
  control.hidden = false;
  control.addEventListener('click', () => { playing = !playing; update(); });
  motion.addEventListener('change', () => { playing = !motion.matches; update(); });
}
animateKnot(document.querySelector('canvas'));
