"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * The character, in three dimensions.
 *
 * Everything is built from primitives rather than loaded from a file: the head
 * is a dome with a tapered jaw, the visor is a recessed band with two lit pills
 * set flush into it, the bust is a lathed profile. That keeps the payload at a
 * few kilobytes of geometry, keeps the shape exactly the one the site already
 * uses, and leaves no model licence attached to the site.
 *
 * What makes it read as a real object is the light: a studio environment for
 * the reflections a dark shell needs, a warm key from the upper left, an amber
 * rim behind to separate it from the ground, and a cool fill so the shadow side
 * never goes to flat black.
 */

const SHELL = 0x272f39;
const AMBER = 0xe8a33d;

/* Densely sample [radius, height] control points into a lathe profile. */
function sampleProfile(controls: [number, number][], steps: number): THREE.Vector2[] {
	/* A spline, not a polyline: straight segments between control points leave
	   visible facets in the shading. */
	const curve = new THREE.SplineCurve(controls.map(([r, y]) => new THREE.Vector2(r, y)));
	return curve.getPoints(controls.length * steps);
}

export default function Robot3D({ className = "" }: { className?: string }) {
	const host = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		const el = host.current;
		if (!el) return;

		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
		camera.position.set(0, 0.22, 7.3);
		camera.lookAt(0, -0.25, 0);

		/* A machine without WebGL should cost the page nothing: no canvas, no
		   broken box, the copy sits on the ground colour and the rest works. */
		let renderer: THREE.WebGLRenderer;
		try {
			renderer = new THREE.WebGLRenderer({
				antialias: true,
				alpha: true,
				powerPreference: "high-performance",
			});
		} catch {
			return;
		}
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
		renderer.toneMapping = THREE.ACESFilmicToneMapping;
		renderer.toneMappingExposure = 1.0;
		renderer.shadowMap.enabled = true;
		renderer.shadowMap.type = THREE.PCFSoftShadowMap;
		el.appendChild(renderer.domElement);
		renderer.domElement.style.width = "100%";
		renderer.domElement.style.height = "100%";
		renderer.domElement.style.display = "block";

		/* A studio environment: dark metal with no reflections reads as a hole.
		   This is what gives the shell its highlights and its edges. */
		const pmrem = new THREE.PMREMGenerator(renderer);
		const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
		scene.environment = envRT.texture;
		scene.environmentIntensity = 0.85;

		/* --- lights --- */
		const key = new THREE.DirectionalLight(0xfff0d8, 2.6);
		key.position.set(-3.4, 4.2, 3.6);
		key.castShadow = true;
		key.shadow.mapSize.set(512, 512);
		key.shadow.bias = -0.0015;
		scene.add(key);

		const rim = new THREE.PointLight(AMBER, 26, 16, 2);
		rim.position.set(2.8, 1.2, -3.6);
		scene.add(rim);

		const fill = new THREE.PointLight(0x8fb6ff, 9, 16, 2);
		fill.position.set(3.6, -0.8, 2.8);
		scene.add(fill);

		const kick = new THREE.PointLight(0xffd9a0, 6, 12, 2);
		kick.position.set(-2.4, -1.6, 2.2);
		scene.add(kick);

		scene.add(new THREE.AmbientLight(0x39434f, 0.7));

		/* --- materials --- */
		const shellMaterial = new THREE.MeshPhysicalMaterial({
			color: SHELL,
			roughness: 0.42,
			metalness: 0.55,
			clearcoat: 0.3,
			clearcoatRoughness: 0.5,
			envMapIntensity: 0.95,
		});

		const trimMaterial = new THREE.MeshPhysicalMaterial({
			color: 0x1a212a,
			roughness: 0.46,
			metalness: 0.58,
			clearcoat: 0.2,
			clearcoatRoughness: 0.5,
			envMapIntensity: 0.8,
		});

		const visorGlass = new THREE.MeshPhysicalMaterial({
			color: 0x04060a,
			roughness: 0.09,
			metalness: 0.25,
			clearcoat: 1,
			clearcoatRoughness: 0.05,
			reflectivity: 1,
			envMapIntensity: 1.4,
		});

		/* --- the head: one lathed helmet, so there is no seam across the face --- */
		const headGroup = new THREE.Group();
		headGroup.position.set(0, 0.6, 0);
		scene.add(headGroup);

		const headProfile: [number, number][] = [
			[0.0, 1.06],
			[0.32, 0.99],
			[0.58, 0.86],
			[0.75, 0.7],
			[0.86, 0.48],
			[0.9, 0.2],
			[0.9, -0.06],
			[0.875, -0.3],
			[0.81, -0.5],
			[0.69, -0.68],
			[0.58, -0.82],
			[0.46, -0.92],
			[0.4, -1.0],
		];
		const head = new THREE.Mesh(
			new THREE.LatheGeometry(sampleProfile(headProfile, 8), 96),
			shellMaterial,
		);
		head.scale.set(1, 1, 0.9);
		head.castShadow = true;
		head.receiveShadow = true;
		headGroup.add(head);

		/* --- the visor --- */
		const band = new THREE.Mesh(new RoundedBoxGeometry(1.34, 0.4, 0.2, 8, 0.09), visorGlass);
		band.position.set(0, 0.12, 0.72);
		band.castShadow = true;
		headGroup.add(band);

		/* A bezel around the band so the glass reads as recessed, not stuck on. */
		const bezel = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.46, 0.16, 8, 0.07), trimMaterial);
		bezel.position.set(0, 0.12, 0.68);
		bezel.castShadow = true;
		bezel.receiveShadow = true;
		headGroup.add(bezel);

		/* The two pills, set flush into the glass: the only saturated colour. */
		const pillMaterial = new THREE.MeshBasicMaterial({ color: 0xffc76e, toneMapped: false });
		const pillGeometry = new THREE.CapsuleGeometry(0.078, 0.16, 8, 24);
		/* Kept so the eyes can blink: a pill is a capsule turned on its side, so
		   its local x is the screen-vertical axis, and squashing x closes it. */
		const eyes: THREE.Mesh[] = [];
		for (const x of [-0.25, 0.25]) {
			const pill = new THREE.Mesh(pillGeometry, pillMaterial);
			pill.rotation.z = Math.PI / 2;
			pill.position.set(x, 0, 0.1);
			band.add(pill);
			eyes.push(pill);
		}

		/* A soft additive halo behind each pill: bloom, without a post pass. */
		const glowTexture = (() => {
			const size = 128;
			const canvas = document.createElement("canvas");
			canvas.width = size;
			canvas.height = size;
			const ctx = canvas.getContext("2d");
			if (ctx) {
				const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
				gradient.addColorStop(0, "rgba(255,196,100,0.95)");
				gradient.addColorStop(0.35, "rgba(232,163,61,0.4)");
				gradient.addColorStop(1, "rgba(232,163,61,0)");
				ctx.fillStyle = gradient;
				ctx.fillRect(0, 0, size, size);
			}
			return new THREE.CanvasTexture(canvas);
		})();
		const halos: THREE.Sprite[] = [];
		for (const x of [-0.27, 0.27]) {
			const halo = new THREE.Sprite(
				new THREE.SpriteMaterial({
					map: glowTexture,
					blending: THREE.AdditiveBlending,
					depthWrite: false,
					transparent: true,
					opacity: 0.62,
					toneMapped: false,
				}),
			);
			halo.scale.set(0.46, 0.32, 1);
			halo.position.set(x, 0, 0.14);
			band.add(halo);
			halos.push(halo);
		}

		/* --- details that stop it reading as a snowman --- */

		/* side pods: the ears, with a thin amber ring */
		for (const side of [-1, 1]) {
			const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.1, 40), trimMaterial);
			pod.rotation.z = Math.PI / 2;
			pod.position.set(side * 0.885, 0.1, 0.0);
			pod.castShadow = true;
			headGroup.add(pod);

			const ring = new THREE.Mesh(
				new THREE.TorusGeometry(0.115, 0.009, 12, 48),
				new THREE.MeshBasicMaterial({ color: 0xe8a33d }),
			);
			ring.rotation.y = Math.PI / 2;
			ring.position.set(side * 0.935, 0.1, 0.0);
			headGroup.add(ring);
		}

		/* --- neck and shoulders --- */
		const torsoProfile: [number, number][] = [
			[0.3, -0.78],
			[0.37, -0.87],
			[0.6, -0.95],
			[0.92, -1.04],
			[1.15, -1.14],
			[1.3, -1.28],
			[1.38, -1.47],
			[1.41, -1.72],
			[1.42, -2.3],
		];
		const torso = new THREE.Mesh(
			new THREE.LatheGeometry(sampleProfile(torsoProfile, 8), 96),
			shellMaterial,
		);
		torso.scale.set(1, 1, 0.72);
		torso.receiveShadow = true;
		scene.add(torso);

		const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.56, 48), trimMaterial);
		neck.position.y = -0.56;
		neck.castShadow = true;
		scene.add(neck);

		const collar = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.03, 12, 64), trimMaterial);
		collar.rotation.x = Math.PI / 2;
		collar.position.y = -0.8;
		collar.castShadow = true;
		scene.add(collar);

		/* --- ground: a soft blob shadow, so it sits on something --- */
		const shadowTexture = (() => {
			const size = 256;
			const canvas = document.createElement("canvas");
			canvas.width = size;
			canvas.height = size;
			const ctx = canvas.getContext("2d");
			if (ctx) {
				const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
				gradient.addColorStop(0, "rgba(0,0,0,0.62)");
				gradient.addColorStop(0.45, "rgba(0,0,0,0.28)");
				gradient.addColorStop(1, "rgba(0,0,0,0)");
				ctx.fillStyle = gradient;
				ctx.fillRect(0, 0, size, size);
			}
			return new THREE.CanvasTexture(canvas);
		})();
		const floor = new THREE.Mesh(
			new THREE.PlaneGeometry(5.4, 5.4),
			new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }),
		);
		floor.rotation.x = -Math.PI / 2;
		floor.position.y = -2.3;
		scene.add(floor);

		/* --- pointer --- */
		const target = { x: 0, y: 0 };
		const current = { x: 0, y: 0 };
		const onMove = (event: PointerEvent) => {
			const box = el.getBoundingClientRect();
			target.x = Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1));
			target.y = Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height) * 2 - 1));
		};
		window.addEventListener("pointermove", onMove, { passive: true });

		/* --- resize --- */
		const resize = () => {
			const w = el.clientWidth || 1;
			const h = el.clientHeight || 1;
			renderer.setSize(w, h, false);
			camera.aspect = w / h;
			camera.updateProjectionMatrix();
		};
		resize();
		const observer = new ResizeObserver(resize);
		observer.observe(el);

		/* --- loop ---
		   The figure is one screen of a long page, so it must not draw while it
		   is off screen. A context that keeps being used after the element has
		   left the viewport is the first one the browser takes back, and a
		   canvas that lost its context is a white rectangle. So the loop runs
		   only while the figure is intersecting and the tab is visible, and a
		   lost context stops it and a restored one starts it again. */
		let raf = 0;
		let running = false;
		let onScreen = true;
		let tabVisible = !document.hidden;
		const clock = new THREE.Clock();

		/* --- the part that makes it a creature rather than a rig ---
		   Tracking alone reads as a mechanism: the head answers the pointer and
		   nothing else on the figure ever moves on its own. Three things fix
		   that, and all three are small. It blinks, on an uneven timer so the
		   rhythm never becomes a metronome. It breathes, in the shoulders as
		   well as the head. And the first time it comes on screen it wakes: the
		   eyes come up from dim, it nods once at whoever arrived, and then it
		   settles into following the pointer. */
		let nextBlink = 2.4;
		let blinkStarted = -1;
		let greeted = -1;
		let seen = false;

		const render = () => {
			raf = 0;
			if (!running) return;
			const t = clock.getElapsedTime();
			current.x += (target.x - current.x) * 0.06;
			current.y += (target.y - current.y) * 0.06;

			/* The greeting, once, the first time it is looked at: it starts turned
			   away as if it were busy, turns to whoever arrived in about half a
			   second while its eyes come up, and nods once before it settles into
			   following the pointer. Noticing someone reads as alive; a figure
			   that was already facing you and then waves reads as a widget. */
			if (!seen && onScreen) {
				seen = true;
				greeted = t;
			}
			const TURN_AWAY = 0.42;
			const g = greeted < 0 ? 0 : Math.min(1, (t - greeted) / 0.55);
			const ease = 1 - Math.pow(1 - g, 3);
			const away = greeted < 0 ? TURN_AWAY : TURN_AWAY * (1 - ease);
			/* 0.18 dim while it has not been seen, rising to full as it turns. */
			const awake = greeted < 0 ? 0.18 : 0.18 + 0.82 * ease;
			const nodP =
				greeted < 0 ? 0 : Math.max(0, Math.min(1, (t - greeted - 0.45) / 0.5));
			const nod = Math.sin(Math.PI * nodP) * 0.1;

			const breathe = reduced ? 0 : Math.sin(t * 0.9) * 0.012;
			headGroup.position.y = 0.6 + breathe;
			headGroup.rotation.y = 0.09 + current.x * 0.34 - away;
			headGroup.rotation.x = current.y * 0.16 + nod;
			headGroup.rotation.z = -current.x * 0.05;

			/* Shoulders take a share of the breath, so the whole bust moves and
			   not just the head sitting on a still body. */
			const chest = reduced ? 1 : 1 + Math.sin(t * 0.9 + 0.6) * 0.006;
			torso.scale.set(1, chest, 0.72);

			/* Blink: 160ms, closed and open, on a timer between 3.2 and 6s. */
			let blink = 1;
			if (!reduced) {
				if (blinkStarted < 0 && t >= nextBlink) {
					blinkStarted = t;
					nextBlink = t + 3.2 + Math.random() * 2.8;
				}
				if (blinkStarted >= 0) {
					const p = (t - blinkStarted) / 0.16;
					if (p >= 1) blinkStarted = -1;
					else blink = 1 - Math.sin(p * Math.PI) * 0.92;
				}
			}
			for (const eye of eyes) eye.scale.x = blink;

			const flicker = reduced ? 1 : 0.93 + Math.sin(t * 2.1) * 0.07;
			const lit = flicker * awake;
			pillMaterial.color.setRGB(lit, 0.74 * lit, 0.36 * lit);
			for (const halo of halos) {
				(halo.material as THREE.SpriteMaterial).opacity =
					0.62 * awake * (0.4 + 0.6 * blink);
			}

			renderer.render(scene, camera);
			raf = requestAnimationFrame(render);
		};

		const start = () => {
			if (running || !onScreen || !tabVisible) return;
			running = true;
			raf = requestAnimationFrame(render);
		};
		const stop = () => {
			running = false;
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
		};
		const sync = () => {
			if (onScreen && tabVisible) start();
			else stop();
		};

		const canvas = renderer.domElement;
		const onLost = (event: Event) => {
			event.preventDefault();
			stop();
		};
		const onRestored = () => {
			sync();
		};
		canvas.addEventListener("webglcontextlost", onLost, false);
		canvas.addEventListener("webglcontextrestored", onRestored, false);

		const io = new IntersectionObserver(
			(entries) => {
				onScreen = entries.some((entry) => entry.isIntersecting);
				sync();
			},
			{ rootMargin: "120px" },
		);
		io.observe(el);

		const onVisibility = () => {
			tabVisible = !document.hidden;
			sync();
		};
		document.addEventListener("visibilitychange", onVisibility);

		start();

		return () => {
			stop();
			io.disconnect();
			document.removeEventListener("visibilitychange", onVisibility);
			canvas.removeEventListener("webglcontextlost", onLost);
			canvas.removeEventListener("webglcontextrestored", onRestored);
			observer.disconnect();
			window.removeEventListener("pointermove", onMove);
			envRT.dispose();
			pmrem.dispose();
			/* dispose() frees three's objects; forceContextLoss() is what gives
			   the browser its context back, and a leaked context is what makes
			   the next mount draw nothing. */
			renderer.forceContextLoss();
			renderer.dispose();
			scene.traverse((object) => {
				if (object instanceof THREE.Mesh || object instanceof THREE.Sprite) {
					if (object instanceof THREE.Mesh) object.geometry.dispose();
					const material = object.material;
					if (Array.isArray(material)) material.forEach((m) => m.dispose());
					else material.dispose();
				}
			});
			el.removeChild(renderer.domElement);
		};
	}, []);

	return <div ref={host} className={className} />;
}
