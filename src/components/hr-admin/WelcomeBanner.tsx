"use client";

import { useEffect, useRef } from "react";

interface Props {
  name: string;
  designation: string;
  hideText?: boolean;
}

export default function WelcomeBanner({ name, designation, hideText = false }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const dateStr = new Date().toLocaleDateString("en-US", {
    weekday: "short", day: "2-digit", month: "short", year: "numeric",
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    const C = canvasRef.current;
    if (!wrap || !C) return;
    const ctx = C.getContext("2d")!;

    let W = 0, H = 0, t = 0;

    interface Meteor { x: number; y: number; vx: number; vy: number; len: number; life: number; speed: number; hue: number }

    let meteors: Meteor[] = [];

    const rand = (a: number, b: number) => a + Math.random() * (b - a);

    function resize() {
      W = C!.width = wrap!.offsetWidth;
      H = C!.height = wrap!.offsetHeight;
    }
    resize();

    function makeMeteor(): Meteor {
      return {
        x: rand(W * 0.2, W),
        y: rand(-20, H * 0.4),
        vx: rand(-3, -1),
        vy: rand(0.5, 1.5),
        len: rand(60, 120),
        life: 1,
        speed: rand(0.008, 0.015),
        hue: rand(200, 320) | 0,
      };
    }
    meteors = [makeMeteor(), makeMeteor(), makeMeteor()];

    const stars: { x: number; y: number; r: number; blink: number }[] = [];
    for (let i = 0; i < 40; i++)
      stars.push({ x: rand(0, 1), y: rand(0, 1), r: rand(0.3, 1.2), blink: rand(0, Math.PI * 2) });

    function drawBackground() {
      const h1 = 220 + Math.sin(t * 0.3) * 20;
      const h2 = 270 + Math.cos(t * 0.4) * 20;
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, `hsl(${h1},55%,10%)`);
      bg.addColorStop(0.5, `hsl(${h2},60%,12%)`);
      bg.addColorStop(1, `hsl(${h1 + 30},50%,8%)`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }

    function drawStars() {
      stars.forEach((s) => {
        const alpha = 0.3 + Math.sin(t * 1.5 + s.blink) * 0.25;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
      });
    }

    function drawAurora() {
      const layers = [
        { hue: 260, yoff: 0.25, amp: 0.18, spd: 1,   alpha: 0.22 },
        { hue: 290, yoff: 0.55, amp: 0.14, spd: 1.4, alpha: 0.18 },
        { hue: 180, yoff: 0.7,  amp: 0.1,  spd: 0.8, alpha: 0.14 },
        { hue: 320, yoff: 0.35, amp: 0.12, spd: 1.7, alpha: 0.12 },
      ];
      layers.forEach((l) => {
        const pts = 60;
        ctx.beginPath();
        for (let i = 0; i <= pts; i++) {
          const x = (i / pts) * W;
          const wave = Math.sin(i * 0.15 + t * l.spd) * Math.sin(i * 0.07 + t * l.spd * 0.6) * H * l.amp;
          const y = H * l.yoff + wave;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
        const g = ctx.createLinearGradient(0, H * l.yoff - H * l.amp, 0, H * l.yoff + H * l.amp * 2);
        g.addColorStop(0, `hsla(${l.hue},100%,65%,0)`);
        g.addColorStop(0.4, `hsla(${l.hue},100%,65%,${l.alpha})`);
        g.addColorStop(1, `hsla(${l.hue},100%,40%,0)`);
        ctx.fillStyle = g;
        ctx.globalAlpha = 1;
        ctx.fill();
      });
    }

    function drawMeteors() {
      meteors.forEach((m) => {
        const alpha = Math.min(m.life * 3, 1) * 0.7;
        ctx.globalAlpha = alpha;
        const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * m.len, m.y - m.vy * m.len);
        grad.addColorStop(0, `hsl(${m.hue},100%,80%)`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * m.len, m.y - m.vy * m.len);
        ctx.stroke();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = `hsl(${m.hue},100%,90%)`;
        ctx.fill();
        m.x += m.vx; m.y += m.vy;
        m.life -= m.speed;
        if (m.life < 0) Object.assign(m, makeMeteor());
      });
    }

    function loop() {
      t += 0.012;
      ctx.clearRect(0, 0, W, H);

      drawBackground();
      drawStars();
      drawAurora();
      drawMeteors();

      ctx.globalAlpha = 1;
      animRef.current = requestAnimationFrame(loop);
    }
    loop();

    const onResize = () => resize();
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className="relative w-full overflow-hidden"
      style={{ height: 200 }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      {!hideText && (
        <div className="absolute inset-0 flex items-center px-11 pointer-events-none z-10">
          <div style={{ fontFamily: "var(--font-syne), 'Syne', sans-serif" }}>
            <div
              className="text-3xl font-extrabold text-white leading-none"
              style={{
                letterSpacing: "-1px",
                textShadow: "0 0 40px rgba(160,100,255,0.8), 0 2px 30px rgba(0,0,0,0.5)",
              }}
            >
              Welcome, {name}!
            </div>
            <div
              className="text-[13px] mt-1.5"
              style={{
                color: "rgba(255,255,255,0.55)",
                letterSpacing: "1.5px",
                textTransform: "uppercase",
              }}
            >
              {designation}&nbsp;·&nbsp;{dateStr}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
