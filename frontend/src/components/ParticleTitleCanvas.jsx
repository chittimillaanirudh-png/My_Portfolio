import React, { useEffect, useRef } from "react";

const INK_COLOR = "#1f1e1a";
const MAX_FALLING_PARTICLES = 8000;

/**
 * Renders the hero title words as razor-sharp dark ink typography backed by an
 * ultra-dense field of tiny falling particles synced frame-by-frame to the real
 * DOM word elements (driven by GSAP ScrollTrigger).
 *
 * - Entrance: each letter physically rises up from below (bottom -> top) once per mount,
 *   rendered with crisp high-DPI per-letter rasters (zero blockiness/pixelation).
 * - At rest: blitted from a crisp high-DPI word raster so the letters are 100% solid
 *   thick dark ink — indistinguishable from native typography.
 * - Hover/move: touching letters cleanly erases the exact ink area (including all
 *   anti-aliased vertical edges on D, H, T, L, etc.), spawns tiny dark ink specks that
 *   ONLY fall downward and fade away, and smoothly regrows the letters directly in place.
 */
export default function ParticleTitleCanvas({
  heroRef,
  wordRefs,
  titleText,
  playEntrance,
  onEntranceStarted
}) {
  const canvasRef = useRef(null);
  const entranceStartedRef = useRef(false);
  const onEntranceStartedRef = useRef(onEntranceStarted);

  useEffect(() => {
    onEntranceStartedRef.current = onEntranceStarted;
  }, [onEntranceStarted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const heroEl = heroRef.current;
    if (!canvas || !heroEl) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const mqDesktop = window.matchMedia("(min-width: 1024px)");
    let rafId = null;
    let isDisposed = false;
    let lastNow = performance.now();

    const mouse = {
      x: -9999,
      y: -9999,
      prevX: -9999,
      prevY: -9999,
      vx: 0,
      vy: 0,
      active: false
    };

    let width = 0;
    let height = 0;
    let dpr = 1;

    let wordSystems = [];
    let entranceStartTime = null;
    let entranceFinished = !playEntrance;

    // Decoupled falling-particle pool (particles fall completely down off-screen — never vanish early or return!)
    const fActive = new Uint8Array(MAX_FALLING_PARTICLES);
    const fX = new Float32Array(MAX_FALLING_PARTICLES);
    const fY = new Float32Array(MAX_FALLING_PARTICLES);
    const fVX = new Float32Array(MAX_FALLING_PARTICLES);
    const fVY = new Float32Array(MAX_FALLING_PARTICLES);
    const fSize = new Float32Array(MAX_FALLING_PARTICLES);
    const fGrav = new Float32Array(MAX_FALLING_PARTICLES);
    let fCursor = 0;

    const spawnFallingParticle = (x, y, vx, vy, size, randVal) => {
      const idx = fCursor;
      fCursor = (fCursor + 1) % MAX_FALLING_PARTICLES;
      fActive[idx] = 1;
      fX[idx] = x;
      fY[idx] = y;
      fVX[idx] = vx;
      fVY[idx] = vy;
      fSize[idx] = size;
      fGrav[idx] = 340 + randVal * 280;
    };

    const resize = () => {
      const rect = heroEl.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    const buildWordSystems = () => {
      const words = (wordRefs.current || []).filter(Boolean);
      if (words.length === 0) return;

      const heroTitleWords = (titleText || "").split(" ").filter(Boolean);
      const nextSystems = [];

      // Ultra-dense particle grid (tiny dark ink grains)
      const totalChars = Math.max(1, heroTitleWords.join("").length);
      const step = totalChars <= 20 ? 1.75 : totalChars <= 30 ? 2.1 : 2.4;
      const solidScale = 2.6;

      words.forEach((wordEl, wordIndex) => {
        const text = heroTitleWords[wordIndex] || wordEl.textContent || "";
        if (!text.trim()) return;

        const style = window.getComputedStyle(wordEl);
        const fontSize = parseFloat(style.fontSize) || 128;
        const fontFamily = style.fontFamily || '"Bebas Neue", sans-serif';
        const fontWeight = style.fontWeight || "400";
        const letterSpacing = parseFloat(style.letterSpacing) || 0;

        // Measure un-transformed resting word box size
        const prevTransform = wordEl.style.transform;
        const prevParentTransform = wordEl.parentElement ? wordEl.parentElement.style.transform : "";
        if (wordEl.parentElement) wordEl.parentElement.style.transform = "none";
        wordEl.style.transform = "none";
        const baseRect = wordEl.getBoundingClientRect();
        wordEl.style.transform = prevTransform;
        if (wordEl.parentElement) wordEl.parentElement.style.transform = prevParentTransform;

        const w = Math.max(1, Math.ceil(baseRect.width));
        const h = Math.max(1, Math.ceil(baseRect.height));
        const padX = 8;
        const padY = 12;
        const logicalW = w + padX * 2;
        const logicalH = h + padY * 2;
        const centerY = padY + h / 2 + fontSize * 0.04;

        // 1) Low-res 1x canvas for exhaustive edge-aware particle coordinate sampling
        const sampleCanvas = document.createElement("canvas");
        sampleCanvas.width = logicalW;
        sampleCanvas.height = logicalH;
        const sctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
        if (!sctx) return;

        sctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
        sctx.fillStyle = INK_COLOR;
        sctx.textBaseline = "middle";
        sctx.textAlign = "left";

        // 2) Crisp high-DPI full-word solid canvas
        const solidCanvas = document.createElement("canvas");
        solidCanvas.width = Math.ceil(logicalW * solidScale);
        solidCanvas.height = Math.ceil(logicalH * solidScale);
        const solCtx = solidCanvas.getContext("2d");
        if (!solCtx) return;

        solCtx.scale(solidScale, solidScale);
        solCtx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
        solCtx.fillStyle = INK_COLOR;
        solCtx.textBaseline = "middle";
        solCtx.textAlign = "left";

        // 3) Offscreen work canvas used when cells are erased/regrowing
        const workCanvas = document.createElement("canvas");
        workCanvas.width = solidCanvas.width;
        workCanvas.height = solidCanvas.height;
        const workCtx = workCanvas.getContext("2d");

        // 4) Per-letter crisp high-DPI canvases for silky bottom-to-top staggered rise
        const letterCanvases = [];
        let cursorX = padX;
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          const cw = sctx.measureText(ch).width;
          sctx.fillText(ch, cursorX, centerY);
          solCtx.fillText(ch, cursorX, centerY);

          const lp = 4;
          const lcW = Math.max(1, Math.ceil(cw + lp * 2));
          const lc = document.createElement("canvas");
          lc.width = Math.ceil(lcW * solidScale);
          lc.height = Math.ceil(logicalH * solidScale);
          const lctx = lc.getContext("2d");
          if (lctx) {
            lctx.scale(solidScale, solidScale);
            lctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
            lctx.fillStyle = INK_COLOR;
            lctx.textBaseline = "middle";
            lctx.textAlign = "left";
            lctx.fillText(ch, lp, centerY);
          }
          letterCanvases.push({
            canvas: lc,
            offsetX: cursorX - padX - lp,
            logicalW: lcW,
            logicalH
          });

          cursorX += cw + letterSpacing;
        }

        // Edge-aware neighborhood sampling: if ANY pixel (even faint anti-aliased edge)
        // exists inside a cell's footprint, create a cell for it so NO stray 1px vertical
        // edge lines ever remain behind on D, H, T, L, or any other letter.
        const imgData = sctx.getImageData(0, 0, logicalW, logicalH).data;
        const homeXArr = [];
        const homeYArr = [];
        const randArr = [];
        const sizeArr = [];

        const scanRadius = Math.ceil(step * 0.5) + 1;
        for (let y = 0; y < logicalH; y += step) {
          const cy = Math.floor(y);
          const y0 = Math.max(0, cy - scanRadius);
          const y1 = Math.min(logicalH - 1, cy + scanRadius);
          for (let x = 0; x < logicalW; x += step) {
            const cx = Math.floor(x);
            const x0 = Math.max(0, cx - scanRadius);
            const x1 = Math.min(logicalW - 1, cx + scanRadius);

            let hasInk = false;
            for (let sy = y0; sy <= y1 && !hasInk; sy++) {
              const rowOffset = sy * logicalW;
              for (let sx = x0; sx <= x1; sx++) {
                if (imgData[(rowOffset + sx) * 4 + 3] > 8) {
                  hasInk = true;
                  break;
                }
              }
            }

            if (hasInk) {
              const r = Math.random();
              homeXArr.push(x - padX);
              homeYArr.push(y - padY);
              randArr.push(r);
              // Very tiny particle grain size when falling
              sizeArr.push(0.95 + r * 1.15);
            }
          }
        }

        const count = homeXArr.length;
        const regrow = new Float32Array(count);
        regrow.fill(1);

        nextSystems.push({
          wordEl,
          wordIndex,
          charCount: text.length,
          baseW: w,
          baseH: h,
          padX,
          padY,
          logicalW,
          logicalH,
          solidScale,
          solidCanvas,
          workCanvas,
          workCtx,
          letterCanvases,
          step,
          count,
          homeX: new Float32Array(homeXArr),
          homeY: new Float32Array(homeYArr),
          rand: new Float32Array(randArr),
          size: new Float32Array(sizeArr),
          regrow, // 1 = solid, 0 = erased empty hole, 0..1 = regrowing in place
          regrowTimer: new Float32Array(count) // seconds before regrowth starts
        });
      });

      wordSystems = nextSystems;
    };

    const startEntranceIfNeeded = () => {
      if (playEntrance && !entranceStartedRef.current) {
        entranceStartedRef.current = true;
        entranceStartTime = performance.now();
        entranceFinished = false;
        if (onEntranceStartedRef.current) onEntranceStartedRef.current();
      }
    };

    const handleMouseMove = (e) => {
      const rect = heroEl.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      if (mouse.prevX === -9999) {
        mouse.vx = 0;
        mouse.vy = 0;
      } else {
        mouse.vx = Math.max(-20, Math.min(20, nx - mouse.prevX));
        mouse.vy = Math.max(0, Math.min(20, ny - mouse.prevY));
      }
      mouse.prevX = nx;
      mouse.prevY = ny;
      mouse.x = nx;
      mouse.y = ny;
      mouse.active = nx >= -50 && nx <= width + 50 && ny >= -50 && ny <= height + 50;
    };

    const handleMouseLeave = () => {
      mouse.active = false;
      mouse.x = -9999;
      mouse.y = -9999;
      mouse.prevX = -9999;
      mouse.prevY = -9999;
      mouse.vx = 0;
      mouse.vy = 0;
    };

    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    const render = (now) => {
      if (isDisposed) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      if (!mqDesktop.matches) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        rafId = requestAnimationFrame(render);
        return;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const heroRect = heroEl.getBoundingClientRect();

      let elapsed = 999;
      if (!entranceFinished && entranceStartTime !== null) {
        elapsed = (now - entranceStartTime) / 1000;
      }

      let stillRising = false;
      const riseDuration = 0.55;
      const charStagger = 0.03;
      const wordStagger = 0.12;
      const riseDistance = Math.min(height * 0.48, 420);

      mouse.vx *= 0.85;
      mouse.vy *= 0.85;

      const influenceRadius = 82;
      const influenceRadiusSq = influenceRadius * influenceRadius;

      // Buckets for smooth in-place regrowth alpha without excessive state switches
      const REGROW_BUCKETS = 10;
      const regrowBuckets = Array.from({ length: REGROW_BUCKETS }, () => []);

      for (let s = 0; s < wordSystems.length; s++) {
        const sys = wordSystems[s];
        const liveRect = sys.wordEl.getBoundingClientRect();
        const originX = liveRect.left - heroRect.left;
        const originY = liveRect.top - heroRect.top;
        const scaleX = liveRect.width / Math.max(sys.baseW, 1);
        const scaleY = liveRect.height / Math.max(sys.baseH, 1);

        // Phase A: Crisp bottom-to-top per-letter rising entrance (zero pixelation)
        if (!entranceFinished) {
          const wordBaseDelay = sys.wordIndex * wordStagger;
          let wordStillRising = false;

          for (let c = 0; c < sys.letterCanvases.length; c++) {
            const lc = sys.letterCanvases[c];
            const start = wordBaseDelay + c * charStagger;
            const rawT = (elapsed - start) / riseDuration;
            if (rawT < 1) {
              wordStillRising = true;
              stillRising = true;
            }
            const t = Math.max(0, Math.min(1, rawT));
            if (t <= 0) continue;

            const eased = easeOutCubic(t);
            const riseY = (1 - eased) * riseDistance;
            ctx.globalAlpha = Math.min(1, t / 0.28);
            ctx.drawImage(
              lc.canvas,
              originX + lc.offsetX * scaleX,
              originY - sys.padY * scaleY + riseY,
              lc.logicalW * scaleX,
              lc.logicalH * scaleY
            );
          }

          ctx.globalAlpha = 1;
          if (wordStillRising) continue;
        }

        const {
          count, homeX, homeY, rand, size, regrow, regrowTimer, step,
          solidScale, solidCanvas, workCanvas, workCtx, logicalW, logicalH, padX, padY
        } = sys;

        const mouseInWordBand =
          mouse.active &&
          mouse.x > originX - influenceRadius - 40 &&
          mouse.x < originX + liveRect.width + influenceRadius + 40 &&
          mouse.y > originY - influenceRadius - 40 &&
          mouse.y < originY + liveRect.height + influenceRadius + 40;

        let anyHoleOrRegrowing = false;
        const emptyIndices = [];
        for (let b = 0; b < REGROW_BUCKETS; b++) regrowBuckets[b].length = 0;

        for (let i = 0; i < count; i++) {
          let rg = regrow[i];
          let rt = regrowTimer[i];

          if (mouseInWordBand) {
            const px = originX + homeX[i] * scaleX;
            const py = originY + homeY[i] * scaleY;
            const mx = px - mouse.x;
            const my = py - mouse.y;
            const distSq = mx * mx + my * my;
            if (distSq < influenceRadiusSq) {
              // If cell still has ink, detach a falling particle that ONLY falls down & fades
              if (rg > 0.25) {
                const dist = Math.sqrt(distSq) || 1;
                const force = 1 - dist / influenceRadius;
                const nx = mx / dist;
                const r = rand[i];
                const fvx = nx * (35 + force * 110) + mouse.vx * force * 6 + (r - 0.5) * 90;
                const fvy = 45 + force * (120 + r * 140) + mouse.vy * force * 4;
                spawnFallingParticle(
                  px + (r - 0.5) * 1.4,
                  py + (Math.random() - 0.5) * 1.4,
                  fvx,
                  fvy,
                  size[i],
                  r
                );
              }
              // Erase home cell cleanly and reset staggered regrowth delay
              rg = 0;
              rt = 0.35 + Math.pow(rand[i], 0.85) * 1.45;
            }
          }

          if (rg < 1) {
            // Every cell with rg < 1 is erased cleanly from solidCanvas
            emptyIndices.push(i);
            if (rt > 0) {
              rt -= dt;
            } else {
              // Regrow smoothly from a tiny pinpoint dot up to full solid ink right in place
              rg += dt * (0.95 + rand[i] * 0.55);
              if (rg >= 1) {
                rg = 1;
                rt = 0;
              } else {
                const eased = easeOutCubic(rg);
                // Bucket by radius growth 0..9 (tiny dot -> full dot)
                const bucketIdx = Math.min(REGROW_BUCKETS - 1, Math.floor(eased * REGROW_BUCKETS));
                regrowBuckets[bucketIdx].push(i);
              }
            }
            if (rg < 1) anyHoleOrRegrowing = true;
          }

          regrow[i] = rg;
          regrowTimer[i] = rt;
        }

        // Phase B: Zero-overhead razor-sharp solid ink blit when undisturbed
        if (!anyHoleOrRegrowing) {
          ctx.globalAlpha = 1;
          ctx.drawImage(
            solidCanvas,
            originX - padX * scaleX,
            originY - padY * scaleY,
            logicalW * scaleX,
            logicalH * scaleY
          );
          continue;
        }

        // Phase C: Razor-sharp untouched letters + clean erased holes + tiny growing dots clipped to glyph silhouette
        if (workCtx) {
          workCtx.globalCompositeOperation = "source-over";
          workCtx.globalAlpha = 1;
          workCtx.clearRect(0, 0, workCanvas.width, workCanvas.height);
          workCtx.drawImage(solidCanvas, 0, 0);

          // 1) Completely erase EVERY cell that is not yet solid (zero stray 1px lines on D, H, T, L!)
          workCtx.globalCompositeOperation = "destination-out";
          workCtx.fillStyle = "#000";
          const emptyHoleSize = (step + 2.2) * solidScale;
          const halfEmpty = emptyHoleSize * 0.5;
          const ehw = Math.ceil(emptyHoleSize);
          for (let k = 0; k < emptyIndices.length; k++) {
            const idx = emptyIndices[k];
            const hx = (homeX[idx] + padX) * solidScale;
            const hy = (homeY[idx] + padY) * solidScale;
            workCtx.fillRect(Math.floor(hx - halfEmpty), Math.floor(hy - halfEmpty), ehw, ehw);
          }

          // 2) Draw regrowing particles as solid dark pinpoint dots growing smoothly from tiny -> full
          workCtx.globalCompositeOperation = "source-over";
          workCtx.fillStyle = INK_COLOR;
          const minDotR = 0.22 * solidScale;
          const maxDotR = (step * 0.78) * solidScale;
          let drewAnyDot = false;
          for (let b = 0; b < REGROW_BUCKETS; b++) {
            const list = regrowBuckets[b];
            if (list.length === 0) continue;
            drewAnyDot = true;
            const ratio = (b + 0.5) / REGROW_BUCKETS;
            const dotR = minDotR + (maxDotR - minDotR) * ratio;
            workCtx.beginPath();
            for (let k = 0; k < list.length; k++) {
              const idx = list[k];
              const hx = (homeX[idx] + padX) * solidScale;
              const hy = (homeY[idx] + padY) * solidScale;
              workCtx.moveTo(hx + dotR, hy);
              workCtx.arc(hx, hy, dotR, 0, Math.PI * 2);
            }
            workCtx.fill();
          }

          // 3) Clip growing dots cleanly to the exact razor-sharp glyph silhouette
          if (drewAnyDot) {
            workCtx.globalCompositeOperation = "destination-in";
            workCtx.drawImage(solidCanvas, 0, 0);
          }

          workCtx.globalAlpha = 1;
          workCtx.globalCompositeOperation = "source-over";

          ctx.globalAlpha = 1;
          ctx.drawImage(
            workCanvas,
            originX - padX * scaleX,
            originY - padY * scaleY,
            logicalW * scaleX,
            logicalH * scaleY
          );
        }
      }

      // Render decoupled falling particles (solid dark specks fall ALL the way down off the screen!)
      ctx.fillStyle = INK_COLOR;
      ctx.globalAlpha = 1;
      for (let i = 0; i < MAX_FALLING_PARTICLES; i++) {
        if (!fActive[i]) continue;
        if (fY[i] > height + 30) {
          fActive[i] = 0;
          continue;
        }
        fVY[i] += fGrav[i] * dt;
        fVX[i] *= Math.pow(0.32, dt); // gentle air drag
        fX[i] += fVX[i] * dt;
        fY[i] += fVY[i] * dt;

        const pw = fSize[i];
        ctx.fillRect(fX[i] - pw * 0.5, fY[i] - pw * 0.5, pw, pw);
      }

      ctx.globalAlpha = 1;
      if (!entranceFinished && !stillRising) {
        entranceFinished = true;
      }

      rafId = requestAnimationFrame(render);
    };

    const init = () => {
      if (isDisposed) return;
      resize();
      buildWordSystems();
      startEntranceIfNeeded();
      lastNow = performance.now();
      rafId = requestAnimationFrame(render);
    };

    const handleResize = () => {
      resize();
      buildWordSystems();
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(init);
    } else {
      init();
    }

    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      isDisposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [heroRef, wordRefs, titleText, playEntrance]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="hidden lg:block absolute inset-0 w-full h-full z-[8] pointer-events-none select-none"
    />
  );
}
