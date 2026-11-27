import { useEffect, useRef } from 'react';

const TRAIL_LENGTH = 28; // tail length (more points = longer tail)
const TAIL_WIDTH = 3.2; // max tail thickness (near the head)
const HEAD_GLOW = 7; // size of the glowing head

export default function SparkleCursor() {
  const ref = useRef(null);

  useEffect(() => {
    // Disable on touch devices and for users who prefer reduced motion
    const noHover = window.matchMedia('(pointer: coarse)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (noHover || reduce) return;

    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w, h, raf;
    let started = false;

    const mouse = { x: 0, y: 0 }; // real pointer position
    const head = { x: 0, y: 0 }; // meteor head (follows the pointer with a slight lag)
    const trail = []; // recent head positions, oldest first
    const embers = []; // tiny sparks shed by the meteor

    // Keep the canvas sharp and sized to the window
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!started) {
        // Start at the pointer so the tail doesn't fly in from the corner
        head.x = mouse.x;
        head.y = mouse.y;
        started = true;
      }
    };

    // Draw a smooth curve through a list of points
    // (quadratic curves between midpoints remove the jagged corners)
    const smoothTo = (pts) => {
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2;
        const my = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    };

    // Draw one tapered tail shape: thick near the head, thin at the back.
    // scale      -> multiplies the tail width
    // colorStops -> gradient from the tail tip (0) to the head (1)
    // blur       -> glow strength (0 = no glow)
    const drawTail = (scale, colorStops, blur, blurColor) => {
      const n = trail.length;
      if (n < 3) return;

      // Build the left and right edges by offsetting each point
      // sideways along its normal; the offset grows toward the head
      const left = [];
      const right = [];
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1); // 0 at the tail tip, 1 at the head
        const a = trail[Math.max(i - 1, 0)];
        const b = trail[Math.min(i + 1, n - 1)];
        let nx = -(b.y - a.y); // normal vector (perpendicular to travel direction)
        let ny = b.x - a.x;
        const len = Math.hypot(nx, ny) || 1;
        nx /= len;
        ny /= len;
        const half = Math.pow(t, 1.6) * TAIL_WIDTH * scale; // taper curve
        left.push({ x: trail[i].x + nx * half, y: trail[i].y + ny * half });
        right.push({ x: trail[i].x - nx * half, y: trail[i].y - ny * half });
      }

      // Colour fades along the length of the tail
      const grad = ctx.createLinearGradient(
        trail[0].x, trail[0].y, trail[n - 1].x, trail[n - 1].y
      );
      colorStops.forEach(([s, c]) => grad.addColorStop(s, c));
      ctx.fillStyle = grad;
      ctx.shadowBlur = blur;
      ctx.shadowColor = blurColor;

      // Trace the left edge forward, then the right edge back, and fill
      ctx.beginPath();
      ctx.moveTo(left[0].x, left[0].y);
      smoothTo(left);
      const rev = right.slice().reverse();
      ctx.lineTo(rev[0].x, rev[0].y);
      smoothTo(rev);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
    };

    const loop = () => {
      ctx.clearRect(0, 0, w, h);

      if (started) {
        // Head eases toward the pointer; this lag is what curves the tail
        const px = head.x;
        const py = head.y;
        head.x += (mouse.x - head.x) * 0.4;
        head.y += (mouse.y - head.y) * 0.4;
        const speed = Math.hypot(head.x - px, head.y - py);

        // Record the position and keep only the latest points
        trail.push({ x: head.x, y: head.y });
        while (trail.length > TRAIL_LENGTH) trail.shift();

        // When the mouse stops, pull the tail into the head
        if (speed < 0.4 && trail.length > 2) trail.shift();
        if (speed < 0.4 && trail.length > 2) trail.shift();

        // Faster movement = longer, thicker tail
        const k = Math.min(speed / 14, 1);

        // 'lighter' blending makes overlapping glows add up like real light
        ctx.globalCompositeOperation = 'lighter';

        // Layer 1: wide orange outer glow
        drawTail(
          0.7 + k * 0.8,
          [
            [0, 'rgba(255,90,20,0)'],
            [0.6, 'rgba(255,130,40,0.28)'],
            [1, 'rgba(255,190,100,0.6)'],
          ],
          8,
          'rgba(255,120,30,0.7)'
        );

        // Layer 2: thin white-yellow hot core
        drawTail(
          0.32 + k * 0.3,
          [
            [0, 'rgba(255,220,150,0)'],
            [0.7, 'rgba(255,235,190,0.55)'],
            [1, 'rgba(255,255,255,0.95)'],
          ],
          0,
          'transparent'
        );

        // Occasionally shed a tiny ember while moving fast
        if (speed > 3 && Math.random() < 0.5) {
          embers.push({
            x: head.x,
            y: head.y,
            vx: (Math.random() - 0.5) * 0.9 - (head.x - px) * 0.06,
            vy: (Math.random() - 0.5) * 0.9 - (head.y - py) * 0.06,
            life: 1,
            decay: 0.04 + Math.random() * 0.03,
            size: 0.6 + Math.random() * 0.9,
          });
          if (embers.length > 40) embers.shift();
        }

        // Update and draw embers; remove them when they fade out
        for (let i = embers.length - 1; i >= 0; i--) {
          const e = embers[i];
          e.x += e.vx;
          e.y += e.vy;
          e.life -= e.decay;
          if (e.life <= 0) {
            embers.splice(i, 1);
            continue;
          }
          ctx.fillStyle = `rgba(255,${170 + e.life * 70},90,${e.life * 0.9})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size * e.life + 0.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Small, soft glowing head
        const g = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, HEAD_GLOW);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.35, 'rgba(255,215,140,0.75)');
        g.addColorStop(1, 'rgba(255,120,30,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(head.x, head.y, HEAD_GLOW, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalCompositeOperation = 'source-over';
      }

      raf = requestAnimationFrame(loop);
    };

    resize();
    loop();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMove);

    // Clean up listeners and the animation loop when the component unmounts
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  // pointer-events-none lets clicks pass through to the page underneath
  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-50" />;
}