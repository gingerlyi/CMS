import { useIsMobile } from '@/hooks/use-mobile';
import { drawWhileVisible, lineDrawing } from '@/lib/line-drawing';
import type { LineBasicMaterial, Object3D } from 'three';
import { useCallback, useEffect, useRef, useState } from 'react';

// What lies on the bench. The scene below draws them in this order.
const tools = [
    { name: 'Lampu pembesar', use: 'Menerangi dan memperbesar jalur yang terlalu halus untuk mata.' },
    { name: 'Multimeter', use: 'Mengukur tegangan dan hambatan, supaya ketahuan jalur mana yang putus atau korslet.' },
    { name: 'Papan sirkuit', use: 'Komponen yang rusak dicari di sini satu per satu, sebelum diputuskan apa yang diganti.' },
    { name: 'Solder', use: 'Melepas komponen yang rusak, lalu memasang gantinya.' },
    { name: 'Obeng presisi', use: 'Membuka sekrup kecil di HP dan laptop tanpa merusak kepalanya.' },
    { name: 'Pinset', use: 'Memegang komponen dan kabel pita yang terlalu kecil untuk jari.' },
];

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

type Spot = { x: number; y: number; turn: number; w: number; h: number };

// Whether two tools would lie on top of each other: a grid of points over each one's footprint, tested against the other's.
function overlaps(a: Spot, b: Spot) {
    const covers = (p: Spot, q: Spot) => {
        for (let i = 0; i <= 6; i++)
            for (let j = 0; j <= 6; j++) {
                const u = (i / 6 - 0.5) * p.w,
                    v = (j / 6 - 0.5) * p.h;
                const dx = p.x + u * Math.cos(p.turn) - v * Math.sin(p.turn) - q.x,
                    dy = p.y + u * Math.sin(p.turn) + v * Math.cos(p.turn) - q.y;
                const x = dx * Math.cos(q.turn) + dy * Math.sin(q.turn),
                    y = -dx * Math.sin(q.turn) + dy * Math.cos(q.turn);
                if (Math.abs(x) < q.w / 2 && Math.abs(y) < q.h / 2) return true;
            }
        return false;
    };
    return covers(a, b) || covers(b, a);
}

type Props = {
    brand: string;
    /** Shown instead when the browser can't draw 3D. */
    photo: string;
    photoAlt: string;
    ground?: string;
};

// The repair bench, drawn in lines like the phone above it. Every tool can be picked up (click, tap, or its name as a
// button) to see what it is for, and dragged around the table.
export function Workbench({ brand, photo, photoAlt, ground = '#141414' }: Props) {
    const host = useRef<HTMLDivElement>(null);
    const tags = useRef<(HTMLLIElement | null)[]>([]);
    const [active, setActive] = useState<number | null>(null);
    const [failed, setFailed] = useState(false);
    // A narrower, deeper table on phones, so the tools stay large enough to touch.
    const narrow = useIsMobile();
    // Read every frame, so picking a tool doesn't rebuild the scene.
    const held = useRef<number | null>(null);
    const choose = useCallback((i: number | null) => {
        held.current = i;
        setActive(i);
    }, []);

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
            const canvas = renderer.domElement;
            canvas.style.display = 'block';
            // Sideways drags move a tool; up and down still scrolls the page.
            canvas.style.touchAction = 'pan-y';
            el.appendChild(canvas);

            const { keep, roundedBox, cylinder, ink, wire, part, dispose } = lineDrawing(THREE, ground);
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);

            // On the bench x runs right, y runs away from the viewer and z points up.
            const bench = new THREE.Group();
            bench.rotation.x = -Math.PI / 2;
            const room = part(bench);
            scene.add(room);

            const red = new THREE.Color(brand).lerp(new THREE.Color('#ffffff'), 0.18).getHex();

            // More shapes. Rods lie along y and are drawn with few sides, so their edges show from the side too.
            const rod = (tip: number, end: number, length: number, sides = 6) => keep(new THREE.CylinderGeometry(tip, end, length, sides));
            const strokes = (points: number[], mat: LineBasicMaterial) => {
                const g = keep(new THREE.BufferGeometry());
                g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
                return new THREE.LineSegments(g, mat);
            };
            const curve = (points: [number, number, number][], mat: LineBasicMaterial, steps = 48) => {
                const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
                return new THREE.Line(keep(new THREE.BufferGeometry().setFromPoints(path.getPoints(steps))), mat);
            };
            const bar = (from: [number, number, number], to: [number, number, number], r: number, mat: LineBasicMaterial) => {
                const a = new THREE.Vector3(...from),
                    b = new THREE.Vector3(...to);
                const g = wire(rod(r, r, a.distanceTo(b)), mat);
                g.position.copy(a).lerp(b, 0.5);
                g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
                return g;
            };

            // The table: top, legs, and a mat ruled in squares.
            const [tableW, tableD] = narrow ? [11.4, 13] : [21, 10.6];
            const matSpot = narrow ? { x: 0.6, y: -0.3, w: 9, h: 9 } : { x: 0, y: -0.5, w: 11, h: 8 };
            const tableInk = ink(0xbdbdbd),
                legInk = ink(0x5a5a5a),
                matInk = ink(0x707070),
                gridInk = ink(0x303030);
            bench.add(wire(roundedBox(tableW, tableD, 0.45, 0.35), tableInk, 0, 0, -0.29));
            const legGeo = keep(new THREE.BoxGeometry(0.6, 0.6, 8));
            [-1, 1].forEach((sx) =>
                [-1, 1].forEach((sy) => bench.add(wire(legGeo, legInk, sx * (tableW / 2 - 0.9), sy * (tableD / 2 - 0.9), -4.52))),
            );
            const rule: number[] = [];
            for (let x = 1; x < matSpot.w; x++) rule.push(x - matSpot.w / 2, -matSpot.h / 2, 0.01, x - matSpot.w / 2, matSpot.h / 2, 0.01);
            for (let y = 1; y < matSpot.h; y++) rule.push(-matSpot.w / 2, y - matSpot.h / 2, 0.01, matSpot.w / 2, y - matSpot.h / 2, 0.01);
            const matGroup = part(wire(roundedBox(matSpot.w, matSpot.h, 0.06, 0.3), matInk, 0, 0, -0.03), strokes(rule, gridInk));
            matGroup.position.set(matSpot.x, matSpot.y, 0);
            bench.add(matGroup);

            type Model = {
                /** Lifted when picked up. */
                hold: Object3D;
                /** Stays on the table. */
                stay?: Object3D;
                /** Footprint, height and how far it is lifted. */
                w: number;
                h: number;
                tall: number;
                lift: number;
                home: [number, number, number];
                inks: LineBasicMaterial[];
                /** What the tool does in the hand: k is 0 on the table, 1 picked up; t is seconds. */
                play?: (k: number, t: number) => void;
            };
            // Each tool has its own inks, so it can stand out or step back on its own.
            const tone = () => ({ main: ink(0xd6d6d6), dim: ink(0x8a8a8a), hot: ink(red) });

            // Magnifier lamp: stands at the back and lights whatever is under its head.
            const lampReach = narrow ? ([3.1, -3.4] as const) : ([4.6, -3] as const);
            const lamp = ((): Model => {
                const { main, dim, hot } = tone();
                const [hx, hy] = lampReach;
                const top = 5.2;
                const hold = part(
                    wire(cylinder(0.95, 0.22, 32), main, 0, 0, 0.11),
                    wire(cylinder(0.3, 0.3, 20), dim, 0, 0, 0.35),
                    bar([0, 0, 0.4], [-0.5, 0.3, 3.6], 0.09, main),
                    bar([-0.5, 0.3, 3.6], [hx * 0.82, hy * 0.82, top + 0.15], 0.09, main),
                    wire(cylinder(0.2, 0.36, 16), dim, -0.5, 0.3, 3.6),
                );
                const head = part(
                    wire(cylinder(1.25, 0.34, 48), main),
                    wire(cylinder(0.98, 0.36, 48), dim),
                    wire(cylinder(0.92, 0.38, 48), dim),
                    wire(cylinder(0.12, 0.2, 12), hot, 0, 1.12, 0.16),
                );
                head.position.set(hx, hy, top);
                head.rotation.x = 0.35;
                hold.add(head);
                const light = keep(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
                const pool = keep(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
                const beamGeo = keep(new THREE.CylinderGeometry(0.95, 2.7, top - 0.2, 48, 1, true));
                beamGeo.rotateX(Math.PI / 2);
                const beam = new THREE.Mesh(beamGeo, light);
                beam.position.set(hx, hy, (top - 0.2) / 2);
                const spot = new THREE.Mesh(keep(new THREE.CircleGeometry(2.7, 64)), pool);
                spot.position.set(hx, hy, 0.02);
                const glow = part(beam, spot);
                hold.add(glow);
                return {
                    hold,
                    w: 1.9,
                    h: 1.9,
                    tall: 3.4,
                    lift: 0,
                    home: narrow ? [-3.4, 4.9, 0] : [-4.4, 3.9, 0],
                    inks: [main, dim, hot],
                    play: (k) => {
                        light.opacity = 0.07 * k;
                        pool.opacity = 0.1 * k;
                        glow.visible = k > 0.01;
                    },
                };
            })();

            // Multimeter: the dial turns and the display counts up to a reading.
            const meter = ((): Model => {
                const { main, dim, hot } = tone();
                const body = part(
                    wire(roundedBox(2.3, 3.9, 0.6, 0.32), main, 0, 0, 0.3),
                    wire(roundedBox(1.9, 3.5, 0.06, 0.2), dim, 0, 0, 0.63),
                    wire(roundedBox(1.6, 0.95, 0.06, 0.08), main, 0, 1.1, 0.68),
                );
                const dial = part(wire(cylinder(0.52, 0.16, 32), main), wire(roundedBox(0.14, 0.86, 0.1, 0.05), hot, 0, 0, 0.12));
                dial.position.set(0, -0.3, 0.74);
                body.add(dial);
                const ticks: number[] = [];
                for (let i = 0; i < 12; i++) {
                    const a = (i / 12) * Math.PI * 2;
                    ticks.push(Math.cos(a) * 0.62, -0.3 + Math.sin(a) * 0.62, 0.67, Math.cos(a) * 0.74, -0.3 + Math.sin(a) * 0.74, 0.67);
                }
                body.add(strokes(ticks, dim));
                [-0.55, 0, 0.55].forEach((x) => body.add(wire(cylinder(0.13, 0.12, 16), dim, x, -1.42, 0.7)));

                const face = document.createElement('canvas');
                face.width = 320;
                face.height = 180;
                const ctx = face.getContext('2d')!;
                const tex = keep(new THREE.CanvasTexture(face));
                tex.colorSpace = THREE.SRGBColorSpace;
                let drawn = '';
                const show = (text: string, lit: boolean) => {
                    if (drawn === text + lit) return;
                    drawn = text + lit;
                    ctx.fillStyle = lit ? '#dfe6e2' : '#1d1d1d';
                    ctx.fillRect(0, 0, face.width, face.height);
                    ctx.fillStyle = lit ? '#101312' : '#8a8a8a';
                    ctx.font = '500 84px "IBM Plex Mono", monospace';
                    ctx.textAlign = 'right';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(text, 292, 96);
                    tex.needsUpdate = true;
                };
                show('0.00V', false);
                const display = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.42, 0.8)), keep(new THREE.MeshBasicMaterial({ map: tex })));
                display.position.set(0, 1.1, 0.72);
                body.add(display);
                body.position.x = -0.6;

                // The two probes and their leads.
                const probe = (x: number, mat: LineBasicMaterial) =>
                    part(wire(rod(0.07, 0.12, 1.5), mat, x, -0.2, 0.13), wire(rod(0.015, 0.035, 0.55), main, x, 0.8, 0.13));
                const hold = part(
                    body,
                    probe(1.05, hot),
                    probe(1.5, main),
                    curve([[-0.6, -1.42, 0.78], [-0.5, -2.15, 0.35], [0.5, -2.2, 0.08], [1.05, -1.7, 0.1], [1.05, -0.95, 0.13]], hot), // prettier-ignore
                    curve([[-0.05, -1.42, 0.78], [0.05, -2.05, 0.4], [0.9, -2.35, 0.08], [1.5, -1.85, 0.1], [1.5, -0.95, 0.13]], main), // prettier-ignore
                );
                return {
                    hold,
                    w: 3.6,
                    h: 4.4,
                    tall: 0.9,
                    lift: 2,
                    home: narrow ? [-3.3, -0.4, 0.06] : [-7.7, -0.7, 0.1],
                    inks: [main, dim, hot],
                    play: (k, t) => {
                        dial.rotation.z = -1.9 * k;
                        const reading = k > 0.97 ? 5 + 0.01 * (Math.floor(t * 2.5) % 3) : 5 * k;
                        show(`${reading.toFixed(2)}V`, k > 0.15);
                    },
                };
            })();

            // Circuit board: the faulty chip shows red once it is in the hand.
            const board = ((): Model => {
                const { main, dim, hot } = tone();
                const hold = part(wire(roundedBox(4.6, 3.2, 0.12, 0.14), main, 0, 0, 0.1));
                const add = (w: number, h: number, d: number, x: number, y: number, mat = main) => {
                    const g = wire(roundedBox(w, h, d, 0.05), mat, x, y, 0.16 + d / 2);
                    hold.add(g);
                    return g;
                };
                const chip = add(0.95, 0.95, 0.16, -0.15, 0.1);
                const pins: number[] = [];
                for (let i = 0; i < 7; i++) {
                    const o = -0.36 + i * 0.12;
                    pins.push(-0.15 + o, 0.58, 0.2, -0.15 + o, 0.74, 0.17, -0.15 + o, -0.38, 0.2, -0.15 + o, -0.54, 0.17);
                    pins.push(0.33, 0.1 + o, 0.2, 0.49, 0.1 + o, 0.17, -0.63, 0.1 + o, 0.2, -0.79, 0.1 + o, 0.17);
                }
                hold.add(strokes(pins, dim));
                add(0.5, 0.7, 0.12, -1.45, -0.75);
                add(0.42, 0.42, 0.1, 0.85, -0.95, dim);
                add(0.42, 0.42, 0.1, 1.4, -0.95, dim);
                // Transformer, heat sink fins, capacitors, a row of connectors and the screw holes.
                add(1, 0.95, 0.6, -1.6, 0.85);
                add(1.02, 0.4, 0.62, -1.6, 0.85, dim);
                for (let i = 0; i < 5; i++) add(0.08, 0.95, 0.5, 1.15 + i * 0.2, 0.75, i % 2 ? dim : main);
                const can = cylinder(0.2, 0.5, 12);
                [
                    [-0.55, 1.15],
                    [-0.05, 1.15],
                    [0.45, 1.15],
                ].forEach(([x, y]) => hold.add(wire(can, main, x, y, 0.41)));
                for (let i = 0; i < 6; i++) add(0.2, 0.22, 0.18, -0.75 + i * 0.27, -1.4, dim);
                [-1, 1].forEach((sx) => [-1, 1].forEach((sy) => hold.add(wire(cylinder(0.1, 0.02, 16), dim, sx * 2.1, sy * 1.4, 0.17))));
                // prettier-ignore
                hold.add(strokes([
                    -0.79, 0.1, 0.17, -1.45, 0.1, 0.17, -1.45, 0.1, 0.17, -1.45, -0.4, 0.17,
                    0.49, 0.22, 0.17, 0.9, 0.22, 0.17, 0.9, 0.22, 0.17, 1.15, 0.4, 0.17,
                    0.49, -0.14, 0.17, 0.85, -0.5, 0.17, 0.85, -0.5, 0.17, 0.85, -0.74, 0.17,
                    0.49, -0.02, 0.17, 1.4, -0.02, 0.17, 1.4, -0.02, 0.17, 1.4, -0.74, 0.17,
                    -0.27, -0.54, 0.17, -0.27, -1.29, 0.17, 0.09, -0.54, 0.17, 0.09, -1.29, 0.17,
                    -1.2, -0.75, 0.17, -0.55, -1.29, 0.17,
                ], dim));
                const chipLines = chip.children[1] as unknown as { material: LineBasicMaterial };
                return {
                    hold,
                    w: 4.7,
                    h: 3.3,
                    tall: 0.9,
                    lift: 1.9,
                    home: narrow ? [1.8, 1.1, -0.06] : [0.2, 0.5, -0.07],
                    inks: [main, dim, hot],
                    play: (k) => (chipLines.material = k > 0.4 ? hot : main),
                };
            })();

            // Soldering iron: rests in the coil of its stand, and its tip shows red in the hand.
            const solder = ((): Model => {
                const { main, dim, hot } = tone();
                const tilt = -0.52;
                const tip = wire(rod(0.02, 0.09, 0.5, 8), main, 0, 2.05, 0);
                const iron = part(
                    wire(rod(0.24, 0.2, 2, 8), main, 0, -1, 0),
                    wire(rod(0.3, 0.3, 0.14, 8), dim, 0, 0.05, 0),
                    wire(rod(0.27, 0.2, 0.5, 8), dim, 0, -0.35, 0),
                    wire(rod(0.09, 0.11, 1.7, 8), main, 0, 0.95, 0),
                    tip,
                );
                iron.rotation.x = tilt;
                iron.position.set(0, -0.4, 1.35);
                const spring: [number, number, number][] = [];
                for (let i = 0; i <= 90; i++) {
                    const a = (i / 90) * Math.PI * 9;
                    const r = 0.42 - (i / 90) * 0.16;
                    spring.push([Math.cos(a) * r, 0.25 + (i / 90) * 1.7, Math.sin(a) * r]);
                }
                const coil = part(curve(spring, dim, 500));
                coil.rotation.x = tilt;
                coil.position.copy(iron.position);
                const stay = part(
                    wire(roundedBox(2, 3.1, 0.2, 0.2), main, 0, 0.1, 0.1),
                    wire(roundedBox(1.3, 0.8, 0.12, 0.1), dim, 0, -0.9, 0.26),
                    bar([0, 0.9, 0.2], [0, 0.65, 0.95], 0.08, main),
                    coil,
                );
                const tipLines = tip.children[1] as unknown as { material: LineBasicMaterial };
                return {
                    hold: iron,
                    stay,
                    w: 2.1,
                    h: 3.9,
                    tall: 2,
                    lift: 1.7,
                    // Turned sideways: pointing at the viewer, it would show only its end.
                    home: narrow ? [3.3, 4.55, 1.05] : [7.7, 1.2, 0.95],
                    inks: [main, dim, hot],
                    play: (k) => {
                        // Out of the coil along its own length first, then up.
                        iron.position.set(0, -0.4 - 1.5 * k, 1.35 + 0.5 * k);
                        tipLines.material = k > 0.5 ? hot : main;
                    },
                };
            })();

            // Precision screwdrivers: three sizes, turning as if driving a screw.
            const drivers = ((): Model => {
                const { main, dim, hot } = tone();
                const each = [
                    [-0.62, 1.5, 1.3],
                    [0, 1.3, 1.1],
                    [0.62, 1.1, 0.9],
                ].map(([x, handle, blade], i) => {
                    const g = part(
                        wire(rod(0.18, 0.18, handle), main, 0, -handle / 2, 0),
                        wire(rod(0.1, 0.18, 0.18), i === 0 ? hot : dim, 0, 0.09, 0),
                        wire(rod(0.13, 0.13, 0.16), dim, 0, -handle - 0.1, 0),
                        wire(rod(0.05, 0.05, blade), main, 0, 0.18 + blade / 2, 0),
                    );
                    g.position.set(x, 0.1, 0.19);
                    return g;
                });
                return {
                    hold: part(...each),
                    w: 1.8,
                    h: 3.3,
                    tall: 0.5,
                    lift: 1.8,
                    home: narrow ? [-1.6, -4.7, 1.35] : [-2.9, -3, 1.3],
                    inks: [main, dim, hot],
                    play: (k, t) => each.forEach((g, i) => (g.rotation.y = k * t * (2.4 - i * 0.5))),
                };
            })();

            // Tweezers: pinch open and shut.
            const tweezers = ((): Model => {
                const { main, dim, hot } = tone();
                const leg = (side: number) => {
                    const s = new THREE.Shape();
                    [
                        [0, 0],
                        [0.2, 0],
                        [0.24, -1.1],
                        [0.17, -2.4],
                        [0.04, -3.4],
                        [0, -3.4],
                    ].forEach(([x, y], i) => (i ? s.lineTo(x * side, y) : s.moveTo(x * side, y)));
                    const g = part(wire(keep(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false })), main));
                    const grip: number[] = [];
                    for (let i = 0; i < 6; i++) grip.push(0.04 * side, -1.1 - i * 0.12, 0.09, 0.18 * side, -1.1 - i * 0.12, 0.09);
                    g.add(strokes(grip, dim));
                    g.position.set(0, 1.7, 0.04);
                    return g;
                };
                const legs = [leg(-1), leg(1)];
                return {
                    hold: part(...legs, wire(roundedBox(0.44, 0.5, 0.12, 0.06), hot, 0, 1.55, 0.09)),
                    w: 1,
                    h: 3.6,
                    tall: 0.4,
                    lift: 1.8,
                    home: narrow ? [3.4, -3.9, 0.5] : [3.9, -2.9, 0.75],
                    inks: [main, dim, hot],
                    play: (k, t) => {
                        const open = 0.1 - 0.075 * k * (0.5 + 0.5 * Math.sin(t * 4));
                        legs[0].rotation.z = -open;
                        legs[1].rotation.z = open;
                    },
                };
            })();

            const hitMat = keep(new THREE.MeshBasicMaterial());
            const guideInk = () => keep(new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.16, gapSize: 0.12, transparent: true, opacity: 0 }));
            const items = [lamp, meter, board, solder, drivers, tweezers].map((model) => {
                const [x, y, turn] = model.home;
                const place = new THREE.Group();
                place.position.set(x, y, 0);
                const lifted = new THREE.Group();
                const turned = part(model.hold);
                turned.rotation.z = turn;
                lifted.add(turned);
                place.add(lifted);
                const onTable = new THREE.Group();
                onTable.rotation.z = turn;
                if (model.stay) onTable.add(model.stay);
                place.add(onTable);
                // A plain box around the tool is what the pointer hits: thin tools would be hard to touch otherwise.
                const hit = new THREE.Mesh(keep(new THREE.BoxGeometry(model.w, model.h, model.tall)), hitMat);
                hit.position.z = model.tall / 2;
                hit.visible = false;
                turned.add(hit);
                // Where it belongs, dashed on the table while it is in the hand, as in an exploded drawing.
                const [a, b] = [model.w / 2, model.h / 2];
                const guide = guideInk();
                const outline = strokes([-a, -b, 0.02, a, -b, 0.02, a, -b, 0.02, a, b, 0.02, a, b, 0.02, -a, b, 0.02, -a, b, 0.02, -a, -b, 0.02], guide as unknown as LineBasicMaterial); // prettier-ignore
                outline.computeLineDistances();
                onTable.add(outline);
                bench.add(place);
                const spot: Spot = { x, y, turn, w: model.w, h: model.h };
                return { ...model, place, lifted, hit, guide, spot, k: 0, light: 0.8, hover: 0 };
            });
            const hits = items.map((item) => item.hit);

            const ray = new THREE.Raycaster();
            const ndc = new THREE.Vector2();
            const local = new THREE.Ray();
            const inverse = new THREE.Matrix4();
            const aim = (e: PointerEvent) => {
                const r = canvas.getBoundingClientRect();
                ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
                ray.setFromCamera(ndc, camera);
            };
            const toolAt = (e: PointerEvent) => {
                aim(e);
                const [first] = ray.intersectObjects(hits, false);
                return first ? hits.indexOf(first.object as (typeof hits)[number]) : -1;
            };
            const tablePoint = (e: PointerEvent) => {
                aim(e);
                local.copy(ray.ray).applyMatrix4(inverse.copy(bench.matrixWorld).invert());
                const t = -local.origin.z / local.direction.z;
                return [local.origin.x + local.direction.x * t, local.origin.y + local.direction.y * t];
            };

            let hovered = -1;
            let grab: { i: number; px: number; py: number; dx: number; dy: number; from: Spot; moved: boolean; wasHeld: boolean } | null = null;
            const setCursor = () => (canvas.style.cursor = grab?.moved ? 'grabbing' : hovered >= 0 ? 'grab' : '');
            const onDown = (e: PointerEvent) => {
                if (e.button !== 0) return;
                const i = toolAt(e);
                if (i < 0) return choose(null);
                const [x, y] = tablePoint(e);
                const { spot } = items[i];
                grab = { i, px: e.clientX, py: e.clientY, dx: spot.x - x, dy: spot.y - y, from: { ...spot }, moved: false, wasHeld: held.current === i };
                canvas.setPointerCapture(e.pointerId);
            };
            const onMove = (e: PointerEvent) => {
                if (!grab) {
                    if (e.pointerType === 'mouse') hovered = toolAt(e);
                    return setCursor();
                }
                if (!grab.moved && Math.hypot(e.clientX - grab.px, e.clientY - grab.py) > 6) {
                    grab.moved = true;
                    choose(grab.i);
                    setCursor();
                }
                if (!grab.moved) return;
                const { spot } = items[grab.i];
                const [x, y] = tablePoint(e);
                const c = Math.abs(Math.cos(spot.turn)),
                    s = Math.abs(Math.sin(spot.turn));
                const roomX = tableW / 2 - (c * spot.w + s * spot.h) / 2 - 0.15,
                    roomY = tableD / 2 - (s * spot.w + c * spot.h) / 2 - 0.15;
                spot.x = clamp(x + grab.dx, -roomX, roomX);
                spot.y = clamp(y + grab.dy, -roomY, roomY);
            };
            const onUp = () => {
                if (!grab) return;
                const { i, from, moved, wasHeld } = grab;
                grab = null;
                // Put down where it was let go; back to where it came from if something else lies there.
                if (moved && items.some((other, j) => j !== i && overlaps(items[i].spot, other.spot))) Object.assign(items[i].spot, from);
                choose(moved || wasHeld ? null : i);
                setCursor();
            };
            // The browser took the gesture over to scroll the page.
            const onCancel = () => {
                if (grab?.moved) {
                    Object.assign(items[grab.i].spot, grab.from);
                    choose(null);
                }
                grab = null;
            };
            const onLeave = () => {
                hovered = -1;
            };
            canvas.addEventListener('pointerdown', onDown);
            canvas.addEventListener('pointermove', onMove);
            canvas.addEventListener('pointerup', onUp);
            canvas.addEventListener('pointercancel', onCancel);
            canvas.addEventListener('pointerleave', onLeave);

            const pointer = { x: 0, tx: 0 };
            const onPointer = (e: PointerEvent) => (pointer.tx = (e.clientX / window.innerWidth) * 2 - 1);
            window.addEventListener('pointermove', onPointer, { passive: true });

            // The camera rises over the table as the section scrolls by. It stands just far enough back for these points
            // to fit at every height.
            const pitches = [0.5, 0.72] as const;
            const target = new THREE.Vector3(0, narrow ? 0.4 : 0.9, 0);
            const v = new THREE.Vector3();
            const aimCamera = (pitch: number, far: number) => {
                camera.position.set(0, Math.sin(pitch) * far, Math.cos(pitch) * far).add(target);
                camera.lookAt(target);
                camera.updateMatrixWorld();
            };
            const lampTop = new THREE.Vector3(lamp.home[0] + lampReach[0], 5.9, -lamp.home[1] - lampReach[1]);
            const mustFit = [
                lampTop,
                ...[-1, 1].flatMap((sx) => [-1, 1].map((sy) => new THREE.Vector3((sx * tableW) / 2, sy > 0 ? -0.6 : 0, (sy * tableD) / 2))),
            ];
            let far = 40;
            let size = { w: 1, h: 1 };
            const resize = () => {
                const { width, height } = el.getBoundingClientRect();
                size = { w: width, h: height };
                renderer.setSize(width, height, false);
                canvas.style.width = `${width}px`;
                canvas.style.height = `${height}px`;
                camera.aspect = width / Math.max(1, height);
                camera.updateProjectionMatrix();
                for (far = 12; far < 120; far += 0.5) {
                    const fits = pitches.every((pitch) => {
                        aimCamera(pitch, far);
                        return mustFit.every((p) => {
                            v.copy(p).project(camera);
                            return Math.abs(v.x) < 0.95 && v.y < 0.94 && v.y > (narrow ? -0.9 : -0.62);
                        });
                    });
                    if (fits) break;
                }
            };

            let entered = still ? 10 : -1;
            let last = performance.now();
            const start = last;
            const render = (now: number) => {
                const dt = Math.min(0.05, (now - last) / 1000);
                last = now;
                const time = (now - start) / 1000;
                const ease = (speed: number) => (still ? 1 : 1 - Math.exp(-dt * speed));

                // Tools are laid out one after another once the table is well in view.
                const rect = el.getBoundingClientRect();
                if (entered < 0 && rect.top < window.innerHeight * 0.6) entered = 0;
                if (entered >= 0 && entered < 10) entered += dt;

                const through = clamp((window.innerHeight - rect.top) / (window.innerHeight + rect.height), 0, 1);
                aimCamera(still ? 0.62 : pitches[0] + (pitches[1] - pitches[0]) * through, far);
                pointer.x += (pointer.tx - pointer.x) * ease(3);
                room.rotation.y = still || grab ? room.rotation.y : pointer.x * 0.06;

                const lampOn = items[0].k;
                const lampAt = items[0].place.position;
                items.forEach((item, i) => {
                    const { place, lifted, spot } = item;
                    const up = held.current === i;
                    item.k += ((up ? 1 : 0) - item.k) * ease(7);
                    item.hover += ((hovered === i ? 1 : 0) - item.hover) * ease(12);
                    const k = item.k;
                    place.position.x += (spot.x - place.position.x) * ease(grab?.i === i ? 24 : 9);
                    place.position.y += (spot.y - place.position.y) * ease(grab?.i === i ? 24 : 9);

                    const drop = smooth(clamp((entered - i * 0.13) / 0.7, 0, 1));
                    const raise = item.lift ? k * item.lift + item.hover * (1 - k) * 0.18 : 0;
                    lifted.position.z = raise + (1 - drop) * 3.5 + (item.lift && !still ? k * Math.sin(time * 1.6) * 0.06 : 0);
                    lifted.rotation.x = item.lift ? k * 0.42 : 0;
                    item.guide.opacity = item.lift ? k * 0.45 : 0;
                    item.play?.(k, time);

                    // The tool in the hand is drawn brightest and the rest step back, except what the lamp shines on.
                    const lit =
                        i > 0 && Math.hypot(place.position.x - lampAt.x - lampReach[0], place.position.y - lampAt.y - lampReach[1]) < 3.4
                            ? lampOn
                            : 0;
                    const goal = up || hovered === i ? 1 : Math.max(lit, held.current === null ? 0.8 : 0.42);
                    item.light += (goal - item.light) * ease(8);
                    item.inks.forEach((m) => (m.opacity = item.light * drop));
                });

                // Names sit in front of their tools on wide screens; on narrow ones they are a plain row of buttons.
                const wide = window.innerWidth >= 1024;
                items.forEach((item, i) => {
                    const tag = tags.current[i];
                    if (!tag) return;
                    if (!wide) {
                        tag.style.transform = tag.style.opacity = '';
                        return;
                    }
                    const { spot, place } = item;
                    const front = (Math.abs(Math.sin(spot.turn)) * spot.w + Math.abs(Math.cos(spot.turn)) * spot.h) / 2;
                    v.set(place.position.x, place.position.y - front, 0);
                    bench.localToWorld(v).project(camera);
                    const x = ((v.x + 1) / 2) * size.w,
                        y = ((1 - v.y) / 2) * size.h;
                    tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`;
                    tag.style.opacity = clamp((entered - 0.6 - i * 0.13) / 0.4, 0, 1).toFixed(3);
                });

                renderer.render(scene, camera);
            };

            const ro = new ResizeObserver(() => {
                resize();
                render(performance.now());
            });
            ro.observe(el);
            resize();
            const stop = drawWhileVisible(el, render);

            cleanup = () => {
                stop();
                ro.disconnect();
                window.removeEventListener('pointermove', onPointer);
                dispose();
                renderer.dispose();
                canvas.remove();
            };
        })().catch(() => !disposed && setFailed(true));

        return () => {
            disposed = true;
            cleanup();
        };
    }, [brand, ground, narrow, choose]);

    if (failed) return <img src={photo} alt={photoAlt} loading="lazy" className="aspect-[4/3] w-full rounded-[6px] object-cover sm:aspect-[16/9]" />;

    const tool = active === null ? null : tools[active];

    return (
        <div className="relative">
            <div
                ref={host}
                aria-hidden
                className="h-[104vw] max-h-[620px] [mask-image:linear-gradient(#000_82%,transparent)] md:h-[72svh] md:max-h-[860px] md:min-h-[520px] lg:-mt-28 lg:h-[84svh]"
            />
            <div
                aria-live="polite"
                className="flex min-h-[7.5rem] flex-col justify-center gap-2 px-5 text-center sm:px-8 lg:pointer-events-none lg:absolute lg:inset-x-0 lg:bottom-[4svh] lg:h-20 lg:min-h-0 lg:flex-row lg:items-start lg:gap-8"
            >
                {tool ? (
                    <>
                        <p className="display text-[1.8rem] lg:text-[2.2rem] lg:whitespace-nowrap">{tool.name}</p>
                        <p className="mx-auto max-w-[44ch] text-[17px] leading-relaxed text-balance text-white/80 lg:mx-0 lg:text-left">{tool.use}</p>
                    </>
                ) : (
                    <p className="text-[17px] leading-relaxed text-white/80">Ambil satu perkakas, atau geser untuk memindahkannya di meja.</p>
                )}
            </div>
            <ul className="mt-2 grid grid-cols-2 gap-2 px-5 sm:grid-cols-3 sm:px-8 lg:mt-0 lg:contents">
                {tools.map(({ name }, i) => (
                    <li
                        key={name}
                        ref={(li) => {
                            tags.current[i] = li;
                        }}
                        className="lg:absolute lg:top-0 lg:left-0 lg:opacity-0"
                    >
                        <button
                            type="button"
                            aria-pressed={active === i}
                            onClick={() => choose(active === i ? null : i)}
                            className={`min-h-11 w-full rounded-full border px-4 text-[15px] whitespace-nowrap transition-colors duration-200 lg:min-h-0 lg:w-auto lg:border-0 lg:px-3 lg:py-1.5 lg:font-mono lg:text-[13px] lg:[text-shadow:0_0_6px_#141414,0_0_12px_#141414] ${active === i ? 'border-white bg-white text-black lg:[text-shadow:none]' : 'border-white/25 text-white/85 hover:text-white'}`}
                        >
                            {name}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
