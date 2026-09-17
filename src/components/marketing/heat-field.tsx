"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Airflow around a CO2 car, drawn as particle trails coloured by speed on a heat ramp.
 * Decorative only. Pauses off-screen and in hidden tabs; renders a single still frame
 * when the visitor prefers reduced motion.
 */
type Particle = { x: number; y: number; px: number; py: number; life: number };

function cssColor(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function HeatField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const colors = {
      bg: cssColor("--background", "black"),
      body: cssColor("--popover", "black"),
      outline: cssColor("--brand", "white"),
      ramp: [cssColor("--danger", "red"), cssColor("--heat", "orange"), cssColor("--brand", "yellow"), cssColor("--foreground", "white")],
    };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles: Particle[] = [];
    let frame = 0;
    let raf = 0;
    let running = false;
    let visible = true;
    // Obstacle: an ellipse standing in for the car body
    let cx = 0;
    let cy = 0;
    let a = 1;
    let b = 1;

    const spawn = (p: Particle, fresh: boolean) => {
      p.x = fresh ? Math.random() * width : -Math.random() * 40;
      p.y = Math.random() * height;
      p.px = p.x;
      p.py = p.y;
      p.life = 120 + Math.random() * 240;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = width * (width < 640 ? 0.56 : 0.62);
      cy = height * (width < 640 ? 0.27 : 0.32);
      a = Math.max(130, Math.min(width * 0.28, 440));
      b = a * 0.32;
      const count = Math.round(Math.min(1100, Math.max(260, width / 1.5)));
      particles = Array.from({ length: count }, () => {
        const p = { x: 0, y: 0, px: 0, py: 0, life: 0 };
        spawn(p, true);
        return p;
      });
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, width, height);
      frame = 0;
    };

    // Potential flow around a unit circle, evaluated in the ellipse's stretched space
    const velocity = (x: number, y: number, t: number): [number, number] => {
      const sx = (x - cx) / a;
      const sy = (y - cy) / b;
      const r2 = sx * sx + sy * sy;
      let u = 1;
      let v = 0;
      if (r2 > 0.9) {
        const r4 = r2 * r2;
        u = 1 - (sx * sx - sy * sy) / r4;
        v = -(2 * sx * sy) / r4;
      } else {
        u = 0;
        v = 0;
      }
      // a little turbulence in the wake
      if (sx > 0.8 && Math.abs(sy) < 1.4) {
        v += 0.18 * Math.sin(sx * 3 + t * 0.05) * Math.exp(-sy * sy);
      }
      const speed = 2.4 * (width / 1280 + 0.6);
      return [u * speed, v * speed * (b / a) * 1.6];
    };

    const car = () => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(a, b);
      ctx.beginPath();
      ctx.moveTo(-1.02, 0.25);
      ctx.lineTo(-1.0, -0.05);
      ctx.lineTo(-0.45, -0.32);
      ctx.lineTo(0.05, -0.55);
      ctx.lineTo(0.42, -0.5);
      ctx.lineTo(0.62, -0.32);
      ctx.lineTo(0.92, -0.9);
      ctx.lineTo(1.02, -0.86);
      ctx.lineTo(0.78, -0.28);
      ctx.lineTo(1.02, 0.02);
      ctx.lineTo(1.0, 0.3);
      ctx.closePath();
      ctx.restore();
      ctx.fillStyle = colors.body;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = colors.outline;
      ctx.globalAlpha = 0.75;
      ctx.stroke();
      const wheels: [number, number][] = [
        [-0.55, 0.62],
        [0.68, 0.8],
      ];
      for (const [wx, wr] of wheels) {
        ctx.beginPath();
        ctx.arc(cx + wx * a, cy + 0.36 * b, wr * b * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = colors.body;
        ctx.fill();
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const step = (draw: boolean) => {
      frame += 1;
      if (draw) {
        ctx.globalAlpha = 0.1;
        ctx.fillStyle = colors.bg;
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1.4;
        ctx.lineCap = "round";
      }
      for (const p of particles) {
        const [u, v] = velocity(p.x, p.y, frame);
        p.px = p.x;
        p.py = p.y;
        p.x += u;
        p.y += v;
        p.life -= 1;
        const speed = Math.hypot(u, v) / (2.4 * (width / 1280 + 0.6));
        if (draw && speed > 0.05) {
          const bucket = speed < 0.55 ? 0 : speed < 0.95 ? 1 : speed < 1.25 ? 2 : 3;
          ctx.strokeStyle = colors.ramp[bucket] ?? colors.outline;
          ctx.globalAlpha = Math.min(0.9, 0.25 + speed * 0.4);
          ctx.beginPath();
          ctx.moveTo(p.px, p.py);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
        if (p.x > width + 10 || p.life <= 0 || speed <= 0.05) spawn(p, false);
      }
      if (draw) {
        ctx.globalAlpha = 1;
        car();
      }
    };

    const loop = () => {
      if (!running) return;
      step(true);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running || reduced || !visible || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    resize();
    if (reduced) {
      for (let index = 0; index < 220; index += 1) step(true);
    } else {
      start();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) start();
        else stop();
      },
      { threshold: 0.05 },
    );
    observer.observe(canvas);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    const onResize = () => {
      resize();
      if (reduced) for (let index = 0; index < 220; index += 1) step(true);
    };
    window.addEventListener("resize", onResize);
    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={cn("block h-full w-full", className)} />;
}
