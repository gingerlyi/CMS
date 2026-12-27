import type { BufferGeometry, LineBasicMaterial, Object3D } from 'three';

type Three = typeof import('three');

// Shared by the 3D scenes: simple shapes drawn in lines, like a technical drawing. three.js is passed in because the
// scenes load it only once they mount.
export function lineDrawing(THREE: Three, ground: string) {
    // Everything created here is collected so it can be freed on unmount.
    const trash: { dispose: () => void }[] = [];
    const keep = <T extends { dispose: () => void }>(thing: T) => {
        trash.push(thing);
        return thing;
    };

    const outline = <T extends InstanceType<Three['Path']>>(s: T, w: number, h: number, r: number) => {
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
    const edges = new Map<BufferGeometry, BufferGeometry>();
    const wire = (geo: BufferGeometry, mat: LineBasicMaterial, x = 0, y = 0, z = 0) => {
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

    return { keep, roundedBox, cylinder, rod, strokes, curve, bar, ink, lineMats, wire, part, dispose: () => trash.forEach((t) => t.dispose()) };
}

// Runs `frame` on every animation frame, but only while the element is on screen and the tab is visible.
export function drawWhileVisible(el: Element, frame: (now: number) => void) {
    let running = false;
    let raf = 0;
    const loop = (now: number) => {
        frame(now);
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
    setRunning(true);

    return () => {
        setRunning(false);
        io.disconnect();
        document.removeEventListener('visibilitychange', onVisibility);
    };
}
