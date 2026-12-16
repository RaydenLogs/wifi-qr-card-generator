/* Background spiral, trail kontinu & kursor viewfinder berputar */
window.initInteractiveCanvas = function (getAccentFn, isDarkFn) {
  const bg = document.getElementById('bg-canvas');
  const tr = document.getElementById('trail-canvas');
  if (!bg || !tr) return;

  const bCtx = bg.getContext('2d');
  const tCtx = tr.getContext('2d');
  const isFine = window.matchMedia('(pointer: fine)').matches;

  let w, h, dpr, trail = [], cachedHex = '', cachedRgb = '255, 85, 0';
  const mouse = { x: -999, y: -999, active: false };

  const getRgb = () => {
    const hex = getAccentFn();
    if (hex !== cachedHex) {
      cachedHex = hex;
      const c = hex.replace('#', '');
      cachedRgb = `${parseInt(c.substring(0, 2), 16) || 255}, ${parseInt(c.substring(2, 4), 16) || 85}, ${parseInt(c.substring(4, 6), 16) || 0}`;
    }
    return cachedRgb;
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    [bg, tr].forEach((c) => {
      c.width = w * dpr;
      c.height = h * dpr;
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
    });
    bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  /* Interpolasi titik trail agar menyambung halus tanpa putus */
  if (isFine) {
    document.documentElement.classList.add('custom-cursor');

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const x = e.clientX;
      const y = e.clientY;

      if (mouse.active) {
        const dist = Math.hypot(x - mouse.x, y - mouse.y);
        const steps = Math.min(28, Math.max(1, Math.ceil(dist / 3)));
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          trail.push({
            x: mouse.x + (x - mouse.x) * t,
            y: mouse.y + (y - mouse.y) * t,
            life: 1
          });
        }
      } else {
        trail.push({ x, y, life: 1 });
      }

      if (trail.length > 75) trail.splice(0, trail.length - 75);
      mouse.x = x;
      mouse.y = y;
      mouse.active = true;
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      mouse.active = false;
    });
  }

  let tick = 0;
  let cursorAngle = 0;

  function render() {
    if (!document.hidden) {
      tick += 0.02;
      cursorAngle += 0.035;
      const rgb = getRgb();

      /* Render spiral background */
      bCtx.clearRect(0, 0, w, h);
      bCtx.save();
      bCtx.translate(w * 0.78, h * 0.30);
      bCtx.rotate(tick * 0.22);
      bCtx.strokeStyle = `rgba(${rgb}, 0.26)`;
      bCtx.lineWidth = 2.4;
      for (let i = 0; i < 7; i++) {
        bCtx.beginPath();
        bCtx.ellipse(0, 0, 80 + i * 19, 175 + i * 19, (i * Math.PI) / 7, 0, Math.PI * 2);
        bCtx.stroke();
      }
      bCtx.restore();

      /* Render smooth continuous trail & spinning viewfinder cursor */
      tCtx.clearRect(0, 0, w, h);

      if (trail.length > 1) {
        tCtx.lineCap = 'round';
        tCtx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          tCtx.beginPath();
          tCtx.moveTo(p0.x, p0.y);
          tCtx.lineTo(p1.x, p1.y);
          tCtx.lineWidth = Math.max(0.8, p1.life * 4.5);
          tCtx.strokeStyle = `rgba(${rgb}, ${p1.life * 0.45})`;
          tCtx.stroke();
        }
      }

      for (let i = 0; i < trail.length; i++) trail[i].life -= 0.045;
      trail = trail.filter((p) => p.life > 0);

      if (isFine && mouse.active) {
        const bracketColor = isDarkFn() ? '#f4f4f6' : '#121316';
        const half = 11;
        const arm = 5.5;

        tCtx.save();
        tCtx.translate(mouse.x, mouse.y);

        /* 4 sudut viewfinder berputar */
        tCtx.save();
        tCtx.rotate(cursorAngle);
        tCtx.strokeStyle = bracketColor;
        tCtx.lineWidth = 2;
        tCtx.lineCap = 'square';
        tCtx.beginPath();
        tCtx.moveTo(-half, -half + arm); tCtx.lineTo(-half, -half); tCtx.lineTo(-half + arm, -half);
        tCtx.moveTo(half - arm, -half); tCtx.lineTo(half, -half); tCtx.lineTo(half, -half + arm);
        tCtx.moveTo(-half, half - arm); tCtx.lineTo(-half, half); tCtx.lineTo(-half + arm, half);
        tCtx.moveTo(half - arm, half); tCtx.lineTo(half, half); tCtx.lineTo(half, half - arm);
        tCtx.stroke();
        tCtx.restore();

        /* Dot tengah warna aksen */
        tCtx.beginPath();
        tCtx.arc(0, 0, 2.6, 0, Math.PI * 2);
        tCtx.fillStyle = `rgb(${rgb})`;
        tCtx.fill();

        tCtx.restore();
      }
    }
    requestAnimationFrame(render);
  }
  render();
};
