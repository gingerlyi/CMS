import type { lineDrawing } from '@/lib/line-drawing';
import type { LineBasicMaterial, Object3D } from 'three';

// What lies on the bench, in the order benchTools returns them.
export const tools = [
    { name: 'Lampu pembesar', use: 'Menerangi dan memperbesar jalur yang terlalu halus untuk mata.' },
    { name: 'Multimeter', use: 'Mengukur tegangan dan hambatan, supaya ketahuan jalur mana yang putus atau korslet.' },
    { name: 'Papan sirkuit', use: 'Komponen yang rusak dicari di sini satu per satu, sebelum diputuskan apa yang diganti.' },
    { name: 'Solder', use: 'Melepas komponen yang rusak, lalu memasang gantinya.' },
    { name: 'Obeng presisi', use: 'Membuka sekrup kecil di HP dan laptop tanpa merusak kepalanya.' },
    { name: 'Pinset', use: 'Memegang komponen dan kabel pita yang terlalu kecil untuk jari.' },
    { name: 'Catu daya', use: 'Memberi tegangan yang pas ke papan yang sedang diuji.' },
    { name: 'Blower', use: 'Melepas chip dengan udara panas, saat kakinya terlalu banyak untuk solder.' },
    { name: 'Kotak sekrup', use: 'Memisahkan sekrup dan komponen kecil, supaya kembali ke tempatnya masing-masing.' },
    { name: 'Timah solder', use: 'Dilelehkan untuk menyambung kaki komponen ke papan.' },
    { name: 'Penyedot timah', use: 'Menyedot timah cair, supaya komponen lama bisa dilepas.' },
    { name: 'Tang potong', use: 'Memotong kabel dan sisa kaki komponen.' },
    { name: 'Kuas', use: 'Menyapu debu dan kotoran dari sela-sela komponen.' },
    { name: 'Pengukur freon', use: 'Membaca tekanan freon di AC dan kulkas, supaya isinya pas.' },
    { name: 'Kunci inggris', use: 'Mengencangkan mur pipa dan dudukan kompresor.' },
];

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
    /** How far it leans towards the viewer in the hand. Standing things stay upright. */
    lean?: number;
    home: [number, number, number];
    inks: LineBasicMaterial[];
    /** What the tool does in the hand: k is 0 on the table, 1 picked up; t is seconds. */
    play?: (k: number, t: number) => void;
};

// The tools on the repair bench, drawn in lines. x runs right, y away from the viewer and z up from the table.
export function benchTools(
    THREE: typeof import('three'),
    { keep, roundedBox, cylinder, rod, strokes, curve, bar, ink, wire, part }: ReturnType<typeof lineDrawing>,
    red: number,
    narrow: boolean,
) {
    // Each tool has its own inks, so it can stand out or step back on its own.
    const tone = () => ({ main: ink(0xd6d6d6), dim: ink(0x8a8a8a), hot: ink(red) });

    // A small screen: numbers in grey, dark on light once lit.
    const readout = (w: number, h: number, idle: string) => {
        const canvas = document.createElement('canvas');
        canvas.height = 180;
        canvas.width = Math.round((180 * w) / h);
        const ctx = canvas.getContext('2d')!;
        const tex = keep(new THREE.CanvasTexture(canvas));
        tex.colorSpace = THREE.SRGBColorSpace;
        let drawn = '';
        const show = (text: string, lit: boolean) => {
            if (drawn === text + lit) return;
            drawn = text + lit;
            ctx.fillStyle = lit ? '#dfe6e2' : '#1d1d1d';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = lit ? '#101312' : '#8a8a8a';
            ctx.font = '500 84px "IBM Plex Mono", monospace';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, canvas.width - 28, 96);
            tex.needsUpdate = true;
        };
        show(idle, false);
        return { face: new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), keep(new THREE.MeshBasicMaterial({ map: tex }))), show };
    };
    // A flat piece cut to an outline.
    const plate = (points: [number, number][], depth: number, mat: LineBasicMaterial) => {
        const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
        return wire(keep(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })), mat);
    };
    // The front of something that stands on the table: drawn flat, then stood up facing the viewer.
    const front = (y: number, z: number, ...things: Object3D[]) => {
        const g = part(...things);
        g.rotation.x = Math.PI / 2;
        g.position.set(0, y, z);
        return g;
    };

    // Magnifier lamp: stands at the back and lights whatever is under its head.
    const lampReach = narrow ? ([0.7, -4] as const) : ([5, -3.8] as const);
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
            home: narrow ? [0, 8.6, 0] : [-4.8, 5.3, 0],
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

        const display = readout(1.42, 0.8, '0.00V');
        display.face.position.set(0, 1.1, 0.72);
        body.add(display.face);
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
            home: narrow ? [-4.1, 0.1, 0.04] : [-10.9, -0.6, 0.08],
            inks: [main, dim, hot],
            play: (k, t) => {
                dial.rotation.z = -1.9 * k;
                const reading = k > 0.97 ? 5 + 0.01 * (Math.floor(t * 2.5) % 3) : 5 * k;
                display.show(`${reading.toFixed(2)}V`, k > 0.15);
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
            home: narrow ? [0.9, 4.4, -0.04] : [0.2, 1.2, -0.05],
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
            home: narrow ? [1.7, -0.3, 1.15] : [7.1, 1.3, 1],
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
            home: narrow ? [2.5, -4.7, 1.4] : [-3.2, -3.4, 1.32],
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
            home: narrow ? [2.9, -8, 0.6] : [4.2, -3.3, 0.75],
            inks: [main, dim, hot],
            play: (k, t) => {
                const open = 0.1 - 0.075 * k * (0.5 + 0.5 * Math.sin(t * 4));
                legs[0].rotation.z = -open;
                legs[1].rotation.z = open;
            },
        };
    })();

    // Bench power supply: volts and amps climb to what the board on test needs.
    const supply = ((): Model => {
        const { main, dim, hot } = tone();
        const volts = readout(1.45, 0.6, '00.0V'),
            amps = readout(1.45, 0.6, '0.00A');
        volts.face.position.set(-0.85, 0.42, 0.05);
        amps.face.position.set(0.85, 0.42, 0.05);
        const knobs = [-1.35, -0.6].map((x) => {
            const knob = part(wire(cylinder(0.24, 0.24, 20), main), wire(roundedBox(0.05, 0.2, 0.04, 0.02), dim, 0, 0.1, 0.14));
            knob.position.set(x, -0.42, 0.14);
            return knob;
        });
        return {
            hold: part(
                wire(roundedBox(3.9, 2.5, 2.2, 0.16), main, 0, 0, 1.14),
                front(
                    -1.26,
                    1.14,
                    wire(roundedBox(3.6, 1.9, 0.05, 0.1), dim),
                    volts.face,
                    amps.face,
                    ...knobs,
                    ...[hot, main, dim].map((mat, i) => wire(cylinder(0.13, 0.22, 16), mat, 0.35 + i * 0.5, -0.42, 0.13)),
                ),
            ),
            w: 3.9,
            h: 2.8,
            tall: 2.3,
            lift: 1.1,
            lean: 0,
            home: narrow ? [-4, 8.4, 0.06] : [-10.6, 5, 0.1],
            inks: [main, dim, hot],
            play: (k, t) => {
                volts.show(`${(12 * k).toFixed(1).padStart(4, '0')}V`, k > 0.15);
                amps.show(`${(k > 0.97 ? 0.84 + 0.01 * (Math.floor(t * 2) % 3) : 0.84 * k).toFixed(2)}A`, k > 0.15);
                knobs.forEach((knob, i) => (knob.rotation.z = (-2.2 + i) * k));
            },
        };
    })();

    // Hot air station: the gun rests on top, and air streams from its nozzle once picked up.
    const blower = ((): Model => {
        const { main, dim, hot } = tone();
        const heat = readout(1.3, 0.6, '000°C');
        heat.face.position.set(-0.75, 0.16, 0.05);
        const gun = part(
            wire(rod(0.27, 0.3, 1.9, 8), main, 0, -0.75, 0),
            wire(rod(0.34, 0.34, 0.16, 8), dim, 0, 0.26, 0),
            wire(rod(0.2, 0.24, 0.9, 8), main, 0, 0.78, 0),
            wire(rod(0.13, 0.13, 0.4, 8), hot, 0, 1.4, 0),
        );
        const air = part(
            ...[-1, 0, 1].map((side) => curve([[side * 0.08, 1.7, 0], [side * 0.2, 2, 0.06], [side * 0.26, 2.3, -0.06], [side * 0.42, 2.7, 0]], hot, 16)), // prettier-ignore
        );
        gun.add(air);
        // Lying across the top, nozzle to the left.
        gun.rotation.z = Math.PI / 2;
        gun.position.set(-0.1, 0.1, 2.02);
        return {
            hold: part(
                wire(roundedBox(3.2, 2.3, 1.5, 0.16), main, 0, 0, 0.8),
                front(
                    -1.16,
                    0.8,
                    wire(roundedBox(2.9, 1.2, 0.05, 0.1), dim),
                    heat.face,
                    wire(cylinder(0.3, 0.2, 24), main, 0.8, 0.05, 0.12),
                    wire(roundedBox(0.05, 0.26, 0.04, 0.02), hot, 0.8, 0.16, 0.24),
                ),
                bar([-0.7, 0.1, 1.55], [-0.7, 0.1, 1.78], 0.16, dim),
                bar([0.9, 0.1, 1.55], [0.9, 0.1, 1.74], 0.16, dim),
                gun,
                curve([[1.6, 0.1, 2.02], [2.1, 0.1, 1.95], [2.25, 0.3, 1.2], [2, 0.5, 0.6], [1.6, 0.5, 0.5]], dim), // prettier-ignore
            ),
            w: 3.8,
            h: 2.6,
            tall: 2.4,
            lift: 1.1,
            lean: 0,
            home: narrow ? [4, 8.4, -0.06] : [10.5, 5, -0.1],
            inks: [main, dim, hot],
            play: (k, t) => {
                heat.show(`${String(Math.round(350 * k)).padStart(3, '0')}°C`, k > 0.15);
                air.visible = k > 0.3;
                air.scale.y = 1 + 0.12 * Math.sin(t * 14);
            },
        };
    })();

    // Screw box: small parts sorted by compartment, hopping when it is picked up.
    const box = ((): Model => {
        const { main, dim, hot } = tone();
        const screw = cylinder(0.12, 0.1, 6),
            can = cylinder(0.13, 0.34, 10),
            chip = roundedBox(0.34, 0.24, 0.1, 0.03);
        const loose = (
            [
                [-1.5, 0.75, screw], [-1.1, 0.45, screw], [-1.45, 0.32, screw], [-1.05, 0.9, screw],
                [-0.3, 0.8, can], [0.2, 0.5, can], [-0.2, 0.4, can],
                [1.1, 0.8, chip], [1.5, 0.45, chip], [1, 0.4, chip],
                [-1.4, -0.45, chip], [-1.05, -0.85, chip],
                [-0.25, -0.4, screw], [0.25, -0.65, screw], [-0.2, -0.9, screw],
                [1.05, -0.5, can], [1.45, -0.8, can],
            ] as const
        ).map(([x, y, shape], i) => ({ g: wire(shape, i % 6 === 2 ? hot : i % 2 ? dim : main, x, y, 0.2), z: shape === can ? 0.28 : 0.17 })); // prettier-ignore
        return {
            hold: part(
                wire(roundedBox(3.9, 2.6, 0.1, 0.16), dim, 0, 0, 0.07),
                wire(roundedBox(3.9, 2.6, 0.5, 0.16, 0.1), main, 0, 0, 0.3),
                ...[-0.64, 0.64].map((x) => wire(roundedBox(0.06, 2.4, 0.42, 0.02), dim, x, 0, 0.3)),
                wire(roundedBox(3.7, 0.06, 0.42, 0.02), dim, 0, 0, 0.3),
                ...loose.map(({ g }) => g),
            ),
            w: 3.9,
            h: 2.6,
            tall: 0.6,
            lift: 1.8,
            home: narrow ? [-1.3, -3.9, 0] : [3.9, 5.1, -0.04],
            inks: [main, dim, hot],
            play: (k, t) => loose.forEach(({ g, z }, i) => (g.position.z = z + 0.22 * k * Math.abs(Math.sin(t * 5 + i * 1.7)))),
        };
    })();

    // Solder wire on its reel, which turns as the wire is drawn off.
    const reel = ((): Model => {
        const { main, dim, hot } = tone();
        const turns: number[] = [];
        for (let ring = 0; ring < 7; ring++)
            for (let i = 0; i < 40; i++)
                for (const a of [i, i + 1])
                    turns.push(0.75 * Math.cos((a / 40) * Math.PI * 2), 0.75 * Math.sin((a / 40) * Math.PI * 2), 0.22 + ring * 0.12);
        const spool = part(
            wire(cylinder(1, 0.12, 40), main, 0, 0, 0.08),
            wire(cylinder(0.73, 0.9, 40), dim, 0, 0, 0.58),
            strokes(turns, dim),
            wire(cylinder(1, 0.12, 40), main, 0, 0, 1.1),
            wire(cylinder(0.32, 0.16, 24), dim, 0, 0, 1.1),
            ...[0, 1, 2].map((i) => wire(cylinder(0.09, 0.14, 12), dim, 0.62 * Math.cos(i * 2.09), 0.62 * Math.sin(i * 2.09), 1.1)),
        );
        return {
            hold: part(spool, curve([[0.75, 0, 0.6], [1.05, -0.5, 0.45], [0.9, -1.1, 0.1], [0.3, -1.3, 0.05], [-0.3, -1.15, 0.05]], hot)), // prettier-ignore
            w: 2.2,
            h: 2.5,
            tall: 1.2,
            lift: 1.6,
            home: narrow ? [-4, 4.5, 0] : [-6.9, 2.6, 0],
            inks: [main, dim, hot],
            play: (k, t) => (spool.rotation.z = k * t * 1.4),
        };
    })();

    // Side cutters: the jaws snap.
    const cutters = ((): Model => {
        const { main, dim, hot } = tone();
        const half = (side: number) => {
            const flip = (points: [number, number][]) => points.map(([x, y]): [number, number] => [x * side, y]);
            // prettier-ignore
            const steel = plate(flip([[0, 1.05], [-0.34, 0.5], [-0.36, 0], [-0.12, -0.42], [0.14, -0.95], [0.5, -0.85], [0.36, -0.45], [0.2, -0.05], [0, 0.12]]), 0.16, main);
            // prettier-ignore
            const grip = plate(flip([[0.08, -0.85], [0.28, -1.6], [0.3, -2.75], [0.44, -2.88], [0.64, -2.75], [0.72, -1.6], [0.5, -0.75]]), 0.26, hot);
            grip.position.z = -0.05;
            const g = part(steel, grip);
            g.position.set(0, 0.9, 0.1 + (side > 0 ? 0.03 : 0));
            return g;
        };
        const halves = [half(1), half(-1)];
        return {
            hold: part(...halves, wire(cylinder(0.17, 0.3, 20), dim, 0, 0.85, 0.2)),
            w: 1.9,
            h: 4,
            tall: 0.5,
            lift: 1.8,
            home: narrow ? [-5, -5, 0.1] : [-7, -2.1, 0.1],
            inks: [main, dim, hot],
            play: (k, t) => {
                const open = 0.1 + k * 0.12 * Math.sin(t * 5);
                halves[0].rotation.z = open;
                halves[1].rotation.z = -open;
            },
        };
    })();

    // Refrigerant gauges, for air conditioners and fridges: low side and high side, each with its hose.
    const gauges = ((): Model => {
        const { main, dim, hot } = tone();
        const needles: Object3D[] = [];
        const dial = (x: number, mat: LineBasicMaterial) => {
            const ticks: number[] = [];
            for (let i = 0; i <= 10; i++) {
                const a = -0.7 + (i / 10) * (Math.PI + 1.4);
                const from = i % 5 ? 0.62 : 0.54;
                ticks.push(Math.cos(a) * from, Math.sin(a) * from, 0.41, Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.41);
            }
            const needle = part(strokes([0, 0, 0.44, 0.58, 0, 0.44, 0, 0, 0.44, -0.16, 0, 0.44], mat));
            needles.push(needle);
            const g = part(wire(cylinder(0.92, 0.36, 40), main, 0, 0, 0.2), wire(cylinder(0.8, 0.04, 40), dim, 0, 0, 0.39), strokes(ticks, dim), needle, wire(cylinder(0.07, 0.06, 12), mat, 0, 0, 0.44)); // prettier-ignore
            g.position.set(x, 0.95, 0);
            return g;
        };
        return {
            hold: part(
                dial(-0.98, main),
                dial(0.98, hot),
                wire(roundedBox(2.9, 0.5, 0.36, 0.08), main, 0, -0.3, 0.22),
                bar([-1.45, -0.3, 0.22], [-1.75, -0.3, 0.22], 0.2, dim),
                bar([1.45, -0.3, 0.22], [1.75, -0.3, 0.22], 0.2, hot),
                ...[-0.98, 0, 0.98].map((x) => wire(rod(0.1, 0.1, 0.3), dim, x, -0.68, 0.2)),
                curve([[-0.98, -0.8, 0.2], [-1.1, -1.4, 0.08], [-1.7, -1.7, 0.08], [-1.5, -2.1, 0.08], [-0.7, -2.05, 0.08]], main), // prettier-ignore
                curve([[0, -0.8, 0.2], [0.05, -1.3, 0.08], [-0.35, -1.65, 0.08], [0.1, -1.95, 0.08], [0.5, -1.75, 0.08]], dim), // prettier-ignore
                curve([[0.98, -0.8, 0.2], [1.1, -1.4, 0.08], [1.7, -1.6, 0.08], [1.6, -2.1, 0.08], [0.9, -2.1, 0.08]], hot), // prettier-ignore
            ),
            w: 3.8,
            h: 4.1,
            tall: 0.6,
            lift: 1.9,
            home: narrow ? [-1.2, -7.8, 0.03] : [11.2, -0.5, -0.06],
            inks: [main, dim, hot],
            play: (k, t) =>
                needles.forEach((needle, i) => (needle.rotation.z = Math.PI + 0.7 - k * (i ? 2.9 : 1.5) + k * 0.04 * Math.sin(t * 9 + i * 2))),
        };
    })();

    // Adjustable spanner: its lower jaw slides.
    const spanner = ((): Model => {
        const { main, dim, hot } = tone();
        // prettier-ignore
        const jaw = plate([[0.16, 1.17], [0.66, 1.17], [0.72, 1.65], [0.46, 2.05], [0.16, 2]], 0.2, main);
        const screw = wire(rod(0.13, 0.13, 0.34, 10), hot, 0.34, 0.92, 0.2);
        screw.rotation.z = Math.PI / 2;
        // prettier-ignore
        const body = plate([
            [-0.14, -2.3], [0.14, -2.3], [0.3, -2.1], [0.24, 0.5], [0.66, 0.8], [0.7, 1.15], [0, 1.15],
            [-0.14, 1.3], [-0.14, 2.1], [-0.44, 2.2], [-0.76, 1.7], [-0.7, 1], [-0.24, 0.5], [-0.3, -2.1],
        ], 0.24, main);
        return {
            hold: part(
                body,
                jaw,
                screw,
                wire(roundedBox(0.26, 1.9, 0.04, 0.12), dim, 0, -0.75, 0.25),
                wire(cylinder(0.11, 0.04, 16), dim, 0, -2.02, 0.25),
            ),
            w: 1.6,
            h: 4.7,
            tall: 0.5,
            lift: 1.8,
            home: narrow ? [5.3, -7.3, 0.03] : [8.9, -4.8, 1.45],
            inks: [main, dim, hot],
            play: (k, t) => {
                const slide = k * (0.5 + 0.5 * Math.sin(t * 2.2));
                jaw.position.x = 0.02 + slide * 0.24;
                screw.rotation.y = slide * 8;
            },
        };
    })();

    // Solder sucker: the plunger is pressed in and springs back.
    const sucker = ((): Model => {
        const { main, dim, hot } = tone();
        const plunger = part(wire(rod(0.08, 0.08, 1.1), dim, 0, -1.7, 0), wire(rod(0.2, 0.2, 0.24, 8), hot, 0, -2.3, 0));
        return {
            hold: part(
                ...[
                    wire(rod(0.27, 0.27, 2.3, 8), main, 0, -0.05, 0),
                    wire(rod(0.31, 0.31, 0.14, 8), dim, 0, 0.8, 0),
                    wire(rod(0.31, 0.31, 0.14, 8), dim, 0, -1.2, 0),
                    wire(rod(0.09, 0.26, 0.5, 8), main, 0, 1.35, 0),
                    wire(rod(0.05, 0.08, 0.6, 8), main, 0, 1.9, 0),
                    wire(roundedBox(0.16, 0.34, 0.12, 0.05), hot, 0, 0.3, 0.3),
                    plunger,
                ].map((g) => ((g.position.z += 0.32), g)),
            ),
            w: 0.9,
            h: 4.7,
            tall: 0.7,
            lift: 1.8,
            home: narrow ? [5.4, 3.4, -0.03] : [-10.1, -5.5, 1.5],
            inks: [main, dim, hot],
            play: (k, t) => (plunger.position.y = 0.75 * k * Math.max(0, Math.sin(t * 2.6))),
        };
    })();

    // Antistatic brush, sweeping.
    const brush = ((): Model => {
        const { main, dim, hot } = tone();
        const hairs: number[] = [];
        for (let row = 0; row < 2; row++)
            for (let i = 0; i < 13; i++) {
                const x = -0.36 + i * 0.06;
                hairs.push(x, 0.75, 0.1 + row * 0.1, x * 1.25, 1.55 + 0.06 * Math.sin(i * 2.1), 0.08 + row * 0.1);
            }
        const all = part(
            wire(roundedBox(0.46, 2, 0.2, 0.2), main, 0, -0.6, 0.15),
            wire(cylinder(0.08, 0.22, 12), dim, 0, -1.35, 0.15),
            wire(roundedBox(0.84, 0.42, 0.26, 0.04), hot, 0, 0.55, 0.16),
            strokes(hairs, main),
        );
        return {
            hold: all,
            w: 1,
            h: 3.3,
            tall: 0.4,
            lift: 1.8,
            home: narrow ? [5.3, -2, 0.05] : [0.7, -4.1, 1.42],
            inks: [main, dim, hot],
            play: (k, t) => (all.rotation.z = 0.22 * k * Math.sin(t * 3.4)),
        };
    })();

    return { lampReach, models: [lamp, meter, board, solder, drivers, tweezers, supply, blower, box, reel, sucker, cutters, brush, gauges, spanner] };
}
