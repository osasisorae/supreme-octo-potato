/*
 * Design: Bioluminescent Data — Organic Futurism
 * Lightweight animated particle field background using Canvas API
 * Performance-optimized: reduced particles, no connection lines, throttled FPS
 */
import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export default function ParticleField({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const colors = [
      "0, 240, 255",   // cyan
      "139, 92, 246",   // violet
      "245, 158, 11",   // amber
    ];

    // Reduced from 80 to 35 particles
    const maxParticles = 35;
    const particles: Particle[] = [];

    const createParticle = (): Particle => {
      const colorIdx = Math.random() < 0.5 ? 0 : Math.random() < 0.7 ? 1 : 2;
      return {
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.2 - 0.08,
        size: Math.random() * 2.5 + 0.8,
        color: colors[colorIdx],
        alpha: 0,
        life: 0,
        maxLife: Math.random() * 500 + 300,
      };
    };

    for (let i = 0; i < maxParticles; i++) {
      const p = createParticle();
      p.life = Math.random() * p.maxLife;
      particles.push(p);
    }

    // Throttle to ~20fps instead of 60fps
    let lastTime = 0;
    const FRAME_INTERVAL = 50; // ms between frames (~20fps)

    const animate = (timestamp: number) => {
      animRef.current = requestAnimationFrame(animate);

      if (timestamp - lastTime < FRAME_INTERVAL) return;
      lastTime = timestamp;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.life++;
        p.x += p.vx;
        p.y += p.vy;

        // Fade in/out
        const progress = p.life / p.maxLife;
        if (progress < 0.1) {
          p.alpha = progress / 0.1;
        } else if (progress > 0.8) {
          p.alpha = (1 - progress) / 0.2;
        } else {
          p.alpha = 1;
        }

        // Gentle wave motion
        p.x += Math.sin(p.life * 0.01 + p.y * 0.005) * 0.15;

        // Draw particle with glow (single draw call, no separate glow ring)
        ctx.globalAlpha = p.alpha * 0.7;
        ctx.fillStyle = `rgba(${p.color}, 0.6)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${p.color}, 0.9)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2);
        ctx.fill();

        // Reset if dead or offscreen
        if (
          p.life >= p.maxLife ||
          p.x < -50 ||
          p.x > canvas.width + 50 ||
          p.y < -50 ||
          p.y > canvas.height + 50
        ) {
          particles[i] = createParticle();
        }
      }

      // No connection lines — removed the O(n²) loop entirely
      ctx.globalAlpha = 1;
    };

    animRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`fixed inset-0 pointer-events-none ${className}`}
      style={{ zIndex: 0 }}
    />
  );
}
