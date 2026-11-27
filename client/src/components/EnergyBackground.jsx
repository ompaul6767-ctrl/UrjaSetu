import { useEffect, useRef } from "react";

// solar, wind, hydro, biomass
const COLORS = ["#fbbf24", "#22d3ee", "#3b82f6", "#4ade80"];

export default function EnergyBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w, h, raf, scrollY = window.scrollY;
    const mouse = { x: -9999, y: -9999 };
    let nodes = [];

    const init = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(120, Math.floor((w * h) / 14000));
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        z: 0.3 + Math.random() * 0.7, // depth, used for scroll parallax
        r: 1.5 + Math.random() * 2,
        c: COLORS[i % 4],
      }));
    };

    const onMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    const onLeave = () => { mouse.x = mouse.y = -9999; };
    const onScroll = () => { scrollY = window.scrollY; };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const speed = 1 + Math.min(scrollY / 600, 3); // faster flow as you scroll

      // update positions
      for (const n of nodes) {
        n.x += n.vx * speed;
        n.y += n.vy * speed;
        if (n.x < 0) n.x = w; else if (n.x > w) n.x = 0;
        if (n.y < 0) n.y = h; else if (n.y > h) n.y = 0;
        // parallax: deeper nodes shift more when scrolling
        n.dx = n.x;
        n.dy = (((n.y - scrollY * n.z * 0.35) % h) + h) % h;
        // cursor repels nearby nodes
        const mx = n.dx - mouse.x, my = n.dy - mouse.y;
        const d = Math.hypot(mx, my);
        if (d < 140 && d > 0) {
          const f = (140 - d) / 140;
          n.x += (mx / d) * f * 3;
          n.y += (my / d) * f * 3;
        }
      }

      // connections between nodes
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const d = Math.hypot(a.dx - b.dx, a.dy - b.dy);
          if (d < 120) {
            ctx.strokeStyle = a.c;
            ctx.globalAlpha = (1 - d / 120) * 0.25;
            ctx.beginPath();
            ctx.moveTo(a.dx, a.dy);
            ctx.lineTo(b.dx, b.dy);
            ctx.stroke();
          }
        }
        // bright lines to the cursor
        const n = nodes[i];
        const dm = Math.hypot(n.dx - mouse.x, n.dy - mouse.y);
        if (dm < 180) {
          ctx.strokeStyle = "#ffffff";
          ctx.globalAlpha = (1 - dm / 180) * 0.5;
          ctx.beginPath();
          ctx.moveTo(n.dx, n.dy);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }

      // draw nodes with glow
      for (const n of nodes) {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = n.c;
        ctx.shadowColor = n.c;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(n.dx, n.dy, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;

      if (!reduceMotion) raf = requestAnimationFrame(draw);
    };

    init();
    draw();
    window.addEventListener("resize", init);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", init);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 -z-10 pointer-events-none bg-slate-950"
    />
  );
}