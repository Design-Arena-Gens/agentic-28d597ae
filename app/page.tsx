"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import seedrandom from "seedrandom";

type Palette = {
  name: string;
  description: string;
  colors: string[];
};

const PALETTES: Palette[] = [
  {
    name: "Aurora",
    description: "Glacial blues with dawn accents",
    colors: ["#0b3d91", "#1b9aaa", "#94f0f2", "#ffd166", "#ff6f61"]
  },
  {
    name: "Desert Bloom",
    description: "Warm sand gradients and desert twilight",
    colors: ["#f7b267", "#f4845f", "#f25c54", "#4f5d75", "#2d3142"]
  },
  {
    name: "Neon Pulse",
    description: "Electric synthwave glow",
    colors: ["#6930c3", "#64dfdf", "#80ffdb", "#ff1493", "#ffbf69"]
  },
  {
    name: "Forest Whisper",
    description: "Earthy greens with misty highlights",
    colors: ["#355834", "#6ab547", "#cbea7b", "#8fbbaf", "#f2e8cf"]
  },
  {
    name: "Monochrome Flux",
    description: "High contrast grayscale drama",
    colors: ["#0d0d0d", "#2f2f2f", "#646464", "#d2d2d2", "#f7f7f7"]
  }
];

const CANVAS_SIZE = 640;

type Controls = {
  prompt: string;
  complexity: number;
  vibrancy: number;
  symmetry: number;
  palette: Palette;
};

function buildSeed(controls: Controls) {
  return `${controls.prompt.trim().toLowerCase()}|${controls.complexity}|${controls.vibrancy}|${controls.symmetry}|${controls.palette.name}`;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function drawArtwork(canvas: HTMLCanvasElement, controls: Controls) {
  const seed = buildSeed(controls);
  const rng = seedrandom(seed);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const width = CANVAS_SIZE;
  const height = CANVAS_SIZE;

  canvas.width = width;
  canvas.height = height;

  const baseColor = controls.palette.colors[0];
  const accentColor =
    controls.palette.colors[
      Math.floor(rng() * (controls.palette.colors.length - 1)) + 1
    ];

  const gradient = ctx.createRadialGradient(
    width * (0.3 + rng() * 0.4),
    height * (0.2 + rng() * 0.5),
    width * 0.1,
    width / 2,
    height / 2,
    width * 0.8
  );

  gradient.addColorStop(0, `${accentColor}dd`);
  gradient.addColorStop(1, `${baseColor}ee`);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const layers = Math.floor(3 + controls.complexity);
  const elementsPerLayer = Math.floor(25 + controls.complexity * 20);

  for (let layer = 0; layer < layers; layer++) {
    const opacity = lerp(0.1, 0.6, layer / layers);
    const sizeFactor = lerp(0.1, 1.5, layer / layers);
    for (let i = 0; i < elementsPerLayer; i++) {
      const baseX = rng();
      const baseY = rng();
      const colorIndex = Math.floor(rng() * controls.palette.colors.length);
      const color = controls.palette.colors[colorIndex];

      const size =
        (40 + rng() * 180) * sizeFactor * (1 + controls.vibrancy * 0.1);
      const x = baseX * width;
      const y = baseY * height;
      ctx.save();
      ctx.translate(width / 2, height / 2);

      const symmetryCount = Math.max(1, Math.floor(controls.symmetry * 2));
      const angleStep = (Math.PI * 2) / symmetryCount;

      for (let s = 0; s < symmetryCount; s++) {
        ctx.save();
        ctx.rotate(angleStep * s);
        ctx.translate(x - width / 2, y - height / 2);
        ctx.fillStyle = `${color}${Math.floor(opacity * 255)
          .toString(16)
          .padStart(2, "0")}`;
        const shapeType = rng();
        ctx.beginPath();
        if (shapeType < 0.33) {
          const radius = size * (0.5 + rng());
          ctx.ellipse(
            0,
            0,
            radius,
            radius * (0.4 + rng() * 0.6),
            rng() * Math.PI,
            0,
            Math.PI * 2
          );
        } else if (shapeType < 0.66) {
          const points = 3 + Math.floor(rng() * 5);
          const radius = size * (0.4 + rng() * 0.8);
          for (let p = 0; p < points; p++) {
            const angle = (Math.PI * 2 * p) / points + rng() * 0.3;
            const radiusVariation = radius * (0.5 + rng() * 0.7);
            const px = Math.cos(angle) * radiusVariation;
            const py = Math.sin(angle) * radiusVariation;
            if (p === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
        } else {
          const arcRadius = size * (0.6 + rng() * 0.6);
          const start = rng() * Math.PI * 2;
          const end = start + Math.PI * (0.3 + rng() * 0.7);
          ctx.arc(0, 0, arcRadius, start, end);
          ctx.lineTo(0, 0);
          ctx.closePath();
        }
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  const noiseData = ctx.createImageData(width, height);
  for (let i = 0; i < noiseData.data.length; i += 4) {
    const n = (rng() - 0.5) * 12 * controls.vibrancy;
    noiseData.data[i] = n;
    noiseData.data[i + 1] = n;
    noiseData.data[i + 2] = n;
    noiseData.data[i + 3] = 255 * 0.05;
  }
  ctx.putImageData(noiseData, 0, 0);

  const overlayGradient = ctx.createLinearGradient(0, 0, width, height);
  overlayGradient.addColorStop(0, "#ffffff05");
  overlayGradient.addColorStop(1, "#00000025");
  ctx.fillStyle = overlayGradient;
  ctx.fillRect(0, 0, width, height);
}

export default function HomePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [prompt, setPrompt] = useState("Dreamscape nebula with ethereal waves");
  const [complexity, setComplexity] = useState(3);
  const [vibrancy, setVibrancy] = useState(4);
  const [symmetry, setSymmetry] = useState(2);
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [lastGenerated, setLastGenerated] = useState<number>(() => Date.now());

  const palette = PALETTES[paletteIndex];

  const controls = useMemo<Controls>(
    () => ({
      prompt,
      complexity,
      vibrancy,
      symmetry,
      palette
    }),
    [complexity, palette, prompt, symmetry, vibrancy]
  );

  const regenerate = useCallback(() => {
    setLastGenerated(Date.now());
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawArtwork(canvas, controls);
  }, [controls, lastGenerated]);

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `${prompt || "dream-art"}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }, [prompt]);

  return (
    <div className="page">
      <header className="hero">
        <div className="hero__content">
          <span className="badge">AI-INSPIRED ABSTRACT GENERATOR</span>
          <h1>
            <span className="gradient-text">DreamCanvas</span> turns your words
            into mesmerizing art.
          </h1>
          <p>
            Describe an atmosphere and let our algorithm craft an immersive,
            one-of-a-kind visual. Tune the mood, colors, and symmetry to match
            your imagination, then download your creation instantly.
          </p>
        </div>
      </header>

      <main className="main">
        <section className="controls">
          <label className="field">
            <span>Concept prompt</span>
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              maxLength={160}
              spellCheck={false}
              rows={3}
            />
          </label>

          <div className="slider-grid">
            <label className="slider">
              <span>Complexity</span>
              <input
                type="range"
                min={1}
                max={5}
                value={complexity}
                onChange={(event) => setComplexity(Number(event.target.value))}
              />
              <output>{complexity}</output>
            </label>
            <label className="slider">
              <span>Vibrancy</span>
              <input
                type="range"
                min={0}
                max={6}
                value={vibrancy}
                onChange={(event) => setVibrancy(Number(event.target.value))}
              />
              <output>{vibrancy}</output>
            </label>
            <label className="slider">
              <span>Symmetry</span>
              <input
                type="range"
                min={1}
                max={5}
                value={symmetry}
                onChange={(event) => setSymmetry(Number(event.target.value))}
              />
              <output>{symmetry}</output>
            </label>
          </div>

          <div className="palette-grid">
            {PALETTES.map((item, index) => (
              <button
                key={item.name}
                type="button"
                className={`palette ${index === paletteIndex ? "is-active" : ""}`}
                onClick={() => setPaletteIndex(index)}
              >
                <div className="swatches">
                  {item.colors.map((color) => (
                    <span key={color} style={{ backgroundColor: color }} />
                  ))}
                </div>
                <div className="palette__meta">
                  <strong>{item.name}</strong>
                  <small>{item.description}</small>
                </div>
              </button>
            ))}
          </div>

          <div className="actions">
            <button type="button" className="primary" onClick={regenerate}>
              Generate Artwork
            </button>
            <button type="button" onClick={handleDownload}>
              Download PNG
            </button>
          </div>
        </section>

        <section className="preview">
          <canvas
            ref={canvasRef}
            aria-label="Generated artwork preview"
            role="img"
          />
          <footer className="preview__footer">
            <div>
              <span>Seed signature</span>
              <code>{buildSeed(controls).slice(0, 32)}</code>
            </div>
            <div>
              <span>Palette</span>
              <code>{controls.palette.name}</code>
            </div>
          </footer>
        </section>
      </main>

      <footer className="site-footer">
        Crafted with generative artistry · Save and share freely.
      </footer>

      <style jsx>{`
        .page {
          width: min(1200px, 94vw);
          margin: 0 auto;
          padding: 40px 0 80px;
          display: flex;
          flex-direction: column;
          gap: 40px;
        }

        .hero {
          display: flex;
          justify-content: center;
          text-align: center;
        }

        .hero__content {
          max-width: 720px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .badge {
          align-self: center;
          padding: 4px 12px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.08);
          font-size: 12px;
          letter-spacing: 1.1px;
        }

        h1 {
          font-size: clamp(2.8rem, 6vw, 3.6rem);
          line-height: 1.1;
          margin: 0;
        }

        p {
          color: #cad8f7;
          margin: 0;
          font-size: 1.05rem;
        }

        .main {
          display: grid;
          gap: 32px;
          grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
          align-items: start;
        }

        .controls {
          display: flex;
          flex-direction: column;
          gap: 20px;
          padding: 24px;
          background: rgba(12, 20, 34, 0.8);
          border-radius: 20px;
          border: 1px solid rgba(116, 240, 237, 0.1);
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
          backdrop-filter: blur(18px);
        }

        .field textarea {
          width: 100%;
          margin-top: 8px;
          padding: 12px 14px;
          background: rgba(6, 10, 18, 0.8);
          border: 1px solid rgba(200, 250, 255, 0.12);
          border-radius: 12px;
          color: inherit;
          resize: none;
          transition: border 0.2s ease, box-shadow 0.2s ease;
        }

        .field textarea:focus {
          outline: none;
          border-color: rgba(116, 240, 237, 0.6);
          box-shadow: 0 0 0 3px rgba(116, 240, 237, 0.2);
        }

        .slider-grid {
          display: grid;
          gap: 16px;
        }

        .slider {
          display: grid;
          gap: 8px;
        }

        .slider input[type="range"] {
          width: 100%;
        }

        .slider output {
          justify-self: end;
          font-variant-numeric: tabular-nums;
          color: #94f0f2;
        }

        .palette-grid {
          display: grid;
          gap: 12px;
        }

        .palette {
          display: grid;
          grid-template-columns: 80px 1fr;
          gap: 12px;
          padding: 12px;
          border-radius: 14px;
          border: 1px solid transparent;
          background: rgba(6, 10, 18, 0.6);
          text-align: left;
          cursor: pointer;
          transition: border 0.2s ease, transform 0.2s ease;
        }

        .palette.is-active {
          border-color: rgba(116, 240, 237, 0.7);
          transform: translateY(-2px);
        }

        .swatches {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 4px;
        }

        .swatches span {
          width: 100%;
          border-radius: 6px;
          aspect-ratio: 1 / 1;
        }

        .palette__meta {
          display: flex;
          flex-direction: column;
          gap: 4px;
          justify-content: center;
        }

        .palette__meta small {
          color: #9bb0d7;
        }

        .actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }

        .actions button {
          flex: 1 1 160px;
          padding: 12px 16px;
          border-radius: 999px;
          border: 1px solid rgba(200, 250, 255, 0.2);
          background: rgba(6, 10, 18, 0.7);
          color: inherit;
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease,
            border-color 0.2s ease;
        }

        .actions button:hover {
          transform: translateY(-1px);
          border-color: rgba(116, 240, 237, 0.5);
          box-shadow: 0 14px 24px rgba(0, 0, 0, 0.25);
        }

        .actions .primary {
          background: linear-gradient(120deg, #74f0ed 0%, #ffbf69 100%);
          color: #0b0f1a;
          border-color: transparent;
          font-weight: 600;
        }

        .preview {
          position: sticky;
          top: 40px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          align-items: center;
        }

        canvas {
          width: 100%;
          height: auto;
          max-width: 640px;
          border-radius: 24px;
          border: 1px solid rgba(116, 240, 237, 0.25);
          box-shadow: 0 30px 80px rgba(0, 0, 0, 0.45);
        }

        .preview__footer {
          width: 100%;
          display: grid;
          gap: 16px;
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          padding: 16px;
          border-radius: 16px;
          background: rgba(6, 10, 18, 0.6);
          border: 1px solid rgba(116, 240, 237, 0.15);
        }

        .preview__footer span {
          display: block;
          text-transform: uppercase;
          font-size: 11px;
          letter-spacing: 1.4px;
          color: #8296c4;
          margin-bottom: 6px;
        }

        .preview__footer code {
          font-family: "JetBrains Mono", "SFMono-Regular", Consolas, monospace;
          font-size: 0.9rem;
          color: #74f0ed;
        }

        .site-footer {
          text-align: center;
          font-size: 0.85rem;
          color: #7d90bd;
          padding-bottom: 20px;
        }

        @media (max-width: 900px) {
          .preview {
            position: static;
          }
        }
      `}</style>
    </div>
  );
}
