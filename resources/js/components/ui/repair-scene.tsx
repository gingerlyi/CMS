import type { BufferGeometry, Material, Object3D } from 'three';
import { useEffect, useRef, type RefObject } from 'react';

export type RepairStage = 0 | 1 | 2;

type Props = {
    /** The tall element whose scroll drives the repair: 0 at its top, 1 once it has scrolled through. */
    track?: RefObject<HTMLElement | null>;
    /** Without a track: how far along the repair is, 0 to 1. Changes ease in. */
    progress?: number;
    logoUrl: string | null;
    brand: string;
    navy: string;
    onStage?: (stage: RepairStage) => void;
    /** Every frame while drawing: how far along the repair is on screen, 0 to 1. */
    onProgress?: (progress: number) => void;
    /** Leave room for words: the phone moves right on wide screens and up on narrow ones. */
    shift?: boolean;
    className?: string;
};

// Workbench light falling on the phone and a faint cutting-mat grid under it. Goes behind a RepairScene on navy.
export function BenchBackdrop({ light = 'bg-[radial-gradient(50%_55%_at_50%_75%,rgb(255_255_255/0.13),transparent_70%)]' }: { light?: string }) {
    return (
        <>
            <div aria-hidden className={`absolute inset-0 -z-10 ${light}`} />
            <div
                aria-hidden
                className="absolute inset-0 -z-10 [mask-image:radial-gradient(60%_60%_at_60%_55%,black,transparent)] bg-[linear-gradient(rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[size:44px_44px]"
            />
        </>
    );
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

// A phone in exploded view, built from simple shapes (no model file to download). Scrolling puts it back together,
// part by part, and the screen comes on with the shop's logo: the repair, told in one moving picture.
// three.js is loaded only when this mounts, so it stays out of the main bundle and off the server render.
export function RepairScene({ track, progress = 1, logoUrl, brand, navy, onStage, onProgress, shift = false, className = '' }: Props) {
    const host = useRef<HTMLDivElement>(null);
    // Kept current without rebuilding the scene when a parent passes a new function.
    const report = useRef(onProgress);
    useEffect(() => {
        report.current = onProgress;
    }, [onProgress]);
    // Read every frame, so a new value moves the phone without rebuilding the scene.
    const fixedGoal = useRef(progress);
    useEffect(() => {
        fixedGoal.current = progress;
    }, [progress]);

    useEffect(() => {
        let disposed = false;
        let cleanup = () => {};

        (async () => {
            const THREE = await import('three');
            const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
            const el = host.current;
            if (disposed || !el) return;

            const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
            renderer.outputColorSpace = THREE.SRGBColorSpace;
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.05;
            el.appendChild(renderer.domElement);
            renderer.domElement.style.display = 'block';

            const scene = new THREE.Scene();
            const pmrem = new THREE.PMREMGenerator(renderer);
            scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

            const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
            camera.position.set(0, 0, 15);

            const key = new THREE.DirectionalLight(0xffffff, 2.2);
            key.position.set(4, 6, 8);
            scene.add(key);
            const rim = new THREE.PointLight(new THREE.Color(brand), 60, 30);
            rim.position.set(-5, -2, 3);
            scene.add(rim);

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
            // `ring` cuts the middle out, leaving a frame that many millimetres wide.
            const roundedBox = (w: number, h: number, d: number, r: number, ring = 0) => {
                const s = outline(new THREE.Shape(), w, h, r);
                if (ring) s.holes.push(outline(new THREE.Path(), w - ring * 2, h - ring * 2, Math.max(0.05, r - ring)));
                const bevel = Math.min(0.04, d / 3);
                const g = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
                g.center();
                return keep(g);
            };
            const mat = (params: ConstructorParameters<typeof THREE.MeshPhysicalMaterial>[0]) => keep(new THREE.MeshPhysicalMaterial(params));

            const navyBody = mat({ color: navy, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15 });
            const steel = mat({ color: 0xc9ced6, metalness: 1, roughness: 0.28 });
            const darkGlass = mat({ color: 0x07090c, metalness: 0.2, roughness: 0.05, clearcoat: 1 });
            const chipMat = mat({ color: 0x15181d, metalness: 0.3, roughness: 0.45 });
            const gold = mat({ color: 0xd4ac55, metalness: 1, roughness: 0.3 });
            const boardMat = mat({ color: 0x173a35, metalness: 0.2, roughness: 0.55 });
            const batteryMat = mat({ color: 0x2a2f37, metalness: 0.35, roughness: 0.4 });
            const red = mat({ color: brand, metalness: 0.2, roughness: 0.35, emissive: new THREE.Color(brand), emissiveIntensity: 0.25 });

            // The screen's picture: dark until the repair is done, then the logo on navy.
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
                    ctx.drawImage(logo, (canvas.width - size) / 2, 410, size, size);
                }
                ctx.fillStyle = 'rgba(255,255,255,0.9)';
                ctx.font = '600 44px Saira, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('Normal kembali', canvas.width / 2, 860);
                ctx.fillStyle = 'rgba(255,255,255,0.4)';
                ctx.beginPath();
                ctx.roundRect(canvas.width / 2 - 70, 1110, 140, 10, 5);
                ctx.fill();
                screenTex.needsUpdate = true;
            };
            paintScreen();
            if (logoUrl) {
                const img = new Image();
                img.onload = () => !disposed && paintScreen(img);
                img.src = logoUrl;
            }
            const screenMat = keep(new THREE.MeshBasicMaterial({ map: screenTex, color: 0x000000, toneMapped: false }));

            const W = 3,
                H = 6.2,
                R = 0.45;
            const part = (...meshes: Object3D[]) => {
                const g = new THREE.Group();
                meshes.forEach((m) => g.add(m));
                return g;
            };
            const mesh = (geo: BufferGeometry, m: Material, x = 0, y = 0, z = 0) => {
                const o = new THREE.Mesh(geo, m);
                o.position.set(x, y, z);
                return o;
            };

            // Back cover with the camera bump.
            const lens = keep(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 32));
            const lenses = [-0.32, 0.32].map((y) => {
                const l = mesh(lens, darkGlass, -0.85, 2.35 + y, -0.14);
                l.rotation.x = Math.PI / 2;
                return l;
            });
            const back = part(
                mesh(roundedBox(W, H, 0.16, R), navyBody),
                mesh(roundedBox(0.95, 1.55, 0.1, 0.3), navyBody, -0.85, 2.35, -0.1),
                ...lenses,
            );

            // Battery with a red band.
            const battery = part(mesh(roundedBox(2.3, 3.1, 0.2, 0.16), batteryMat), mesh(roundedBox(2.3, 0.22, 0.21, 0.05), red, 0, 1.1, 0));

            // Logic board with chips and contacts.
            const board = part(mesh(roundedBox(2.6, 1.9, 0.06, 0.14), boardMat));
            [
                [-0.6, 0.25, 0.7, 0.7],
                [0.45, 0.35, 0.55, 0.45],
                [0.55, -0.4, 0.8, 0.35],
                [-0.55, -0.5, 0.5, 0.3],
            ].forEach(([x, y, w, h]) => board.add(mesh(roundedBox(w, h, 0.1, 0.04), chipMat, x, y, 0.07)));
            for (let i = 0; i < 6; i++) board.add(mesh(roundedBox(0.12, 0.12, 0.03, 0.02), gold, -1.05 + i * 0.42, -0.82, 0.05));

            // Middle frame and the glass with the screen behind it.
            const frame = part(mesh(roundedBox(W, H, 0.22, R, 0.14), steel));
            const glass = part(
                mesh(roundedBox(W - 0.04, H - 0.04, 0.08, R - 0.02), darkGlass),
                mesh(keep(new THREE.PlaneGeometry(W - 0.32, H - 0.34)), screenMat, 0, 0, 0.045),
            );

            // Four screws that fly into the frame's corners.
            const screwGeo = keep(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 16));
            const screws = [
                [-1.2, 2.75],
                [1.2, 2.75],
                [-1.2, -2.75],
                [1.2, -2.75],
            ].map(([x, y]) => {
                const s = mesh(screwGeo, steel);
                s.rotation.x = Math.PI / 2;
                return { obj: part(s), x, y };
            });

            const phone = new THREE.Group();
            scene.add(phone);
            type Pose = [number, number, number, number, number, number];
            // [x, y, z, rotX, rotY, rotZ] taken apart, then assembled; parts start moving one after another.
            const parts: { obj: Object3D; apart: Pose; together: Pose; delay: number }[] = [
                { obj: back, apart: [0, 0, -3.2, 0, 0.25, 0], together: [0, 0, -0.26, 0, 0, 0], delay: 0 },
                { obj: battery, apart: [-1.9, -1.3, -1.7, 0.2, -0.4, 0.15], together: [0, -0.9, -0.08, 0, 0, 0], delay: 0.08 },
                { obj: board, apart: [2.0, 1.9, -0.6, -0.3, 0.5, -0.2], together: [0, 1.75, -0.12, 0, 0, 0], delay: 0.16 },
                { obj: frame, apart: [0, 0, 1.3, 0, -0.15, 0], together: [0, 0, 0.06, 0, 0, 0], delay: 0.24 },
                { obj: glass, apart: [0, 0, 3.4, 0, -0.3, 0], together: [0, 0, 0.16, 0, 0, 0], delay: 0.34 },
                ...screws.map(({ obj, x, y }, i) => ({
                    obj,
                    apart: [x * 2.4, y * 1.35, 2.2 + i * 0.3, 0, 0, 0] as Pose,
                    together: [x, y, 0.1, 0, 0, 0] as Pose,
                    delay: 0.4 + i * 0.04,
                })),
            ];
            parts.forEach((p) => phone.add(p.obj));

            // Dashed guides from each part to its place, like an exploded drawing in a repair manual.
            const guidePos = new Float32Array(parts.length * 6);
            const guideGeo = keep(new THREE.BufferGeometry());
            guideGeo.setAttribute('position', new THREE.BufferAttribute(guidePos, 3));
            const guideMat = keep(new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.14, gapSize: 0.1, transparent: true, opacity: 0 }));
            const guides = new THREE.LineSegments(guideGeo, guideMat);
            phone.add(guides);

            // The check: a thin red slice that passes down through every part while it is apart.
            const sliceGeo = keep(new THREE.PlaneGeometry(7, 9));
            const sliceMat = keep(
                new THREE.MeshBasicMaterial({ color: brand, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
            );
            const sliceEdgeMat = keep(new THREE.LineBasicMaterial({ color: brand, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
            const slice = new THREE.Group();
            slice.add(new THREE.Mesh(sliceGeo, sliceMat));
            slice.add(new THREE.LineSegments(keep(new THREE.EdgesGeometry(sliceGeo)), sliceEdgeMat));
            slice.rotation.x = -Math.PI / 2;
            phone.add(slice);

            // Dust floating in the bench light.
            const dot = document.createElement('canvas');
            dot.width = dot.height = 32;
            const dctx = dot.getContext('2d')!;
            const dg = dctx.createRadialGradient(16, 16, 0, 16, 16, 16);
            dg.addColorStop(0, 'rgba(255,255,255,1)');
            dg.addColorStop(1, 'rgba(255,255,255,0)');
            dctx.fillStyle = dg;
            dctx.fillRect(0, 0, 32, 32);
            const dustCount = 220;
            const dustPos = new Float32Array(dustCount * 3);
            for (let i = 0; i < dustCount; i++) {
                dustPos[i * 3] = (Math.random() - 0.5) * 16;
                dustPos[i * 3 + 1] = (Math.random() - 0.5) * 11;
                dustPos[i * 3 + 2] = (Math.random() - 0.5) * 8;
            }
            const dustGeo = keep(new THREE.BufferGeometry());
            dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
            const dust = new THREE.Points(
                dustGeo,
                keep(
                    new THREE.PointsMaterial({
                        size: 0.07,
                        map: keep(new THREE.CanvasTexture(dot)),
                        transparent: true,
                        opacity: 0.45,
                        depthWrite: false,
                        blending: THREE.AdditiveBlending,
                    }),
                ),
            );
            scene.add(dust);

            // Scroll, pointer and the entrance, all eased towards their targets each frame.
            let goal = still ? 1 : 0;
            let shown = goal;
            let intro = still ? 1 : 0;
            const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
            let stage: RepairStage = still ? 2 : 0;
            onStage?.(stage);

            const readScroll = () => {
                if (still) return;
                const t = track?.current;
                if (!t) {
                    goal = fixedGoal.current;
                    return;
                }
                const r = t.getBoundingClientRect();
                goal = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
            };
            const onPointer = (e: PointerEvent) => {
                pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
                pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
            };

            const resize = () => {
                const { width, height } = el.getBoundingClientRect();
                renderer.setSize(width, height, false);
                renderer.domElement.style.width = `${width}px`;
                renderer.domElement.style.height = `${height}px`;
                camera.aspect = width / Math.max(1, height);
                // Pull back on narrow frames so the exploded parts still fit.
                baseZ = camera.aspect < 0.6 ? 25 : camera.aspect < 0.8 ? 20 : 15.5;
                offset.x = shift && width >= 1024 ? Math.min(4.4, camera.aspect * 2.2) : 0;
                offset.y = shift && width < 1024 ? (camera.aspect < 0.8 ? 4 : 2.2) : 0;
                camera.updateProjectionMatrix();
                if (!running) render(performance.now());
            };

            let baseZ = 15.5;
            const offset = { x: 0, y: 0 };
            const clock = { start: performance.now() };
            const render = (now: number) => {
                const time = (now - clock.start) / 1000;
                if (!still) {
                    intro = Math.min(1, intro + 0.012);
                    shown += (goal - shown) * 0.06;
                    pointer.x += (pointer.tx - pointer.x) * 0.05;
                    pointer.y += (pointer.ty - pointer.y) * 0.05;
                }
                const p = shown;
                const enter = smooth(intro);
                // The camera starts high and comes down to look the finished phone in the face.
                camera.position.set(0, offset.y * 0.35 + 2.2 * (1 - smooth(p)) + 0.3, baseZ + (1 - smooth(p)) * 5);
                camera.lookAt(0, offset.y * 0.35, 0);

                parts.forEach(({ obj, apart, together, delay }) => {
                    const k = smooth(clamp01((p - delay * 0.6) / 0.62));
                    // While arriving, the parts come from further out.
                    const spread = 1 + (1 - enter) * 1.6;
                    obj.position.set(
                        (apart[0] * spread) * (1 - k) + together[0] * k,
                        (apart[1] * spread) * (1 - k) + together[1] * k,
                        (apart[2] * spread) * (1 - k) + together[2] * k,
                    );
                    obj.rotation.set(apart[3] * (1 - k), apart[4] * (1 - k), apart[5] * (1 - k));
                });

                parts.forEach(({ obj, together }, i) => {
                    guidePos.set([together[0], together[1], together[2], obj.position.x, obj.position.y, obj.position.z], i * 6);
                });
                guideGeo.attributes.position.needsUpdate = true;
                guides.computeLineDistances();
                guideMat.opacity = 0.4 * (1 - smooth(clamp01(p / 0.7))) * enter;

                // The slice runs from top to bottom between taking apart and putting back.
                const scan = clamp01((p - 0.1) / 0.55);
                slice.position.y = 3.6 - scan * 7.2;
                const scanOn = still ? 0 : Math.sin(scan * Math.PI) * enter;
                sliceMat.opacity = 0.1 * scanOn;
                sliceEdgeMat.opacity = 0.9 * scanOn;

                if (!still) {
                    for (let i = 0; i < dustCount; i++) {
                        const y = dustPos[i * 3 + 1] + 0.004;
                        dustPos[i * 3 + 1] = y > 5.5 ? -5.5 : y;
                    }
                    dustGeo.attributes.position.needsUpdate = true;
                }
                dust.rotation.y = pointer.x * 0.08;

                const float = still ? 0 : Math.sin(time * 1.1) * 0.12;
                phone.position.set(offset.x, offset.y + float, 0);
                phone.rotation.x = 0.3 * (1 - p) + 0.06 - pointer.y * 0.18 + (still ? 0 : Math.sin(time * 0.7) * 0.03);
                phone.rotation.y = 0.45 * (1 - p) - 0.22 + pointer.x * 0.35 + (1 - enter) * -1.2;
                phone.rotation.z = 0.12 * (1 - p);
                phone.scale.setScalar(0.75 + enter * 0.25);

                // The screen comes on over the last stretch.
                const on = smooth(clamp01((p - 0.78) / 0.2));
                screenMat.color.setScalar(on);
                rim.intensity = 40 + on * 50;

                report.current?.(p);
                const next: RepairStage = p < 0.12 ? 0 : p < 0.9 ? 1 : 2;
                if (next !== stage) {
                    stage = next;
                    onStage?.(stage);
                }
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
                if (still || on === running) return;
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
            const ro = new ResizeObserver(resize);
            ro.observe(el);
            window.addEventListener('pointermove', onPointer, { passive: true });
            resize();
            setRunning(true);

            cleanup = () => {
                setRunning(false);
                cancelAnimationFrame(raf);
                io.disconnect();
                ro.disconnect();
                document.removeEventListener('visibilitychange', onVisibility);
                window.removeEventListener('pointermove', onPointer);
                trash.forEach((t) => t.dispose());
                scene.environment?.dispose();
                pmrem.dispose();
                renderer.dispose();
                renderer.domElement.remove();
            };
        })();

        return () => {
            disposed = true;
            cleanup();
        };
    }, [track, logoUrl, brand, navy, onStage, shift]);

    return <div ref={host} aria-hidden className={className} />;
}
