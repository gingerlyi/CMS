import type { BufferGeometry, LineBasicMaterial, LineSegments, Object3D } from 'three';
import { useEffect, useRef, type RefObject } from 'react';

type Props = {
    /** The tall element whose scroll drives the repair: 0 at its top, 1 once it has scrolled through. */
    track?: RefObject<HTMLElement | null>;
    /** Without a track: how far along the repair is, 0 to 1. Changes ease in. */
    progress?: number;
    logoUrl: string | null;
    brand: string;
    navy: string;
    /** The colour behind the canvas. Faces are filled with it, so lines behind a part stay hidden. */
    ground?: string;
    /** Name the parts while the phone is apart. */
    labels?: boolean;
    /** Every frame while drawing: how far along the repair is on screen, 0 to 1. */
    onProgress?: (progress: number) => void;
    className?: string;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const ramp = (p: number, [from, to]: readonly [number, number]) => smooth(clamp01((p - from) / (to - from)));

// The repair, as one scroll: whole, taken apart into its layers, a close look at the board, back together, screen on.
// Cek Nota passes a fixed point on the same line, so each order status shows the phone at that stage.
export const timeline = {
    apart: [0.1, 0.34],
    closeIn: [0.4, 0.52],
    closeOut: [0.58, 0.68],
    together: [0.66, 0.86],
    screen: [0.86, 0.96],
} as const;

// How the phone is turned along the way: [progress, rotX, rotY, rotZ].
const turns = [
    [0, 0.42, -0.6, 0.18],
    [0.3, 0.55, -1.0, 0.3],
    [0.66, 0.5, -0.9, 0.25],
    [0.86, 0.12, -0.3, 0.05],
    [1, 0.04, -0.14, 0],
] as const;
const turnAt = (p: number) => {
    let i = 0;
    while (i < turns.length - 2 && p > turns[i + 1][0]) i++;
    const [a, b] = [turns[i], turns[i + 1]];
    const k = smooth(clamp01((p - a[0]) / (b[0] - a[0])));
    return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k] as const;
};

// A phone drawn in lines like a technical drawing, built from simple shapes (no model file to download).
// three.js is loaded only when this mounts, so it stays out of the main bundle and off the server render.
export function RepairScene({ track, progress = 0, logoUrl, brand, navy, ground = '#141414', labels = false, onProgress, className = '' }: Props) {
    const host = useRef<HTMLDivElement>(null);
    // Read every frame, so new values reach the scene without rebuilding it.
    const fixedGoal = useRef(progress);
    const report = useRef(onProgress);
    useEffect(() => {
        fixedGoal.current = progress;
        report.current = onProgress;
    }, [progress, onProgress]);

    useEffect(() => {
        let disposed = false;
        let cleanup = () => {};

        (async () => {
            const THREE = await import('three');
            const el = host.current;
            if (disposed || !el) return;

            const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            renderer.outputColorSpace = THREE.SRGBColorSpace;
            el.appendChild(renderer.domElement);
            renderer.domElement.style.display = 'block';

            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

            // Everything created below is collected here so it can be freed on unmount.
            const trash: { dispose: () => void }[] = [];
            const keep = <T extends { dispose: () => void }>(thing: T) => {
                trash.push(thing);
                return thing;
            };

            const outline = <T extends InstanceType<typeof THREE.Path>>(s: T, w: number, h: number, r: number) => {
                const x = -w / 2,
                    y = -h / 2;
                s.moveTo(x + r, y);
                s.lineTo(x + w - r, y);
                s.quadraticCurveTo(x + w, y, x + w, y + r);
                s.lineTo(x + w, y + h - r);
                s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
                s.lineTo(x + r, y + h);
                s.quadraticCurveTo(x, y + h, x, y + h - r);
                s.lineTo(x, y + r);
                s.quadraticCurveTo(x, y, x + r, y);
                return s;
            };
            // `ring` cuts the middle out, leaving a frame that wide.
            const roundedBox = (w: number, h: number, d: number, r: number, ring = 0) => {
                const s = outline(new THREE.Shape(), w, h, r);
                if (ring) s.holes.push(outline(new THREE.Path(), w - ring * 2, h - ring * 2, Math.max(0.05, r - ring)));
                const bevel = Math.min(0.03, d / 3);
                const g = new THREE.ExtrudeGeometry(s, {
                    depth: d - bevel * 2,
                    bevelEnabled: true,
                    bevelSize: bevel,
                    bevelThickness: bevel,
                    bevelSegments: 1,
                    curveSegments: 8,
                });
                g.center();
                return keep(g);
            };
            const cylinder = (r: number, h: number, segments = 40) => {
                const g = keep(new THREE.CylinderGeometry(r, r, h, segments));
                g.rotateX(Math.PI / 2);
                return g;
            };

            // Faces painted the ground colour hide what is behind them; the edges on top are the drawing.
            const fill = keep(new THREE.MeshBasicMaterial({ color: ground, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
            const lineMats: LineBasicMaterial[] = [];
            const ink = (color: number | string) => {
                const m = keep(new THREE.LineBasicMaterial({ color, transparent: true }));
                lineMats.push(m);
                return m;
            };
            const lineGrey = ink(0xcfcfcf);
            const lineDim = ink(0x8a8a8a);
            const lineRed = ink(brand);
            const edges = new Map<BufferGeometry, BufferGeometry>();
            const wire = (geo: BufferGeometry, mat: LineBasicMaterial = lineGrey, x = 0, y = 0, z = 0) => {
                if (!edges.has(geo)) edges.set(geo, keep(new THREE.EdgesGeometry(geo, 28)));
                const g = new THREE.Group();
                g.add(new THREE.Mesh(geo, fill));
                g.add(new THREE.LineSegments(edges.get(geo), mat));
                g.position.set(x, y, z);
                return g;
            };
            const part = (...things: Object3D[]) => {
                const g = new THREE.Group();
                things.forEach((t) => g.add(t));
                return g;
            };

            const W = 3,
                H = 6.2,
                R = 0.45;

            // Back cover with the camera bump: rings inside rings, like the elements of a lens.
            const back = part(wire(roundedBox(W, H, 0.16, R)), wire(roundedBox(1.05, 1.7, 0.1, 0.32), lineGrey, -0.8, 2.3, -0.12));
            [0.38, -0.38].forEach((dy) =>
                [0.3, 0.23, 0.15].forEach((r, i) => back.add(wire(cylinder(r, 0.12 + i * 0.05), i === 2 ? lineDim : lineGrey, -0.8, 2.3 + dy, -0.2 - i * 0.03))),
            );
            back.add(wire(cylinder(0.07, 0.1, 20), lineDim, -0.35, 2.3, -0.2));

            // Battery with a red band and its connector.
            const battery = part(
                wire(roundedBox(2.3, 3.1, 0.2, 0.16)),
                wire(roundedBox(2.3, 0.22, 0.21, 0.05), lineRed, 0, 1.1, 0),
                wire(roundedBox(0.5, 0.25, 0.08, 0.04), lineDim, 0.7, 1.68, 0.05),
            );

            // Logic board: chips, a shield, capacitors and contacts. The big chip is where the fault is.
            const faultChip = wire(roundedBox(0.7, 0.7, 0.1, 0.04), lineGrey, -0.6, 0.25, 0.07);
            const board = part(wire(roundedBox(2.6, 1.9, 0.06, 0.14), lineDim), faultChip);
            [
                [0.45, 0.4, 0.55, 0.45],
                [0.55, -0.42, 0.8, 0.35],
                [-0.55, -0.55, 0.5, 0.28],
            ].forEach(([x, y, w, h]) => board.add(wire(roundedBox(w, h, 0.1, 0.04), lineGrey, x, y, 0.07)));
            board.add(wire(roundedBox(0.9, 0.5, 0.14, 0.05, 0.06), lineDim, -0.15, -0.05, 0.08));
            const cap = cylinder(0.05, 0.12, 12);
            for (let i = 0; i < 6; i++) board.add(wire(cap, lineDim, 1.05, 0.75 - i * 0.22, 0.08));
            const pad = roundedBox(0.12, 0.12, 0.03, 0.02);
            for (let i = 0; i < 6; i++) board.add(wire(pad, lineDim, -1.05 + i * 0.36, -0.82, 0.05));

            // The ribbon cable between board and screen.
            const flex = part(wire(roundedBox(0.45, 1.3, 0.02, 0.06), lineDim));

            // Middle frame with the side buttons.
            const frame = part(wire(roundedBox(W, H, 0.22, R, 0.14)));
            [
                [1.6, 0.9],
                [1.0, 0.5],
                [0.3, 0.5],
            ].forEach(([y, h]) => frame.add(wire(roundedBox(0.06, h, 0.1, 0.03), lineGrey, W / 2 + 0.03, y, 0)));

            // The screen's picture: off until the repair is done, then the logo on navy.
            const canvas = document.createElement('canvas');
            canvas.width = 540;
            canvas.height = 1180;
            const ctx = canvas.getContext('2d')!;
            const screenTex = keep(new THREE.CanvasTexture(canvas));
            screenTex.colorSpace = THREE.SRGBColorSpace;
            const paintScreen = (logo?: HTMLImageElement) => {
                const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
                g.addColorStop(0, '#2f3f52');
                g.addColorStop(1, navy);
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                if (logo) {
                    const size = 260;
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.roundRect((canvas.width - size - 60) / 2, 380, size + 60, size + 60, 48);
                    ctx.fill();
                    // Fitted inside the square, whatever shape the logo is.
                    const scale = size / Math.max(logo.naturalWidth || 1, logo.naturalHeight || 1);
                    const w = (logo.naturalWidth || size) * scale,
                        h = (logo.naturalHeight || size) * scale;
                    ctx.drawImage(logo, (canvas.width - w) / 2, 410 + (size - h) / 2, w, h);
                }
                ctx.fillStyle = 'rgba(255,255,255,0.9)';
                ctx.font = '600 44px Saira, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('Normal kembali', canvas.width / 2, 860);
                screenTex.needsUpdate = true;
            };
            paintScreen();
            if (logoUrl) {
                const img = new Image();
                img.onload = () => !disposed && paintScreen(img);
                img.src = logoUrl;
            }
            const screenMat = keep(new THREE.MeshBasicMaterial({ map: screenTex, color: 0x000000, toneMapped: false }));
            const screen = new THREE.Mesh(keep(new THREE.PlaneGeometry(W - 0.32, H - 0.34)), screenMat);
            screen.position.z = 0.046;
            const glass = part(
                wire(roundedBox(W - 0.04, H - 0.04, 0.08, R - 0.02)),
                wire(roundedBox(0.7, 0.07, 0.02, 0.03), lineDim, 0, 2.85, 0.05),
                wire(cylinder(0.08, 0.02, 20), lineDim, 0.6, 2.85, 0.05),
                screen,
            );

            const screwGeo = cylinder(0.07, 0.14, 16);
            const screws = [
                [-1.2, 2.75],
                [1.2, 2.75],
                [-1.2, -2.75],
                [1.2, -2.75],
            ].map(([x, y]) => ({ obj: part(wire(screwGeo)), x, y }));

            const phone = new THREE.Group();
            scene.add(phone);
            type Vec = [number, number, number];
            // Where each part sits in the phone, and how far it travels when the phone comes apart:
            // mostly along the depth, so the layers fan out in a line.
            const parts: { obj: Object3D; at: Vec; out: Vec; delay: number; name?: string }[] = [
                { obj: back, at: [0, 0, -0.26], out: [-0.3, 0, -4.2], delay: 0, name: 'Tutup belakang' },
                { obj: battery, at: [0, -0.9, -0.08], out: [-0.5, -0.2, -2.6], delay: 0.06, name: 'Baterai' },
                { obj: board, at: [0, 1.75, -0.12], out: [0.4, 0.5, -1.3], delay: 0.12, name: 'Papan sirkuit' },
                { obj: flex, at: [0.55, 0.55, -0.02], out: [0.6, 0.1, -0.3], delay: 0.16 },
                { obj: frame, at: [0, 0, 0.06], out: [0.1, 0, 1.2], delay: 0.2, name: 'Rangka' },
                { obj: glass, at: [0, 0, 0.16], out: [0.3, 0, 2.7], delay: 0.26, name: 'Layar dan kaca' },
                ...screws.map(({ obj, x, y }, i) => ({
                    obj,
                    at: [x, y, 0.1] as Vec,
                    out: [x * 0.4, y * 0.12, 3.7] as Vec,
                    delay: 0.3 + i * 0.03,
                    name: i === 1 ? 'Sekrup' : undefined,
                })),
            ];
            parts.forEach((p) => phone.add(p.obj));

            // Dashed guides from each part back to its place, as in an exploded drawing.
            const guidePos = new Float32Array(parts.length * 6);
            const guideGeo = keep(new THREE.BufferGeometry());
            guideGeo.setAttribute('position', new THREE.BufferAttribute(guidePos, 3));
            const guideMat = keep(new THREE.LineDashedMaterial({ color: 0x8a8a8a, dashSize: 0.12, gapSize: 0.1, transparent: true, opacity: 0 }));
            const guides = new THREE.LineSegments(guideGeo, guideMat);
            phone.add(guides);

            // Part names, drawn in HTML over the canvas and moved to follow their parts.
            const named = labels ? parts.filter((p) => p.name) : [];
            const tags = named.map((p) => {
                const tag = document.createElement('span');
                tag.className =
                    'pointer-events-none absolute top-0 left-0 flex items-center gap-2 font-mono text-[12.5px] whitespace-nowrap text-white [text-shadow:0_0_6px_#141414,0_0_12px_#141414] will-change-transform';
                tag.innerHTML = '<span class="h-px w-6 bg-white/40"></span>';
                tag.append(p.name!);
                tag.style.opacity = '0';
                el.appendChild(tag);
                return tag;
            });
            const faultLines = faultChip.children[1] as LineSegments;

            // Scroll, pointer and the entrance, all eased towards their targets each frame.
            let goal = track ? 0 : fixedGoal.current;
            let shown = goal;
            let intro = still ? 1 : 0;
            const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
            const readScroll = () => {
                const t = track?.current;
                if (!t) {
                    goal = fixedGoal.current;
                    return;
                }
                if (still) return;
                const r = t.getBoundingClientRect();
                goal = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
            };
            const onPointer = (e: PointerEvent) => {
                pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
                pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
            };

            let size = { w: 1, h: 1 };
            let baseZ = 16;
            const resize = () => {
                const { width, height } = el.getBoundingClientRect();
                size = { w: width, h: height };
                renderer.setSize(width, height, false);
                renderer.domElement.style.width = `${width}px`;
                renderer.domElement.style.height = `${height}px`;
                camera.aspect = width / Math.max(1, height);
                // Pull back on narrow frames so the parts still fit when apart.
                baseZ = camera.aspect < 0.6 ? 27 : camera.aspect < 1 ? 21 : 16;
                camera.updateProjectionMatrix();
            };

            const v = new THREE.Vector3();
            const chip = new THREE.Vector3();
            const look = new THREE.Vector3();
            // Where the camera stops for the close look, from the chip: a little above and to the right.
            const closeOffset = new THREE.Vector3(0.4, 0.8, 4.6);
            const start = performance.now();
            const render = (now: number) => {
                const time = (now - start) / 1000;
                if (still) shown = goal;
                else {
                    intro = Math.min(1, intro + 0.014);
                    shown += (goal - shown) * 0.07;
                    pointer.x += (pointer.tx - pointer.x) * 0.05;
                    pointer.y += (pointer.ty - pointer.y) * 0.05;
                }
                const p = shown;
                const enter = smooth(intro);

                const apart = ramp(p, timeline.apart) * (1 - ramp(p, timeline.together));
                parts.forEach(({ obj, at, out, delay }) => {
                    // Each part leaves a little after the one behind it and returns in the same order.
                    const k = smooth(clamp01((apart * 1.35 - delay) / 0.9)) * apart;
                    obj.position.set(at[0] + out[0] * k, at[1] + out[1] * k, at[2] + out[2] * k);
                });
                parts.forEach(({ obj, at }, i) => guidePos.set([...at, obj.position.x, obj.position.y, obj.position.z], i * 6));
                guideGeo.attributes.position.needsUpdate = true;
                guides.computeLineDistances();
                guideMat.opacity = 0.6 * apart;

                const [rx, ry, rz] = turnAt(p);
                phone.rotation.set(rx - pointer.y * 0.08, ry + pointer.x * 0.15 + (1 - enter) * -1.1, rz);
                phone.position.y = still ? 0 : Math.sin(time * 0.9) * 0.08;
                phone.scale.setScalar(0.85 + enter * 0.15);
                lineMats.forEach((m) => (m.opacity = enter));

                // The close look: the camera moves in on the board, and the faulty chip is drawn red.
                const close = ramp(p, timeline.closeIn) * (1 - ramp(p, timeline.closeOut));
                phone.updateMatrixWorld();
                faultChip.getWorldPosition(chip);
                look.set(0, 0, 0).lerp(chip, close);
                camera.position.set(0, 0.6 + (1 - p) * 0.8, baseZ).lerp(v.copy(chip).add(closeOffset), close * 0.92);
                camera.lookAt(look);
                const fault = p > timeline.closeIn[0] + 0.04 && p < timeline.together[1] - 0.06;
                faultLines.material = fault ? lineRed : lineGrey;

                const on = ramp(p, timeline.screen);
                screen.visible = on > 0.001;
                screenMat.color.setScalar(on);

                // Names follow their parts while the phone is apart, and step aside for the close look.
                const tagShow = apart * (1 - close);
                named.forEach((item, i) => {
                    v.set(1.6, 0.9, 0).applyMatrix4(item.obj.matrixWorld).project(camera);
                    const x = ((v.x + 1) / 2) * size.w,
                        y = ((1 - v.y) / 2) * size.h;
                    tags[i].style.transform = `translate(${x.toFixed(1)}px, ${(y - 7).toFixed(1)}px)`;
                    tags[i].style.opacity = (tagShow * clamp01((apart - item.delay) * 3)).toFixed(3);
                });

                report.current?.(p);
                renderer.render(scene, camera);
            };

            // Only draws while on screen and the tab is visible.
            let running = false;
            let raf = 0;
            const loop = (now: number) => {
                readScroll();
                render(now);
                raf = requestAnimationFrame(loop);
            };
            const setRunning = (on: boolean) => {
                if (on === running) return;
                running = on;
                if (on) raf = requestAnimationFrame(loop);
                else cancelAnimationFrame(raf);
            };
            let inView = true;
            const io = new IntersectionObserver(([entry]) => {
                inView = entry.isIntersecting;
                setRunning(inView && !document.hidden);
            });
            io.observe(el);
            const onVisibility = () => setRunning(inView && !document.hidden);
            document.addEventListener('visibilitychange', onVisibility);
            const ro = new ResizeObserver(() => {
                resize();
                render(performance.now());
            });
            ro.observe(el);
            window.addEventListener('pointermove', onPointer, { passive: true });
            resize();
            setRunning(true);

            cleanup = () => {
                setRunning(false);
                io.disconnect();
                ro.disconnect();
                document.removeEventListener('visibilitychange', onVisibility);
                window.removeEventListener('pointermove', onPointer);
                trash.forEach((t) => t.dispose());
                tags.forEach((t) => t.remove());
                renderer.dispose();
                renderer.domElement.remove();
            };
        })();

        return () => {
            disposed = true;
            cleanup();
        };
    }, [track, logoUrl, brand, navy, ground, labels]);

    return <div ref={host} aria-hidden className={className} />;
}
