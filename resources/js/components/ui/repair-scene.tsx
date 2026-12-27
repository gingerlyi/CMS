import { drawWhileVisible, lineDrawing } from '@/lib/line-drawing';
import type { LineSegments, Object3D } from 'three';
import { useEffect, useRef, type RefObject } from 'react';

type Props = {
    /** The tall element whose scroll drives the repair: 0 at its top, 1 once it has scrolled through. */
    track?: RefObject<HTMLElement | null>;
    /** The words under the opening on a phone. The drawing fills the space above them. */
    words?: RefObject<HTMLElement | null>;
    /** Without a track: how far along the repair is, 0 to 1. Changes ease in. */
    progress?: number;
    logoUrl: string | null;
    brand: string;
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
type Turn = readonly [progress: number, rotX: number, rotY: number, rotZ: number];
const turnsWide: Turn[] = [
    [0, 0.42, -0.6, 0.18],
    [0.3, 0.55, -1.0, 0.3],
    [0.66, 0.5, -0.9, 0.25],
    [0.86, 0.12, -0.3, 0.05],
    [1, 0.04, -0.14, 0],
];
// On a tall screen it lies back instead, so the layers part upwards and downwards and nothing runs off the sides.
// How it is turned at the very start depends on the space above the words (see resize).
const turnsTall: Turn[] = [
    [0.3, -1.0, -0.1, 0.12],
    [0.4, -1.0, -0.1, 0.12],
    [0.5, 0.35, -0.75, 0.12],
    [0.58, 0.35, -0.75, 0.12],
    [0.7, -0.95, -0.1, 0.12],
    [0.86, 0.12, -0.3, 0.05],
    [1, 0.04, -0.14, 0],
];
const turnAt = (p: number, turns: Turn[]) => {
    let i = 0;
    while (i < turns.length - 2 && p > turns[i + 1][0]) i++;
    const [a, b] = [turns[i], turns[i + 1]];
    const k = smooth(clamp01((p - a[0]) / (b[0] - a[0])));
    return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k] as const;
};

// A phone drawn in lines like a technical drawing, built from simple shapes (no model file to download).
// three.js is loaded only when this mounts, so it stays out of the main bundle and off the server render.
export function RepairScene({ track, words, progress = 0, logoUrl, brand, ground = '#141414', labels = false, onProgress, className = '' }: Props) {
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

            const { keep, roundedBox, cylinder, ink, lineMats, wire, part, dispose } = lineDrawing(THREE, ground);
            const lineGrey = ink(0xcfcfcf);
            const lineDim = ink(0x8a8a8a);
            const lineRed = ink(brand);

            const W = 3,
                H = 6.2,
                R = 0.45;

            // Back cover with the camera bump: rings inside rings, like the elements of a lens.
            const back = part(wire(roundedBox(W, H, 0.16, R), lineGrey), wire(roundedBox(1.05, 1.7, 0.1, 0.32), lineGrey, -0.8, 2.3, -0.12));
            [0.38, -0.38].forEach((dy) =>
                [0.3, 0.23, 0.15].forEach((r, i) => back.add(wire(cylinder(r, 0.12 + i * 0.05), i === 2 ? lineDim : lineGrey, -0.8, 2.3 + dy, -0.2 - i * 0.03))),
            );
            back.add(wire(cylinder(0.07, 0.1, 20), lineDim, -0.35, 2.3, -0.2));

            // Battery with a red band and its connector.
            const battery = part(
                wire(roundedBox(2.3, 3.1, 0.2, 0.16), lineGrey),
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
            const frame = part(wire(roundedBox(W, H, 0.22, R, 0.14), lineGrey));
            [
                [1.6, 0.9],
                [1.0, 0.5],
                [0.3, 0.5],
            ].forEach(([y, h]) => frame.add(wire(roundedBox(0.06, h, 0.1, 0.03), lineGrey, W / 2 + 0.03, y, 0)));

            // The screen's picture: off until the repair is done, then the logo glowing on black.
            const canvas = document.createElement('canvas');
            canvas.width = 1080;
            canvas.height = 2360;
            const ctx = canvas.getContext('2d')!;
            const screenTex = keep(new THREE.CanvasTexture(canvas));
            screenTex.colorSpace = THREE.SRGBColorSpace;
            screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
            const glow = new THREE.Color(brand).offsetHSL(0, 0.15, 0.2).getStyle();
            const paintScreen = (logo?: HTMLImageElement) => {
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                if (logo) {
                    // Fitted inside a square, whatever shape the logo is.
                    const size = 880;
                    const scale = size / Math.max(logo.naturalWidth || 1, logo.naturalHeight || 1);
                    const w = (logo.naturalWidth || size) * scale,
                        h = (logo.naturalHeight || size) * scale;
                    const draw = () => ctx.drawImage(logo, (canvas.width - w) / 2, 620 + (size - h) / 2, w, h);
                    ctx.save();
                    const drawWith = (colour: string, blur: number) => {
                        ctx.shadowColor = colour;
                        ctx.shadowBlur = blur;
                        draw();
                    };
                    // Light around it, then black close in, so the gaps between the letters stay dark.
                    [320, 160, 60].forEach((blur) => drawWith(glow, blur));
                    for (let n = 0; n < 4; n++) drawWith('#000000', 32);
                    // Added onto itself, so its own colours shine too.
                    ctx.shadowColor = 'transparent';
                    ctx.globalCompositeOperation = 'lighter';
                    ctx.globalAlpha = 0.9;
                    draw();
                    ctx.restore();
                }
                ctx.fillStyle = '#ffffff';
                ctx.font = '700 88px "Barlow Condensed", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('Normal kembali', canvas.width / 2, 1640);
                screenTex.needsUpdate = true;
            };
            paintScreen();
            if (logoUrl) {
                const img = new Image();
                img.onload = () => !disposed && paintScreen(img);
                // The bundled logo is small, for the navbar; here it is shown large.
                img.src = logoUrl.replace('/images/logo.webp', '/images/logo-hd.webp');
            }
            const screenMat = keep(new THREE.MeshBasicMaterial({ map: screenTex, color: 0x000000, toneMapped: false }));
            const screen = new THREE.Mesh(keep(new THREE.PlaneGeometry(W - 0.32, H - 0.34)), screenMat);
            screen.position.z = 0.046;
            const glass = part(
                wire(roundedBox(W - 0.04, H - 0.04, 0.08, R - 0.02), lineGrey),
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
            ].map(([x, y]) => ({ obj: part(wire(screwGeo, lineGrey)), x, y }));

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
            let tall = false;
            let tagWidth = 0;
            let turns = turnsWide;
            // On a phone, how the camera frames the opening and everything after it: distance, and how far up the drawing sits.
            const opening = { z: 20.5, up: 0 };
            let up = 0;
            const resize = () => {
                const { width, height } = el.getBoundingClientRect();
                size = { w: width, h: height };
                renderer.setSize(width, height, false);
                renderer.domElement.style.width = `${width}px`;
                renderer.domElement.style.height = `${height}px`;
                camera.aspect = width / Math.max(1, height);
                tall = camera.aspect < 0.9 && width < 1024;
                // Pull back on narrow frames so the parts still fit when apart.
                baseZ = tall ? 20.5 : camera.aspect < 1 ? 21 : 16;
                camera.clearViewOffset();
                turns = turnsWide;
                if (tall) {
                    up = track ? height * 0.12 : 0;
                    // The opening: the phone fills the space between the navbar and the words. It stands where that
                    // is tall, and lies down where it is wide, which it is once a browser's own bars take their share.
                    const top = track ? 76 : 0;
                    const room = { w: width - 40, h: Math.max(100, (words?.current?.offsetTop ?? height) - 12 - top) };
                    const lie = clamp01((room.w / room.h - 0.75) / 0.6);
                    const mix = THREE.MathUtils.lerp;
                    const turn = [mix(0.3, -0.85, lie), mix(-0.55, -0.1, lie), mix(0.14, 0.95, lie)] as const;
                    turns = [[0, ...turn], ...turnsTall];
                    const reach = new THREE.Box3();
                    for (const x of [-W / 2, W / 2])
                        for (const y of [-H / 2, H / 2])
                            for (const z of [-0.4, 0.25]) reach.expandByPoint(new THREE.Vector3(x, y, z).applyEuler(new THREE.Euler(...turn)));
                    const span = reach.getSize(new THREE.Vector3());
                    const view = Math.max((span.y * height) / room.h, (span.x * height) / room.w);
                    // A little further back, because the near end of the phone is drawn larger.
                    opening.z = (view / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))) * 1.08;
                    opening.up = height / 2 - (top + room.h / 2);
                } else if (track && height <= 500 && width < 1024) {
                    // A phone held sideways: the drawing takes the right half, the words the left.
                    camera.setViewOffset(width, height, -width * 0.25, 0, width, height);
                }
                camera.updateProjectionMatrix();
                tagWidth = Math.max(0, ...tags.map((t) => t.offsetWidth));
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

                const [rx, ry, rz] = turnAt(p, turns);
                phone.rotation.set(rx - pointer.y * 0.08, ry + pointer.x * 0.15 + (1 - enter) * -1.1, rz);
                // Leaves room for the names on the right.
                phone.position.x = tall ? -1.05 * apart : 0;
                phone.position.y = (still ? 0 : Math.sin(time * 0.9) * 0.08) - (tall ? 0.45 * apart : 0);
                phone.scale.setScalar(0.85 + enter * 0.15);
                lineMats.forEach((m) => (m.opacity = enter));

                // The close look: the camera moves in on the board, and the faulty chip is drawn red.
                const close = ramp(p, timeline.closeIn) * (1 - ramp(p, timeline.closeOut));
                phone.updateMatrixWorld();
                faultChip.getWorldPosition(chip);
                // A narrow view takes in the board as a whole, not the chip at its edge.
                if (tall) chip.lerp(board.getWorldPosition(v), 0.8);
                look.set(0, 0, 0).lerp(chip, close);
                let z = baseZ;
                if (tall) {
                    const begun = ramp(p, [0.02, 0.18]);
                    z = opening.z + (baseZ - opening.z) * begun + 7.5 * apart;
                    camera.setViewOffset(size.w, size.h, 0, opening.up + (up - opening.up) * begun, size.w, size.h);
                }
                camera.position.set(0, 0.6 + (1 - p) * 0.8, z);
                camera.position.lerp(v.copy(closeOffset).multiplyScalar(tall ? 1.75 : 1).add(chip), close * 0.92);
                camera.lookAt(look);
                const fault = p > timeline.closeIn[0] + 0.04 && p < timeline.together[1] - 0.06;
                faultLines.material = fault ? lineRed : lineGrey;

                const on = ramp(p, timeline.screen);
                screen.visible = on > 0.001;
                // Breathes a little once lit.
                screenMat.color.setScalar(still ? on : on * (0.9 + 0.1 * Math.sin(time * 2)));

                // Names follow their parts while the phone is apart, and step aside for the close look.
                // On a phone they show on the way out only: there is no room for them while everything turns back.
                const tagShow = tall && p > timeline.closeOut[0] ? 0 : apart * clamp01(1 - close * 1.5);
                const spots = named.map((item) => {
                    // A screw is named beside itself, the layers off their right edge.
                    if (item.name === 'Sekrup') v.set(0.2, 0, 0);
                    else v.set(1.6, 0.9, 0);
                    v.applyMatrix4(item.obj.matrixWorld).project(camera);
                    return { x: Math.min(((v.x + 1) / 2) * size.w, size.w - tagWidth - 12), y: ((1 - v.y) / 2) * size.h - 7 };
                });
                if (tall) {
                    // One column down the right side, inside the screen, with room between the lines.
                    const x = Math.max(...spots.map((s) => s.x));
                    let last = -Infinity;
                    [...spots]
                        .sort((a, b) => a.y - b.y)
                        .forEach((s) => {
                            s.x = x;
                            last = s.y = Math.max(s.y, last + 22);
                        });
                }
                named.forEach((item, i) => {
                    tags[i].style.transform = `translate(${spots[i].x.toFixed(1)}px, ${spots[i].y.toFixed(1)}px)`;
                    tags[i].style.opacity = (tagShow * clamp01((apart - item.delay) * 3)).toFixed(3);
                });

                report.current?.(p);
                renderer.render(scene, camera);
            };

            const ro = new ResizeObserver(() => {
                resize();
                render(performance.now());
            });
            ro.observe(el);
            if (words?.current) ro.observe(words.current);
            window.addEventListener('pointermove', onPointer, { passive: true });
            resize();
            const stop = drawWhileVisible(el, (now) => {
                readScroll();
                render(now);
            });

            cleanup = () => {
                stop();
                ro.disconnect();
                window.removeEventListener('pointermove', onPointer);
                dispose();
                tags.forEach((t) => t.remove());
                renderer.dispose();
                renderer.domElement.remove();
            };
        })();

        return () => {
            disposed = true;
            cleanup();
        };
    }, [track, words, logoUrl, brand, ground, labels]);

    return <div ref={host} aria-hidden className={className} />;
}
