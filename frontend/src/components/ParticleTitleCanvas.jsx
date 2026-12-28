import React, { useEffect, useRef } from "react";

const INK_COLOR = "#1f1e1a";

/**
 * Renders the hero title words as razor-sharp dark ink typography backed by an
 * ultra-dense field of tiny falling particles synced frame-by-frame to the real
 * DOM word elements (driven by GSAP ScrollTrigger).
 *
 * - Entrance: each letter physically rises up from below (bottom -> top) once per mount,
 *   rendered with crisp high-DPI per-letter rasters (zero blockiness/pixelation).
 * - At rest: blitted from a crisp high-DPI word raster so the letters are 100% solid
 *   thick dark ink — indistinguishable from native typography.
 * - Hover/move: touching letters punches microscopic holes in the word raster right where
 *   particles break loose, releasing thousands of tiny dark ink grains that crumble and
 *   fall downward, then smoothly reassemble into razor-sharp solid letters.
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
      const step = totalChars <= 20 ? 1.5 : totalChars <= 30 ? 1.85 : 2.2;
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

        // 1) Low-res 1x canvas for dense particle coordinate sampling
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

        // 3) Offscreen work canvas used when particles detach so untouched regions stay razor-sharp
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

        // Sample dense particle positions from the solid ink glyph pixels
        const imgData = sctx.getImageData(0, 0, logicalW, logicalH).data;
        const homeXArr = [];
        const homeYArr = [];
        const randArr = [];
        const sizeArr = [];

        for (let y = 0; y < logicalH; y += step) {
          const iy = Math.floor(y);
          for (let x = 0; x < logicalW; x += step) {
            const ix = Math.floor(x);
            if (imgData[(iy * logicalW + ix) * 4 + 3] > 100) {
              const r = Math.random();
              // Keep exact grid coords for clean hole-punching (zero 1px hairline slivers)
              homeXArr.push(x - padX);
              homeYArr.push(y - padY);
              randArr.push(r);
              // Very tiny particle grain size when falling
              sizeArr.push(0.95 + r * 1.15);
            }
          }
        }

        const count = homeXArr.length;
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
          dx: new Float32Array(count),
          dy: new Float32Array(count),
          vx: new Float32Array(count),
          vy: new Float32Array(count),
          cooldown: new Uint8Array(count)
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
        mouse.vx = Math.max(-18, Math.min(18, nx - mouse.prevX));
        mouse.vy = Math.max(0, Math.min(18, ny - mouse.prevY));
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

      ctx.fillStyle = INK_COLOR;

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
          count, homeX, homeY, rand, size, dx, dy, vx, vy, cooldown, step,
          solidScale, solidCanvas, workCanvas, workCtx, logicalW, logicalH, padX, padY
        } = sys;

        const mouseInWordBand =
          mouse.active &&
          mouse.x > originX - influenceRadius - 40 &&
          mouse.x < originX + liveRect.width + influenceRadius + 40 &&
          mouse.y > originY - influenceRadius - 40 &&
          mouse.y < originY + liveRect.height + influenceRadius + 40;

        let anyDisplaced = false;

        for (let i = 0; i < count; i++) {
          let pdx = dx[i];
          let pdy = dy[i];
          let pvx = vx[i];
          let pvy = vy[i];
          let cd = cooldown[i];

          const targetX = originX + homeX[i] * scaleX;
          const targetY = originY + homeY[i] * scaleY;
          const curX = targetX + pdx;
          const curY = targetY + pdy;

          if (mouseInWordBand) {
            const mx = curX - mouse.x;
            const my = curY - mouse.y;
            const distSq = mx * mx + my * my;
            if (distSq < influenceRadiusSq) {
              const dist = Math.sqrt(distSq) || 1;
              const force = 1 - dist / influenceRadius;
              const strength = force * force * (3.2 + rand[i] * 2.8);
              const nx = mx / dist;
              // Strongly bias downward so broken particles crumble & fall down
              pvx += nx * strength * 0.85 + mouse.vx * force * 0.25 + (rand[i] - 0.5) * 1.8;
              pvy += Math.abs(strength) * 0.7 + force * (3.2 + rand[i] * 3.2) + mouse.vy * force * 0.2;
              if (pvy < 0) pvy = 0;
              cd = 12 + Math.floor(rand[i] * 14);
            }
          }

          if (cd > 0) {
            pvy += 0.30 + rand[i] * 0.24;
            pvx *= 0.94;
            pvy *= 0.94;
            pdx += pvx;
            pdy += pvy;
            cd -= 1;
            anyDisplaced = true;
          } else if (pdx !== 0 || pdy !== 0 || Math.abs(pvx) > 0.05 || Math.abs(pvy) > 0.05) {
            const spring = 0.075 + rand[i] * 0.035;
            pvx += -pdx * spring;
            pvy += -pdy * spring;
            pvx *= 0.83;
            pvy *= 0.83;
            pdx += pvx;
            pdy += pvy;
            if (Math.abs(pdx) < 0.35 && Math.abs(pdy) < 0.35 && Math.abs(pvx) < 0.2 && Math.abs(pvy) < 0.2) {
              pdx = 0;
              pdy = 0;
              pvx = 0;
              pvy = 0;
            } else {
              anyDisplaced = true;
            }
          }

          dx[i] = pdx;
          dy[i] = pdy;
          vx[i] = pvx;
          vy[i] = pvy;
          cooldown[i] = cd;
        }

        // Phase B: Zero-overhead razor-sharp solid ink blit when undisturbed
        if (!anyDisplaced) {
          ctx.drawImage(
            solidCanvas,
            originX - padX * scaleX,
            originY - padY * scaleY,
            logicalW * scaleX,
            logicalH * scaleY
          );
          continue;
        }

        // Phase C: Razor-sharp untouched letters + microscopic holes where particles detached
        // + ultra-tiny dark falling ink specks
        if (workCtx) {
          workCtx.globalCompositeOperation = "source-over";
          workCtx.clearRect(0, 0, workCanvas.width, workCanvas.height);
          workCtx.drawImage(solidCanvas, 0, 0);
          workCtx.globalCompositeOperation = "destination-out";
          workCtx.fillStyle = "#000";

          const holeSize = (step + 1.55) * solidScale;
          const halfHole = holeSize * 0.5;
          for (let i = 0; i < count; i++) {
            if (dx[i] !== 0 || dy[i] !== 0) {
              const hx = (homeX[i] + padX) * solidScale;
              const hy = (homeY[i] + padY) * solidScale;
              workCtx.fillRect(Math.floor(hx - halfHole), Math.floor(hy - halfHole), Math.ceil(holeSize), Math.ceil(holeSize));
            }
          }
          workCtx.globalCompositeOperation = "source-over";

          ctx.drawImage(
            workCanvas,
            originX - padX * scaleX,
            originY - padY * scaleY,
            logicalW * scaleX,
            logicalH * scaleY
          );
        }

        // Draw only the displaced/falling tiny dark ink grains on top (with subtle organic jitter)
        ctx.fillStyle = INK_COLOR;
        for (let i = 0; i < count; i++) {
          const pdx = dx[i];
          const pdy = dy[i];
          if (pdx === 0 && pdy === 0) continue;

          const px = originX + homeX[i] * scaleX + pdx + (rand[i] - 0.5) * 1.4;
          const py = originY + homeY[i] * scaleY + pdy + (rand[i] - 0.5) * 1.4;
          const pw = size[i];
          ctx.fillRect(px - pw * 0.5, py - pw * 0.5, pw, pw);
        }
      }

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
