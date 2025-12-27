"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export function DataStream() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 1;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);

    // Retro colors
    const colors = [
      0x00ff41, // Matrix green
      0x00ffff, // Cyan
      0x0080ff, // Blue
    ];

    // Create streaming particles
    const particleCount = 2000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colorArray = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const speeds = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      // Spread particles in a tunnel-like formation
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.5 + Math.random() * 2;

      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = Math.sin(angle) * radius;
      positions[i * 3 + 2] = Math.random() * 100 - 50;

      // Random color from palette
      const color = new THREE.Color(colors[Math.floor(Math.random() * colors.length)]);
      colorArray[i * 3] = color.r;
      colorArray[i * 3 + 1] = color.g;
      colorArray[i * 3 + 2] = color.b;

      sizes[i] = Math.random() * 2 + 0.5;
      speeds[i] = Math.random() * 0.5 + 0.2;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colorArray, 3));
    geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));

    // Custom shader material for better looking particles
    const material = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        pixelRatio: { value: renderer.getPixelRatio() },
      },
      vertexShader: `
        attribute float size;
        varying vec3 vColor;

        void main() {
          vColor = color;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * (300.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;

          float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
          gl_FragColor = vec4(vColor, alpha * 0.8);
        }
      `,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    // Add some larger "data chunks" for variety
    const chunkCount = 50;
    const chunkGeometry = new THREE.BufferGeometry();
    const chunkPositions = new Float32Array(chunkCount * 3);
    const chunkColors = new Float32Array(chunkCount * 3);
    const chunkSpeeds: number[] = [];

    for (let i = 0; i < chunkCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.3 + Math.random() * 1.5;

      chunkPositions[i * 3] = Math.cos(angle) * radius;
      chunkPositions[i * 3 + 1] = Math.sin(angle) * radius;
      chunkPositions[i * 3 + 2] = Math.random() * 100 - 50;

      const color = new THREE.Color(0x00ff41);
      chunkColors[i * 3] = color.r;
      chunkColors[i * 3 + 1] = color.g;
      chunkColors[i * 3 + 2] = color.b;

      chunkSpeeds.push(Math.random() * 0.3 + 0.1);
    }

    chunkGeometry.setAttribute("position", new THREE.BufferAttribute(chunkPositions, 3));
    chunkGeometry.setAttribute("color", new THREE.BufferAttribute(chunkColors, 3));

    const chunkMaterial = new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
    });

    const chunks = new THREE.Points(chunkGeometry, chunkMaterial);
    scene.add(chunks);

    // Mouse interaction
    const mouse = { x: 0, y: 0 };
    const handleMouseMove = (event: MouseEvent) => {
      mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove);

    // Animation
    let time = 0;

    const animate = () => {
      requestAnimationFrame(animate);
      time += 0.01;

      const positions = particles.geometry.attributes.position.array as Float32Array;

      // Move particles toward camera (z direction)
      for (let i = 0; i < particleCount; i++) {
        positions[i * 3 + 2] += speeds[i];

        // Reset particle when it passes camera
        if (positions[i * 3 + 2] > 1) {
          positions[i * 3 + 2] = -50;
          const angle = Math.random() * Math.PI * 2;
          const radius = 0.5 + Math.random() * 2;
          positions[i * 3] = Math.cos(angle) * radius;
          positions[i * 3 + 1] = Math.sin(angle) * radius;
        }
      }
      particles.geometry.attributes.position.needsUpdate = true;

      // Move chunks
      const chunkPos = chunks.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < chunkCount; i++) {
        chunkPos[i * 3 + 2] += chunkSpeeds[i];

        if (chunkPos[i * 3 + 2] > 1) {
          chunkPos[i * 3 + 2] = -50;
          const angle = Math.random() * Math.PI * 2;
          const radius = 0.3 + Math.random() * 1.5;
          chunkPos[i * 3] = Math.cos(angle) * radius;
          chunkPos[i * 3 + 1] = Math.sin(angle) * radius;
        }
      }
      chunks.geometry.attributes.position.needsUpdate = true;

      // Subtle camera rotation based on mouse
      camera.rotation.x = mouse.y * 0.1;
      camera.rotation.y = mouse.x * 0.1;

      // Update shader time
      material.uniforms.time.value = time;

      renderer.render(scene, camera);
    };

    animate();

    // Handle resize
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", handleResize);

    // Cleanup
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);
      containerRef.current?.removeChild(renderer.domElement);
      geometry.dispose();
      material.dispose();
      chunkGeometry.dispose();
      chunkMaterial.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 -z-10"
      style={{
        background: "radial-gradient(ellipse at center, #0d1117 0%, #010409 100%)",
      }}
    />
  );
}
