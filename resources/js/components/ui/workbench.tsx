import { useIsMobile } from '@/hooks/use-mobile';
import { benchTools, tools } from '@/lib/bench-tools';
import { drawWhileVisible, lineDrawing } from '@/lib/line-drawing';
import { scrollMotion } from '@/lib/utils';
import type { LineBasicMaterial } from 'three';
import { useCallback, useEffect, useRef, useState } from 'react';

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
    const names = useRef<HTMLUListElement>(null);
    const [active, setActive] = useState<number | null>(null);
    const [failed, setFailed] = useState(false);
    // A narrower, deeper table on phones, so the tools stay large enough to touch.
    const narrow = useIsMobile();
    // Read every frame, so picking a tool doesn't rebuild the scene.
    const held = useRef<number | null>(null);
    const choose = useCallback((i: number | null) => {
        held.current = i;
        setActive(i);
        // A tool picked up from the table brings its name into the row.
        const [row, name] = [names.current, i === null ? null : tags.current[i]];
        if (row && name) row.scrollTo({ left: name.offsetLeft - (row.clientWidth - name.offsetWidth) / 2, behavior: scrollMotion() });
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

            const drawing = lineDrawing(THREE, ground);
            const { keep, roundedBox, strokes, ink, wire, part, dispose } = drawing;
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);

            // On the bench x runs right, y runs away from the viewer and z points up.
            const bench = new THREE.Group();
            bench.rotation.x = -Math.PI / 2;
            const room = part(bench);
            scene.add(room);

            const red = new THREE.Color(brand).lerp(new THREE.Color('#ffffff'), 0.18).getHex();

            // The table: top, legs, and a mat ruled in squares.
            const [tableW, tableD] = narrow ? [12.6, 20.4] : [27, 13.6];
            const matSpot = narrow ? { x: 0.3, y: 0.6, w: 9, h: 11 } : { x: 0.3, y: -1, w: 11, h: 9 };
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

            const hitMat = keep(new THREE.MeshBasicMaterial());
            const guideInk = () => keep(new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.16, gapSize: 0.12, transparent: true, opacity: 0 }));
            const { lampReach, models } = benchTools(THREE, drawing, red, narrow);
            const lamp = models[0];
            const items = models.map((model) => {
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
            // The same tool at x, y, moved in from the edges of the table if need be.
            const onTable = (spot: Spot, x: number, y: number): Spot => {
                const c = Math.abs(Math.cos(spot.turn)),
                    s = Math.abs(Math.sin(spot.turn));
                const roomX = tableW / 2 - (c * spot.w + s * spot.h) / 2 - 0.15,
                    roomY = tableD / 2 - (s * spot.w + c * spot.h) / 2 - 0.15;
                return { ...spot, x: clamp(x, -roomX, roomX), y: clamp(y, -roomY, roomY) };
            };
            // The nearest free place to where a tool was let go, looked for in widening circles.
            const freeSpot = (i: number) => {
                const { spot } = items[i];
                for (let r = 0; r < 5; r += 0.25)
                    for (let a = 0; a < (r ? 24 : 1); a++) {
                        const angle = (a / 24) * Math.PI * 2;
                        const near = onTable(spot, spot.x + r * Math.cos(angle), spot.y + r * Math.sin(angle));
                        if (!items.some((other, j) => j !== i && overlaps(near, other.spot))) return near;
                    }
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
                Object.assign(spot, onTable(spot, x + grab.dx, y + grab.dy));
            };
            const onUp = () => {
                if (!grab) return;
                const { i, from, moved, wasHeld } = grab;
                grab = null;
                // Put down where it was let go or right beside it; back to where it came from if there is no room.
                if (moved) Object.assign(items[i].spot, freeSpot(i) ?? from);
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

                    const drop = smooth(clamp((entered - i * 0.08) / 0.7, 0, 1));
                    const raise = item.lift ? k * item.lift + item.hover * (1 - k) * 0.18 : 0;
                    lifted.position.z = raise + (1 - drop) * 3.5 + (item.lift && !still ? k * Math.sin(time * 1.6) * 0.06 : 0);
                    lifted.rotation.x = item.lift ? k * (item.lean ?? 0.42) : 0;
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
                    // The other names step back while a tool is in the hand, because it is held over them.
                    const quiet = held.current === null || held.current === i ? 1 : 0.35;
                    tag.style.opacity = (clamp((entered - 0.6 - i * 0.08) / 0.4, 0, 1) * quiet).toFixed(3);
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
                className="h-[132vw] max-h-[780px] [mask-image:linear-gradient(#000_82%,transparent)] md:h-[min(72svh,68vw)] md:max-h-[860px] md:min-h-[520px] lg:-mt-28 lg:h-[84svh]"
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
            {/* Two rows that scroll sideways on small screens; on large ones each name moves with its tool. */}
            <ul
                ref={names}
                className="mt-2 grid auto-cols-max grid-flow-col grid-rows-2 gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:px-8 lg:mt-0 lg:contents"
            >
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
