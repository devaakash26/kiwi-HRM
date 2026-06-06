"use client";

import { useEffect, useRef } from "react";

interface Dot { x: number; y: number; p: number; s: number; }
interface Line { y: number; vy: number; amp: number; freq: number; phase: number; }

export default function BannerCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = containerRef.current;
    const cv = canvasRef.current;
    if (!wrap || !cv) return;

    const ctx = cv.getContext("2d");
    if (!ctx) return;

    // Capture as non-nullable locals for use inside nested functions
    const canvas = cv;
    const container = wrap;
    const c = ctx;

    let W = 0, H = 0, tt = 0;
    let mx = -999, my = -999;
    let dots: Dot[] = [];
    let rafId = 0;

    const lines: Line[] = Array.from({ length: 5 }, (_, i) => ({
      y: 0.1 + i * 0.18,
      vy: (Math.random() - 0.5) * 0.0003,
      amp: 0.04 + Math.random() * 0.04,
      freq: 0.8 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
    }));

    function mkDots() {
      dots = [];
      const gx = Math.ceil(W / 36), gy = Math.ceil(H / 36);
      for (let i = 0; i <= gx; i++)
        for (let j = 0; j <= gy; j++)
          dots.push({ x: i * 36, y: j * 36, p: Math.random() * Math.PI * 2, s: 0.25 + Math.random() * 0.5 });
    }

    function resize() {
      W = canvas.width = container.offsetWidth;
      H = canvas.height = container.offsetHeight;
      mkDots();
    }

    function draw() {
      tt += 0.006;
      c.clearRect(0, 0, W, H);
      c.fillStyle = "#07070e";
      c.fillRect(0, 0, W, H);

      // Right bloom
      let g = c.createRadialGradient(W * 0.85, H * 0.45, 0, W * 0.85, H * 0.45, W * 0.42);
      g.addColorStop(0, "rgba(72,42,170,.22)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);

      // Top-left subtle
      g = c.createRadialGradient(W * 0.05, 0, 0, W * 0.05, 0, W * 0.28);
      g.addColorStop(0, "rgba(50,30,110,.14)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);

      // Flowing light lines
      lines.forEach((l, i) => {
        l.y += l.vy;
        if (l.y < -0.1 || l.y > 1.1) l.vy *= -1;
        c.beginPath();
        for (let x = 0; x <= W; x += 3) {
          const y = (l.y + Math.sin(x * 0.008 * l.freq + tt * (i % 2 === 0 ? 1 : -1) + l.phase) * l.amp) * H;
          if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        const lg = c.createLinearGradient(0, 0, W, 0);
        lg.addColorStop(0, "rgba(100,70,220,0)");
        lg.addColorStop(Math.max(0.05, Math.min(0.95, 0.3 + Math.sin(tt + i) * 0.15)), "rgba(100,70,220,.06)");
        lg.addColorStop(0.7, "rgba(80,120,255,.04)");
        lg.addColorStop(1, "rgba(100,70,220,0)");
        c.strokeStyle = lg; c.lineWidth = 1; c.globalAlpha = 1; c.stroke();
      });

      // Mouse glow
      if (mx > 0) {
        g = c.createRadialGradient(mx, my, 0, mx, my, 100);
        g.addColorStop(0, "rgba(120,90,255,.15)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = g; c.fillRect(0, 0, W, H);
      }

      // Dot grid
      dots.forEach((d) => {
        const dx = d.x - mx, dy = d.y - my;
        const dist = mx > 0 ? Math.sqrt(dx * dx + dy * dy) : 9999;
        const pr = Math.max(0, 1 - dist / 85);
        const a = 0.05 + Math.sin(tt * d.s + d.p) * 0.02 + pr * 0.45;
        c.globalAlpha = a;
        c.beginPath();
        c.arc(d.x, d.y, pr > 0.06 ? 1.3 : 0.7, 0, Math.PI * 2);
        c.fillStyle = pr > 0.04 ? "rgba(170,145,255,1)" : "rgba(255,255,255,.85)";
        c.fill();
      });

      c.globalAlpha = 1;
      rafId = requestAnimationFrame(draw);
    }

    const onMove = (e: MouseEvent) => {
      const r = container.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    };
    const onLeave = () => { mx = -999; my = -999; };

    resize();
    draw();

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    container.addEventListener("mousemove", onMove);
    container.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener("mousemove", onMove);
      container.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
