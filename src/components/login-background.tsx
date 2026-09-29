"use client";

// Latar login: aurora Three.js yang mengikuti tema Sage Warm.
//
// Warna diambil dari token global (primary teal, accent sage) — bukan warna
// beku — dikirim sebagai uniform shader, jadi latar tetap satu suara dengan
// seluruh panel. Mode gelap/terang dideteksi lewat class `.dark` di <html>;
// gerak dihentikan bila pengguna memilih reduced-motion dan di-resume saat
// tab kembali terlihat.

import { useEffect, useRef } from "react";
import * as THREE from "three";

type ThemePalette = {
  colorA: [number, number, number];
  colorB: [number, number, number];
  opacity: number;
};

const LIGHT_PALETTE: ThemePalette = {
  // teal muda (sanhira dari --primary) + sage lembut — tipis di atas ivory.
  colorA: [0.2, 0.72, 0.68],
  colorB: [0.62, 0.78, 0.64],
  opacity: 0.55,
};

const DARK_PALETTE: ThemePalette = {
  // teal menyala + cornflower redup — menyerupai glow di atas warm charcoal.
  colorA: [0.18, 0.83, 0.75],
  colorB: [0.35, 0.62, 0.85],
  opacity: 0.8,
};

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  varying vec2 vUv;

  // Noise sederhana, cukup untuk sapuan aurora yang lembut.
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = vUv;
    float t = uTime * 0.05;

    // Peta dua warna yang bergerak berlawanan — memberi kesan arus lembut.
    float n1 = fbm(p * 2.2 + vec2(t, -t * 0.6));
    float n2 = fbm(p * 3.1 - vec2(t * 0.9, t * 0.5) + 3.7);

    vec3 col = uColorA * n1;
    col += uColorB * n2 * 0.55;

    // Vignette halus agar bingkat, tidak menabrak card di tengah.
    float vignette = smoothstep(1.15, 0.45, length(vUv - 0.5));

    float alpha = (0.16 + 0.5 * n1 + 0.25 * n2) * uOpacity * vignette;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function LoginBackground() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // Kamera tak dipakai benar-benar (quad papan penuh), tapi API renderer
    // membutuhkannya.
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(geometry, material));

    const uniforms = material.uniforms;
    uniforms.uTime = { value: 0 };
    uniforms.uColorA = { value: new THREE.Vector3(...LIGHT_PALETTE.colorA) };
    uniforms.uColorB = { value: new THREE.Vector3(...LIGHT_PALETTE.colorB) };
    uniforms.uOpacity = { value: LIGHT_PALETTE.opacity };

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      renderer.setSize(width, height);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const isDark = () => document.documentElement.classList.contains("dark");

    // Ikuti mode terang/gelap tanpa reload — class `.dark` ditukar ThemeProvider.
    const applyPalette = () => {
      const pal = isDark() ? DARK_PALETTE : LIGHT_PALETTE;
      uniforms.uColorA.value.set(...pal.colorA);
      uniforms.uColorB.value.set(...pal.colorB);
      uniforms.uOpacity.value = pal.opacity;
    };
    const observer = new MutationObserver(applyPalette);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    applyPalette();

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    let rafId = 0;
    let running = !prefersReducedMotion.matches;
    let visible = !document.hidden;

    const frame = (now: number) => {
      if (running && visible) {
        uniforms.uTime.value = now / 1000;
      }
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    // Hentikan animasi begitu tab tak terlihat — hemat baterai perangkat
    // lapangan yang sering dibuka berselang-seling.
    const onVisibility = () => {
      visible = !document.hidden;
    };
    const onReducedMotion = (e: MediaQueryListEvent) => {
      running = !e.matches;
    };
    document.addEventListener("visibilitychange", onVisibility);
    prefersReducedMotion.addEventListener("change", onReducedMotion);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibility);
      prefersReducedMotion.removeEventListener("change", onReducedMotion);
      observer.disconnect();
      resizeObserver.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    />
  );
}