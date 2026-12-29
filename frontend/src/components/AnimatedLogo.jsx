import { memo, useEffect, useRef } from "react";
import Logo from "./Logo"; // single source of truth for the artwork

/**
 * Draws the logo with a virtual pen.
 * Logo's paths are rasterised, thinned to their centre lines, and those lines are
 * walked one stroke at a time. Each original ink pixel appears when the pen passes
 * it, so the finished frame is the original artwork.
 */
const SPEED = 1; // >1 is slower. Loader dismisses at 8300ms, so raise that too.
const DELAY = 200; // blank beat before the first stroke (ms)

// [duration in ms, x, y where the pen starts], in Logo's 1254 x 1254 space
const PHASES = [
    [1100, 627, 0],    // 0 outer ring
    [1000, 150, 1150], // 1 shoulders, clothing, neck
    [1400, 420, 450],  // 2 face contour, ears, jaw, chin
    [1800, 300, 450],  // 3 hair
    [350, 420, 460],   // 4 eyebrows
    [550, 420, 520],   // 5 eyes
    [350, 650, 500],   // 6 nose
    [350, 530, 740],   // 7 mustache
    [250, 545, 790],   // 8 mouth
];

const RING_RADIUS = 598; // ink further than this from the centre is the ring

// Which part of the portrait a point belongs to. Tune these numbers to move a
// line into an earlier or later phase.
function phaseOf(x, y) {
    const oval = (rx, ry) => ((x - 645) / rx) ** 2 + ((y - 640) / ry) ** 2 < 1;
    const chin = y < 945 && Math.abs(x - 645) < 125;

    if (y > 945 || (y > 760 && !oval(250, 310) && !chin)) return 1;
    if (y < 435 || (!oval(250, 310) && !chin)) return 3;
    // jaw and neck outline, left and right, before the hair
    if (y >= 680 && Math.abs(x - 645) >= 118) return 2;
    if (y < 575 && x >= 420 && x < 800) return y < 497 ? 4 : 5; // brows, eyes
    if (!oval(195, 255)) return 2;
    // everything else inside the face waits until after the hair
    if (y < 705) return 6; // nose
    if (y < 775) return 7; // mustache
    if (y < 815) return 8; // mouth
    return 2; // chin beard: joins the jaw line before the hair
}

// Zhang-Suen thinning lookup: may a pixel with this 8-neighbour pattern be removed?
const REMOVABLE = [0, 1].map((step) =>
    Array.from({ length: 256 }, (_, mask) => {
        const p = Array.from({ length: 8 }, (_, k) => (mask >> k) & 1);
        const filled = p.reduce((a, b) => a + b);
        const edges = p.filter((v, k) => !v && p[(k + 1) % 8]).length;
        const [n, , e, , s, , w] = p;
        const open = step
            ? !(n && e && w) && !(n && s && w)
            : !(n && e && s) && !(e && s && w);
        return filled >= 2 && filled <= 6 && edges === 1 && open;
    })
);

function buildDrawing(paths, S) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = S;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.setTransform(S / 12540, 0, 0, -S / 12540, 0, S); // same transform as Logo
    paths.forEach((d) => ctx.fill(new Path2D(d)));

    const rgba = ctx.getImageData(0, 0, S, S).data;
    const alpha = new Uint8Array(S * S).map((_, i) => rgba[i * 4 + 3]);
    const around = [-S, -S + 1, 1, S + 1, S, S - 1, -1, -S - 1]; // clockwise
    const unit = 1254 / S;
    const reach = Math.max(3, Math.round(9 / unit));
    const col = (i) => i % S;
    const row = (i) => Math.floor(i / S);

    // grows values outward, staying inside the ink
    const spread = (values, queue, step, inside = alpha) => {
        for (let h = 0; h < queue.length; h++) {
            for (const o of around) {
                const j = queue[h] + o;
                if ((!inside || inside[j]) && values[j] < 0) {
                    values[j] = values[queue[h]] + step;
                    queue.push(j);
                }
            }
        }
    };
    const distanceFrom = (seeds) => {
        const values = new Float32Array(S * S).fill(-1);
        seeds.forEach((i) => (values[i] = 0));
        spread(values, [...seeds], 1);
        return values;
    };

    // 1. Centre lines of the ink (thinning)
    const solid = alpha.map((a) => (a > 60 ? 1 : 0));
    const ink = [];
    solid.forEach((v, i) => v && ink.push(i));
    const line = solid.slice();
    let live = ink;
    for (let changed = true; changed;) {
        changed = false;
        for (const table of REMOVABLE) {
            const remove = live.filter((i) => {
                let mask = 0;
                for (let k = 0; k < 8; k++) mask |= line[i + around[k]] << k;
                return table[mask];
            });
            remove.forEach((i) => (line[i] = 0));
            if (remove.length) changed = true;
            live = live.filter((i) => line[i]);
        }
    }

    // 2. Group the centre lines by part of the portrait
    const groups = PHASES.map(() => []);
    for (const i of live) {
        const x = (col(i) + 0.5) * unit;
        const y = (row(i) + 0.5) * unit;
        if (Math.hypot(x - 627, y - 627) <= RING_RADIUS) groups[phaseOf(x, y)].push(i);
    }

    // 3. Ring: clockwise from the top, easing in and out like an arm movement
    const time = new Float32Array(S * S).fill(-1);
    const ringTime = PHASES[0][0];
    const ease = (v) => 0.5 * v + Math.acos(1 - 2 * v) / (2 * Math.PI);
    alpha.forEach((a, i) => {
        if (!a) return;
        const x = (col(i) + 0.5) * unit - 627;
        const y = (row(i) + 0.5) * unit - 627;
        if (Math.hypot(x, y) > RING_RADIUS) {
            time[i] = ringTime * ease((Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1);
        }
    });
    const trace = (pixels) => {
        const todo = new Set(pixels);
        const loose = pixels.filter((i) => around.filter((o) => todo.has(i + o)).length < 2);
        const found = [];
        for (const first of [...loose, ...pixels]) {
            if (!todo.has(first)) continue;
            const stroke = [];
            let i = first;
            let heading = 2;
            while (i !== undefined) {
                todo.delete(i);
                stroke.push(i);
                let next;
                let turnTo = heading;
                let score = -2;
                for (let k = 0; k < 8; k++) {
                    const s = Math.cos(((k - heading) * Math.PI) / 4);
                    if (s > score && todo.has(i + around[k])) [score, next, turnTo] = [s, i + around[k], k];
                }
                heading = turnTo;
                i = next;
            }
            found.push(stroke);
        }
        return found;
    };

    // 4. Short side branches are not drawn on their own: they appear with the
    // line they touch, so nothing is left behind to be filled in later
    const strokes = groups.map(trace);
    const isLong = (s) => s.length >= reach * 5;
    const reached = distanceFrom(strokes.flat().filter(isLong).flat());

    const sources = [];
    let start = ringTime;
    let px = 627 / unit;
    let py = 0;
    for (let p = 1; p < PHASES.length; p++) {
        const [duration, ax, ay] = PHASES[p];
        const waiting = strokes[p].filter((s) => isLong(s) || reached[s[0]] < 0);
        if (!waiting.length) continue;

        // always move on to the closest stroke, so one area is finished at a time
        const plan = [];
        let hx = ax / unit;
        let hy = ay / unit;
        while (waiting.length) {
            let best = Infinity;
            let pick = 0;
            let flip = false;
            waiting.forEach((s, k) => {
                [s[0], s[s.length - 1]].forEach((i, end) => {
                    const cost = Math.hypot(col(i) - hx, row(i) - hy);
                    if (cost < best) [best, pick, flip] = [cost, k, end === 1];
                });
            });
            const [s] = waiting.splice(pick, 1);
            if (flip) s.reverse();
            hx = col(s[s.length - 1]);
            hy = row(s[s.length - 1]);
            plan.push(s);
        }

        const moves = plan.map((s) => {
            const travel = 1 + 0.5 * Math.sqrt(Math.hypot(col(s[0]) - px, row(s[0]) - py));
            px = col(s[s.length - 1]);
            py = row(s[s.length - 1]);
            // slower at both ends of a stroke and around bends
            const weights = s.map((i, k) => {
                const a = s[Math.max(0, k - 3)];
                const b = s[Math.min(s.length - 1, k + 3)];
                const ux = col(i) - col(a), uy = row(i) - row(a);
                const vx = col(b) - col(i), vy = row(b) - row(i);
                const size = Math.hypot(ux, uy) * Math.hypot(vx, vy);
                const bend = size ? 1 - (ux * vx + uy * vy) / size : 0;
                return 1 + bend + 1.5 * Math.exp(-Math.min(k, s.length - 1 - k) / 3);
            });
            // long strokes are drawn relatively faster than short ones
            return { s, weights, travel, draw: s.length ** 0.75 };
        });

        const scale = duration / moves.reduce((sum, m) => sum + m.travel + m.draw, 0);
        let clock = start;
        for (const { s, weights, travel, draw } of moves) {
            clock += travel * scale;
            const sum = weights.reduce((a, b) => a + b);
            let done = 0;
            s.forEach((i, k) => {
                time[i] = clock + draw * scale * (done / sum);
                done += weights[k];
                sources.push(i);
            });
            clock += draw * scale;
        }
        start += duration;
    }

    // Thickness, side branches and nearby dots flow out from the line as it is
    // drawn (3ms per pixel). First through the ink, then across small gaps.
    spread(time, sources, 3);
    spread(time, sources, 3, null);

    const order = [];
    alpha.forEach((a, i) => {
        if (!a) return;
        if (time[i] < 0) time[i] = start;
        order.push(i);
    });
    order.sort((a, b) => time[a] - time[b]);

    return { alpha, time, order };
}

function AnimatedLogo({ className = "w-28 h-28", ...props }) {
    const canvasRef = useRef(null);
    const sourceRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const S = Math.min(640, Math.max(384, Math.round(canvas.clientWidth * window.devicePixelRatio)));
        const paths = [...sourceRef.current.querySelectorAll("path")].map((p) => p.getAttribute("d"));
        const { alpha, time, order } = buildDrawing(paths, S);

        canvas.width = canvas.height = S;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = getComputedStyle(canvas).color; // ink = text colour
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        ctx.clearRect(0, 0, 1, 1);
        const frame = ctx.createImageData(S, S);
        for (let i = 0; i < S * S; i++) frame.data.set([r, g, b, 0], i * 4);

        let raf;
        let begun;
        let next = 0;
        const tick = (now) => {
            begun ??= now;
            const t = (now - begun) / SPEED - DELAY;
            const from = next;
            // each pixel appears once, at full strength
            while (next < order.length && time[order[next]] <= t) {
                const i = order[next++];
                frame.data[i * 4 + 3] = alpha[i];
            }
            if (next !== from) ctx.putImageData(frame, 0, 0);
            if (next < order.length) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);

        return () => cancelAnimationFrame(raf);
    }, []);

    return (
        <>
            <canvas ref={canvasRef} className={className} role="img" aria-label="Logo" {...props} />
            <span ref={sourceRef} hidden>
                <Logo />
            </span>
        </>
    );
}

// memo: the Loader re-renders on every progress tick
export default memo(AnimatedLogo);