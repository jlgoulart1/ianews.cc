"use client";

import { useEffect, useRef } from "react";

export function RetroGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let time = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // Colors - IBM vintage style (amber/green on dark)
    const gridColor = "rgba(255, 176, 0, 0.15)"; // Amber
    const horizonColor = "rgba(255, 176, 0, 0.4)";
    const glowColor = "rgba(255, 176, 0, 0.08)";

    const animate = () => {
      time += 0.01;

      const width = canvas.width;
      const height = canvas.height;

      // Clear with dark background
      ctx.fillStyle = "#0a0a0a";
      ctx.fillRect(0, 0, width, height);

      // Add subtle vignette
      const vignetteGradient = ctx.createRadialGradient(
        width / 2, height / 2, 0,
        width / 2, height / 2, Math.max(width, height) * 0.7
      );
      vignetteGradient.addColorStop(0, "transparent");
      vignetteGradient.addColorStop(1, "rgba(0, 0, 0, 0.6)");
      ctx.fillStyle = vignetteGradient;
      ctx.fillRect(0, 0, width, height);

      // Perspective grid settings
      const horizonY = height * 0.45;
      const vanishX = width / 2;
      const gridLines = 20;
      const verticalLines = 30;

      // Draw horizontal glow at horizon
      const horizonGlow = ctx.createLinearGradient(0, horizonY - 50, 0, horizonY + 100);
      horizonGlow.addColorStop(0, "transparent");
      horizonGlow.addColorStop(0.5, glowColor);
      horizonGlow.addColorStop(1, "transparent");
      ctx.fillStyle = horizonGlow;
      ctx.fillRect(0, horizonY - 50, width, 150);

      // Draw perspective grid (horizontal lines)
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;

      for (let i = 0; i <= gridLines; i++) {
        const progress = i / gridLines;
        const y = horizonY + (height - horizonY) * Math.pow(progress, 1.5);

        // Animate lines moving toward viewer
        const offset = (time * 50) % (height / gridLines);
        const animatedY = y + offset * Math.pow(progress, 1.5);

        if (animatedY > horizonY && animatedY < height) {
          const alpha = Math.min(1, (animatedY - horizonY) / 100) * 0.3;
          ctx.strokeStyle = `rgba(255, 176, 0, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(0, animatedY);
          ctx.lineTo(width, animatedY);
          ctx.stroke();
        }
      }

      // Draw vertical lines (converging to vanishing point)
      for (let i = -verticalLines; i <= verticalLines; i++) {
        const baseX = vanishX + (i * width) / (verticalLines * 0.8);

        ctx.strokeStyle = gridColor;
        ctx.beginPath();
        ctx.moveTo(vanishX, horizonY);
        ctx.lineTo(baseX, height);
        ctx.stroke();
      }

      // Horizon line (brighter)
      ctx.strokeStyle = horizonColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(width, horizonY);
      ctx.stroke();

      // Add scanlines effect
      ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
      for (let y = 0; y < height; y += 3) {
        ctx.fillRect(0, y, width, 1);
      }

      // Add subtle noise/static
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        if (Math.random() > 0.97) {
          const noise = Math.random() * 15;
          data[i] += noise;     // R
          data[i + 1] += noise * 0.7; // G
          data[i + 2] += 0;     // B
        }
      }
      ctx.putImageData(imageData, 0, 0);

      // CRT screen curve effect (subtle darkening at edges)
      const curveGradient = ctx.createRadialGradient(
        width / 2, height / 2, Math.min(width, height) * 0.3,
        width / 2, height / 2, Math.max(width, height) * 0.8
      );
      curveGradient.addColorStop(0, "transparent");
      curveGradient.addColorStop(1, "rgba(0, 0, 0, 0.3)");
      ctx.fillStyle = curveGradient;
      ctx.fillRect(0, 0, width, height);

      animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 -z-10"
      style={{ background: "#0a0a0a" }}
    />
  );
}
