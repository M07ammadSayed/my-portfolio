"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

/**
 * The character, in three dimensions.
 *
 * Everything is built from primitives rather than loaded from a file: the head
 * is a dome with a tapered jaw, the visor is a recessed band with two lit pills
 * set flush into it, the bust is a lathed profile. That keeps the payload at a
 * few kilobytes of geometry, keeps the shape exactly the one the site already
 * uses, and leaves no model licence attached to the site.
 *
 * What makes it read as a real object is the surface and the light: a studio
 * environment for the reflections a dark shell needs, a warm key from the
 * upper left, an amber rim behind to separate it from the ground, and a cool
 * fill so the shadow side never goes to flat black. The shell is satin - a
 * constant roughness under a clearcoat - rather than a texture, because a
 * generated micro-detail reads as dents at this size, not as machining.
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

/* A lathed cylinder whose two ends are chamfered: a real bevel, so the edge
   catches a highlight instead of ending in a facet. Built as a lathe rather
   than a cylinder plus a ring so there is no seam where the two meet. */
function beveledCylinder(
	rTop: number,
	rBot: number,
	height: number,
	chamfer: number,
	radial: number,
): THREE.LatheGeometry {
	const half = height / 2;
	const arc = 4;
	const points: THREE.Vector2[] = [new THREE.Vector2(0, half)];
	for (let i = 0; i <= arc; i += 1) {
		const a = (i / arc) * (Math.PI / 2);
		points.push(
			new THREE.Vector2(rTop - chamfer + Math.cos(a) * chamfer, half - chamfer + Math.sin(a) * chamfer),
		);
	}
	for (let i = 0; i <= arc; i += 1) {
		const a = (i / arc) * (Math.PI / 2);
		points.push(
			new THREE.Vector2(rBot - chamfer + Math.sin(a) * chamfer, -half + chamfer - Math.cos(a) * chamfer),
		);
	}
	points.push(new THREE.Vector2(0, -half));
	return new THREE.LatheGeometry(points, radial);
}

export default function Robot3D({ className = "" }: { className?: string }) {
	const host = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		const el = host.current;
		if (!el) return;

		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		const coarse = window.matchMedia("(pointer: coarse)").matches;
		/* Touch is a different instrument, not a smaller mouse: there is no
		   cursor to follow, so the figure gets its motion from the phone itself.
		   Width is included because a narrow window is the same composition as
		   the phone breakpoint, and the fade already keys off it. */
		const isTouch = coarse || window.matchMedia("(max-width: 640px)").matches;

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
		camera.position.set(0, 0.22, 7.3);
		camera.lookAt(0, -0.25, 0);

		/* A machine without WebGL should cost the page nothing: no canvas, no
		   broken box, the copy sits on the ground colour and the rest works. */
		let renderer: THREE.WebGLRenderer;
		try {
			renderer = new THREE.WebGLRenderer({
				antialias: false,
				alpha: true,
				powerPreference: "high-performance",
			});
		} catch {
			return;
		}
		/* The tone mapping happens in the last post pass, by hand, so the scene
		   renders linear into a float target and nothing is applied twice. */
		renderer.toneMapping = THREE.NoToneMapping;
		renderer.shadowMap.enabled = true;
		/* A soft shadow, not a hard-edged one: VSM blurs the map itself, so the
		   head's shadow on the shoulders has a real penumbra instead of a
		   stair-stepped edge. It costs a blur per shadow update, which is why the
		   update is throttled further down. */
		renderer.shadowMap.type = THREE.VSMShadowMap;
		el.appendChild(renderer.domElement);
		renderer.domElement.style.width = "100%";
		renderer.domElement.style.height = "100%";
		renderer.domElement.style.display = "block";

		/* A studio environment: dark metal with no reflections reads as a hole.
		   This is what gives the shell its highlights and its edges. */
		/* --- the room the shell reflects ---
		   The rig lights the figure, but a light rig is not a room: with only
		   the lights a curved metal surface reflects lamps and then nothing,
		   and nothing reads as matte. This is a small procedural room, one
		   gradient dome and five soft cards, prefiltered once into a PMREM at
		   load. Nothing is downloaded, and nothing runs per frame: the shell
		   samples one environment map, exactly as it did before. */
		const envScene = new THREE.Scene();
		{
			/* The dome. A lifted horizon between a dark ceiling and a darker
			   floor is the line that tells the eye the surface is curved. */
			const domeGeo = new THREE.SphereGeometry(30, 32, 24);
			const domePos = domeGeo.attributes.position as THREE.BufferAttribute;
			const domeCols = new Float32Array(domePos.count * 3);
			const cTop = new THREE.Color(0x7f8fa3);
			const cHor = new THREE.Color(0x7d90a8);
			const cBot = new THREE.Color(0x232c37);
			/* The room the polish needs. A gradient reflects as a gradient; a
			   room has a ceiling, a floor and a horizon, and the horizon is what
			   tells the eye the shell is curved. It sits below eye level on
			   purpose: at eye level it lands behind the visor and never shows. */
			const rTop = new THREE.Color(0x44526a);
			const rHor = new THREE.Color(0xd9e7f6);
			const rBot = new THREE.Color(0x0a0e14);
			const tmpCol = new THREE.Color();
			for (let i = 0; i < domePos.count; i += 1) {
				const y = domePos.getY(i) / 30;
				const band = Math.exp(-Math.pow((y + 0.26) / 0.11, 2));
				tmpCol.copy(y >= 0 ? rTop : rBot);
				tmpCol.lerp(rHor, band);
				domeCols[i * 3] = tmpCol.r;
				domeCols[i * 3 + 1] = tmpCol.g;
				domeCols[i * 3 + 2] = tmpCol.b;
			}
			domeGeo.setAttribute("color", new THREE.BufferAttribute(domeCols, 3));
			envScene.add(
				new THREE.Mesh(
					domeGeo,
					new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }),
				),
			);
			/* The cards are the shapes the shell actually shows: a wide warm
			   softbox upper left, a thin amber strip behind for the rim, a cool
			   card on the right, one small hot strip near the top for the
			   highlight that travels across the shell as the head turns, and a
			   dim floor bounce so the underside never reflects a void. */
			const card = (
				w: number,
				h: number,
				color: number,
				power: number,
				at: [number, number, number],
			) => {
				const mesh = new THREE.Mesh(
					new THREE.PlaneGeometry(w, h),
					new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }),
				);
				mesh.position.set(at[0], at[1], at[2]);
				mesh.lookAt(0, 0, 0);
				envScene.add(mesh);
			};
			card(7, 5, 0xfff0d6, 3.6, [-5.5, 6.5, 6.5]);
			card(1.4, 6, 0xffc07a, 3.2, [-4.5, 2.0, -8.0]);
			card(5, 4, 0x8fb6ff, 1.8, [7.5, 1.0, 5.0]);
			card(0.9, 3.4, 0xffffff, 6.4, [2.2, 8.0, 3.2]);
			/* The lifted variant: one broad, soft ceiling panel overhead. A
			   panel above the figure is what a real room has, and it puts a
			   highlight on the crown that falls away with the curve instead of
			   raising the whole shell evenly. */
			card(11, 11, 0xdfe8f2, 2.6, [0, 9.0, 1.2]);
			card(14, 14, 0x3c4a58, 1.6, [0, -5.0, 0]);
			/* and one broad bounce card in front of the figure, low, so the
			   shoulders have something to catch instead of reading as a mass */
			card(10, 3.4, 0xbfcad6, 0.9, [0, -1.6, 7.0]);
			/* Strip lights, not softboxes: a small bright card subtends a small
			   angle, so its reflection has an edge instead of a bloom. This is
			   what puts readable shapes on the dome. */
			card(4.6, 3.2, 0xe8f2ff, 4.2, [6.0, 3.6, 1.4]);
			card(1.1, 6.5, 0xffc98a, 3.4, [-5.6, 1.2, 2.0]);
			card(0.5, 4.6, 0xffffff, 9.0, [-1.8, 6.4, 2.2]);
			card(8, 4, 0x8ea6c4, 0.9, [0, -4.6, 3.0]);
			card(0.8, 5.2, 0xeaf4ff, 26.0, [5.2, 2.0, 0.6]);
			card(0.7, 4.2, 0xffc98a, 18.0, [-5.0, 2.2, 0.9]);
			card(1.3, 1.3, 0xffffff, 30.0, [0.9, 6.0, 1.6]);
			/* One narrow card low and to the left, close in: its reflection is
			   a defined streak down the dome's near shoulder instead of
			   another soft pool. The edge of a reflection is what reads as a
			   polished surface; brightness alone reads as haze. */
			card(0.26, 3.2, 0xffffff, 20.0, [-3.1, 1.6, 4.4]);
		}
		const pmrem = new THREE.PMREMGenerator(renderer);
		const envRT = pmrem.fromScene(envScene, 0.04);
		scene.environment = envRT.texture;
		/* Up with the coat: the room is what the sharper reflection shows. */
		scene.environmentIntensity = 0.6;

		RectAreaLightUniformsLib.init();

		/* --- lights ---
		   Three sources do the work: a warm key from the upper left that also
		   casts the shadow, an amber rim behind that separates the head from
		   the ground, and a cool fill so the right side never goes to black.
		   The key and the rim are area lights, because a panel's reflection
		   along a curve is the thing a point light cannot fake. */
		const key = new THREE.DirectionalLight(0xfff4e4, 1.4);
		key.position.set(-3.4, 4.2, 3.6);
		key.castShadow = true;
		key.shadow.mapSize.set(2048, 2048);
		key.shadow.camera.left = -2.4;
		key.shadow.camera.right = 2.4;
		key.shadow.camera.top = 2.9;
		key.shadow.camera.bottom = -2.9;
		key.shadow.camera.near = 0.5;
		key.shadow.camera.far = 16;
		key.shadow.bias = -0.0004;
		key.shadow.normalBias = 0.02;
		key.shadow.radius = 7;
		key.shadow.blurSamples = 8;
		/* The figure moves every frame now - it breathes - so the map cannot be
		   redrawn whenever the pose changes. It is redrawn a few times a second
		   at most, and only when the pose has moved far enough to see. The
		   shadow is soft, so one that is 150ms stale is invisible. */
		key.shadow.autoUpdate = false;
		key.shadow.needsUpdate = true;
		scene.add(key);

		const keyPanel = new THREE.RectAreaLight(0xfff0d6, 1.2, 3.8, 2.9);
		keyPanel.position.set(-3.1, 3.2, 3.4);
		keyPanel.lookAt(0, 0.5, 0);
		scene.add(keyPanel);

		const rimPanel = new THREE.RectAreaLight(0xffc07a, 1.2, 2.4, 1.9);
		rimPanel.position.set(-2.4, 1.0, -3.2);
		rimPanel.lookAt(0, 0.3, 0);
		scene.add(rimPanel);

		const rim = new THREE.PointLight(AMBER, 20, 18, 2);
		rim.position.set(2.8, 1.2, -3.6);
		scene.add(rim);

		const fill = new THREE.PointLight(0x8fb6ff, 6, 16, 2);
		fill.position.set(3.6, -0.8, 2.8);
		scene.add(fill);

		const kick = new THREE.PointLight(0xffd9a0, 2.5, 12, 2);
		kick.position.set(-2.4, -1.6, 2.2);
		scene.add(kick);

		/* One extra light, and no shadow: its job is the highlight. As the head
		   turns, this reflection travels across the shell, which is the thing
		   that sells the surface as a surface rather than a painted shape. */
		const spec = new THREE.PointLight(0xfff2dc, 6, 14, 2);
		spec.position.set(-1.3, 1.5, 3.4);
		spec.castShadow = false;
		scene.add(spec);

		/* --- the shoulders get their own light ---
		   Every light above is aimed at the head: the key is on the crown, the
		   rim is behind the visor, the kick is under the jaw. By the time any
		   of them reaches the deltoids the surface is nearly edge-on, so the
		   body went to black and the figure had no width. Two narrow rims sit
		   behind the figure at shoulder height, one each side, close enough
		   that the falloff ends at the outer edge of the arm: what they buy is
		   the crest along each shoulder, which is what tells the eye how wide
		   the figure is against a black background. They do not touch the
		   chest, so the dark the bust already had stays dark. */
		const shoulderRim = new THREE.PointLight(0xa8c2e6, 9, 9, 2);
		shoulderRim.position.set(2.35, 1.15, -1.35);
		scene.add(shoulderRim);
		const shoulderRimWarm = new THREE.PointLight(0xffb271, 6, 9, 2);
		shoulderRimWarm.position.set(-2.5, 0.95, -1.15);
		scene.add(shoulderRimWarm);

		/* The chest. Every panel above is a strip or a card aimed at the head,
		   and a plate cannot read without something to catch on its bevel: the
		   body was lit by whatever spilled off the face. This is a wide, short
		   strip high in front, so its reflection runs across the chest as a
		   band that travels with the figure. Where a bevel cuts that band, the
		   bevel is visible; where there is no bevel, there is nothing to see.
		   That is the test of whether the parts are real. */
		/* A strip behind the shoulders, high up: its reflection runs along the
		   top of each shoulder as one continuous crest, which is what gives the
		   bust its width against a black page. */
		const shoulderStrip = new THREE.RectAreaLight(0xcfe0ff, 2.2, 5.0, 0.5);
		shoulderStrip.position.set(0, 1.9, -2.4);
		shoulderStrip.lookAt(0, -1.1, 0);
		scene.add(shoulderStrip);

		const chestSpot = new THREE.SpotLight(0xffeedd, 85, 12, 0.5, 1.0, 2);
		chestSpot.position.set(-1.7, 1.0, 3.6);
		chestSpot.target.position.set(0.35, -1.8, 0.3);
		chestSpot.castShadow = false;
		scene.add(chestSpot);
		scene.add(chestSpot.target);

		scene.add(new THREE.AmbientLight(0x2f3844, 0.16));

		/* --- the eyes are a light source ---
		   The pills are emissive surfaces with a bloom pass on top, so nothing
		   in the scene ever received their light: they glowed in front of a
		   surface that did not know they were there, which is why they read as
		   applied. Two small lights would do it and would also add two more
		   per-fragment light loops to every physical material in the scene.
		   This does the same job in the shaders that need it - the shell, the
		   frame, and the dark recess behind the pills - as a distance falloff
		   from the two pill centres, which costs a handful of ALU per fragment
		   and no extra light loop. The falloff is 1/(1+d^2/d0^2): inverse
		   square near the emitter, flattening out so it reaches the shell
		   around the frame instead of dying inside the visor. */
		const spill = {
			a: { value: new THREE.Vector3(0, 0.12, 0.83) },
			b: { value: new THREE.Vector3(0, 0.12, 0.83) },
			k: { value: 0 },
		};
		const SPILL_GLSL = `
		uniform vec3 uSpillA;
		uniform vec3 uSpillB;
		uniform float uSpillK;
		/* One emitter's contribution: inverse-square-ish falloff, and shaped by
		   the angle between the surface and the line to the emitter. Without
		   the angle term a lit surface is flat, which is what made the first
		   attempt look like a gold-plated frame rather than a lit one. */
		float spillTerm( vec3 p, vec3 n, vec3 c, float d0, float k ) {
			vec3 v = c - p;
			float d2 = dot( v, v );
			float nl = max( dot( n, v * inversesqrt( max( d2, 1e-6 ) ) ), 0.0 );
			return k * nl / ( 1.0 + d2 / d0 );
		}`;
		/* Linear light from a 0xffc76e emitter. */
		const SPILL_WARM = "vec3( 1.0, 0.58, 0.16 )";
		const spillVertex = (shader: THREE.WebGLProgramParametersWithUniforms) => {
			shader.uniforms.uSpillA = spill.a;
			shader.uniforms.uSpillB = spill.b;
			shader.uniforms.uSpillK = spill.k;
			shader.vertexShader = shader.vertexShader
				.replace("#include <common>", "#include <common>\nvarying vec3 vSpillWorld;\nvarying vec3 vSpillN;")
				.replace(
					"#include <beginnormal_vertex>",
					"#include <beginnormal_vertex>\nvSpillN = normalize( mat3( modelMatrix ) * objectNormal );",
				)
				.replace(
					"#include <begin_vertex>",
					"#include <begin_vertex>\nvSpillWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;",
				);
			shader.fragmentShader = shader.fragmentShader.replace(
				"#include <common>",
				"#include <common>\nvarying vec3 vSpillWorld;\nvarying vec3 vSpillN;\n" + SPILL_GLSL,
			);
		};


		/* --- materials --- */
		/* Roughness variation, one smooth ramp: a polished crown running down to
		   a satin base, so the shell reads as machined in two passes rather than
		   painted in one. It is smooth on purpose - micro-detail at this size
		   read as dents, which is why the maps came out before. */
		const shellRoughness = (() => {
			const size = 256;
			const canvas = document.createElement("canvas");
			canvas.width = size;
			canvas.height = size;
			const ctx = canvas.getContext("2d");
			if (ctx) {
				const ramp = ctx.createLinearGradient(0, 0, 0, size);
				ramp.addColorStop(0, "#3a3a3a");
				ramp.addColorStop(0.35, "#585858");
				ramp.addColorStop(0.7, "#7d7d7d");
				ramp.addColorStop(1, "#8f8f8f");
				ctx.fillStyle = ramp;
				ctx.fillRect(0, 0, size, size);
				/* Micro-variation, at the threshold of seeing: a surface this
				   size in a real room is never one continuous polish. A few
				   thousand single-pixel deviations, lighter and darker, give
				   the clearcoat something to break up as the head turns. Done
				   here, once, into the map that already exists. */
				for (let i = 0; i < 2600; i += 1) {
					const v = Math.random();
					const a = 0.05 + Math.random() * 0.12;
					ctx.fillStyle =
						v > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
					ctx.fillRect(Math.random() * size, Math.random() * size, 1, 1);
				}
			}
			const texture = new THREE.CanvasTexture(canvas);
			texture.colorSpace = THREE.NoColorSpace;
			return texture;
		})();

		const shellMaterial = new THREE.MeshPhysicalMaterial({
			color: SHELL,
			roughness: 1,
			roughnessMap: shellRoughness,
			metalness: 0.5,
			/* The coat is a mirror, not a sheen. At 0.18 the clearcoat blurred
			   every reflection into one soft blob, which is what made the dome
			   read as a lit sphere rather than a finished surface: a softbox has
			   an edge, and the eye only believes the curve when it can follow
			   that edge around it. */
			clearcoat: 0.8,
			clearcoatRoughness: 0.07,
			envMapIntensity: 1.45,
			sheen: 0.3,
			sheenColor: new THREE.Color(0x9fb4cc),
			sheenRoughness: 0.6,
		});

		const trimMaterial = new THREE.MeshPhysicalMaterial({
			color: 0x161c24,
			roughness: 0.34,
			metalness: 0.8,
			clearcoat: 0.5,
			clearcoatRoughness: 0.12,
			envMapIntensity: 0.9,
		});
		/* The frame is the first thing the pills light: it is a dark metal lip
		   sitting a few centimetres from them. */
		trimMaterial.onBeforeCompile = (shader) => {
			spillVertex(shader);
			shader.fragmentShader = shader.fragmentShader.replace(
				"#include <emissivemap_fragment>",
				"#include <emissivemap_fragment>\n" +
					"float sp = uSpillK * ( spillTerm( vSpillWorld, vSpillN, uSpillA, 0.0081, 1.1 ) + spillTerm( vSpillWorld, vSpillN, uSpillB, 0.0081, 1.1 ) );\n" +
					"totalEmissiveRadiance += " + SPILL_WARM + " * sp;",
			);
		};

		const visorGlass = new THREE.MeshPhysicalMaterial({
			/* Real glass, not a tinted pane: light goes through the slab and
			   bends, and the thickness with the IOR is what puts a visible shift
			   on the pills sitting inside it. The colour stays near white so the
			   eyes keep their brightness; the tint comes from the attenuation
			   and from the dark cavity the slab covers. */
			color: 0xffffff,
			roughness: 0.02,
			metalness: 0,
			transmission: 1,
			thickness: 0.34,
			ior: 1.6,
			/* A cool absorption over a short distance: the middle of the slab is
			   nearly clear and the edges, where the light path through the glass
			   is longest, pick up a teal cast. That is how thick glass reads, and
			   it is what separates a real pane from a tinted surface. */
			attenuationColor: new THREE.Color(0x8ba0ac),
			attenuationDistance: 0.22,
			clearcoat: 1,
			clearcoatRoughness: 0.02,
			envMapIntensity: 1.6,
			specularIntensity: 1,
		});
		/* What a machine that cannot pay for a second scene render gets: the
		   same slab, dark and opaque. Same silhouette, no refraction. */
		const visorGlassCheap = new THREE.MeshPhysicalMaterial({
			color: 0x0a1016,
			roughness: 0.06,
			metalness: 0.2,
			clearcoat: 1,
			clearcoatRoughness: 0.02,
			envMapIntensity: 1.5,
			ior: 1.6,
		});

		/* --- the surface detail both panes share ---
		   Machined glass is never uniform: it carries fine polishing scratches
		   that only catch the light at a grazing angle, and faint handling marks
		   that soften the reflection without ever reading as dirt. Both are
		   procedural, both are confined to the visor's pixels, and neither adds
		   a draw call or a pass. */
		const glassSurface = (material: THREE.MeshPhysicalMaterial) => {
			material.onBeforeCompile = (shader) => {
				shader.fragmentShader = shader.fragmentShader
					.replace(
						"#include <common>",
						`#include <common>
						float gHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
						float gNoise( vec2 p ) {
							vec2 i = floor( p ); vec2 f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
							return mix( mix( gHash( i ), gHash( i + vec2( 1.0, 0.0 ) ), f.x ),
								mix( gHash( i + vec2( 0.0, 1.0 ) ), gHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
						}`,
					)
					.replace(
						"#include <lights_fragment_end>",
						`#include <lights_fragment_end>
						/* The edge of a pane is brighter than its face: the light path
						   through the slab is longest there and the internal reflection
						   comes back out. That is what reads as thickness. */
						vec3 gN = normalize( vNormal );
						float gRim = pow( 1.0 - abs( gN.z ), 3.4 );
						/* Brighter along the top edge and the leading side, which is
						   where a light rig above the figure puts the edge highlight. */
						float gTop = clamp( gN.y * 0.5 + 0.5, 0.0, 1.0 );
						float gSide = clamp( abs( gN.x ), 0.0, 1.0 );
						/* A specular line, not a glow: sharp at the edge, gone on the face,
						   and strongest where the top edge meets the leading corner. */
						float gEdge = gRim * ( 4.2 * gTop * gTop + 1.5 * gSide * gSide + 7.5 * gTop * gTop * gSide * gSide );
						totalEmissiveRadiance += vec3( 0.60, 0.68, 0.78 ) * gEdge;`,
					);
			};
			material.customProgramCacheKey = () => "visor-glass-surface";
			return material;
		};

		/* The phone's pane. Transmission renders the scene a second time - 20 extra
		   draw calls and about 1.8x the frame time, measured at 412 wide - and on a
		   phone-sized visor the bend it buys is a pixel or two. So the phone gets a
		   transparent pane instead: the pills sit inside the slab and the glow comes
		   through it, the tint is in the shader, and the edge is a fresnel rim. */
		const visorGlassPane = glassSurface(
			new THREE.MeshPhysicalMaterial({
				/* Near-black, not grey: the slab has to keep the darkness that
				   makes the pills read as lights. The sheen comes from the clearcoat
				   and the rim, never from lifting the base colour. */
				color: 0x0a1016,
				transparent: true,
				opacity: 0.22,
				roughness: 0.02,
				metalness: 0,
				clearcoat: 1,
				clearcoatRoughness: 0.02,
				envMapIntensity: 0.95,
				ior: 1.6,
				depthWrite: false,
			}),
		);
		glassSurface(visorGlass);
		glassSurface(visorGlassCheap);

		/* --- the head: one lathed helmet, so there is no seam across the face --- */
		const headGroup = new THREE.Group();
		headGroup.position.set(0, 0.6, 0);
		scene.add(headGroup);

		/* The profile closes to a point under the jaw instead of stopping at an
		   open rim. An open lathe leaves a hard lip where the shell ends and the
		   neck starts, and that lip reads as a dent in the silhouette. Closed,
		   the shell runs down into the neck and the junction disappears. */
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
			/* The jaw turns under here rather than easing into a point: the
			   controls bunch up so the surface has a real change of curvature
			   where the form breaks, which is what reads as a jaw and not as a
			   smooth egg. */
			[0.5, -0.9],
			[0.455, -0.945],
			[0.435, -0.985],
			[0.415, -1.015],
			[0.36, -1.045],
			[0.28, -1.062],
			[0.18, -1.075],
			[0.0, -1.085],
		];
		/* A slightly rounder crown. The top of the profile was a flat enough
		   cap that the surface turned tangent to the view across only a few
		   pixels, and the coat's Fresnel peak piled up there as a point. One
		   more control point above the shoulder makes the cap follow a
		   tighter arc, so the same reflection is spread over more of the
		   crown. The apex height is unchanged. */
		headProfile.splice(1, 0, [0.14, 1.048]);
		const headGeometry = new THREE.LatheGeometry(
			sampleProfile(headProfile, coarse ? 9 : 13),
			coarse ? 144 : 192,
		);
		/* Contact occlusion, baked into the shell rather than painted over it.
		   The visor is a box sitting on the face, so the shell around it is
		   screened from the room: this darkens every vertex by how close it is
		   to that box and by how far it faces away from the opening, and it does
		   the same under the jaw where the head meets the neck. It is a distance
		   bake, not a ray trace, and it costs nothing at runtime. */
		(() => {
			const pos = headGeometry.attributes.position as THREE.BufferAttribute;
			const nrm = headGeometry.attributes.normal as THREE.BufferAttribute;
			const colors = new Float32Array(pos.count);
			const halfW = 0.7;
			const halfH = 0.23;
			for (let i = 0; i < pos.count; i += 1) {
				const x = pos.getX(i);
				const y = pos.getY(i);
				const z = pos.getZ(i);
				/* distance to the visor box footprint in the face plane */
				const dx = Math.max(0, Math.abs(x) - halfW);
				const dy = Math.max(0, Math.abs(y - 0.12) - halfH);
				const dz = Math.max(0, 0.72 - z);
				const d = Math.hypot(dx, dy, dz);
				const facing = Math.max(0, 1 - Math.abs(nrm.getZ(i)) * 0.5);
				const visorShade = Math.exp(-d * d / 0.02) * facing * 1.0;
				/* under the jaw, where the head closes onto the neck */
				const jawShade = y < -0.78 ? Math.min(0.5, (-0.78 - y) * 1.5) : 0;
				const shade = Math.min(0.85, visorShade + jawShade);
				colors[i] = Math.min(1, Math.max(0, shade));
			}
			/* One float per vertex, named for what it is: the cavity term. It is
			   not a colour, and it never touches the diffuse term - that was
			   measured as invisible on this material. */
			headGeometry.setAttribute("aCavity", new THREE.BufferAttribute(colors, 1));
		})();
		/* Built from scratch with vertexColors in the constructor: a clone
		   inherits the compiled program of the material it came from, and the
		   colour attribute is then silently ignored. */
		const headMaterial = new THREE.MeshPhysicalMaterial({
			color: SHELL,
			roughness: 1,
			roughnessMap: shellRoughness,
			metalness: 0.55,
			clearcoat: 0.8,
			clearcoatRoughness: 0.07,
			envMapIntensity: 1.55,
			sheen: 0.3,
			sheenColor: new THREE.Color(0x9fb4cc),
			sheenRoughness: 0.6,
			/* Brushed along the lathe's circumference, the direction a turned
			   surface is actually finished in. */
			anisotropy: 0.55,
			anisotropyRotation: 0,
		});
		/* The crevice drives the reflection, not the base colour. On a dark
		   metal under a clearcoat the diffuse term is a sliver of the image, so
		   a vertex colour that only multiplies diffuse is invisible. Here the
		   same baked value pushes the roughness up where the shell is screened,
		   which kills the reflection in the crevice - and it does the same to
		   the clearcoat, because a matte base still catches a clearcoat
		   highlight if that layer keeps its own roughness. */
		headMaterial.onBeforeCompile = (shader) => {
			shader.uniforms.uSpillA = spill.a;
			shader.uniforms.uSpillB = spill.b;
			shader.uniforms.uSpillK = spill.k;
			shader.vertexShader = shader.vertexShader
				.replace(
					"#include <common>",
					"#include <common>\nattribute float aCavity;\nvarying float vCavity;\nvarying vec3 vSpillWorld;\nvarying vec3 vSpillN;\nvarying vec3 vSeamPos;",
				)
				.replace(
					"#include <beginnormal_vertex>",
					"#include <beginnormal_vertex>\nvSpillN = normalize( mat3( modelMatrix ) * objectNormal );",
				)
				.replace(
					"#include <begin_vertex>",
					"#include <begin_vertex>\nvCavity = aCavity;\nvSeamPos = position;\nvSpillWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;",
				);
			shader.fragmentShader = shader.fragmentShader
				.replace("#include <common>", "#include <common>\nvarying float vCavity;\nvarying vec3 vSpillWorld;\nvarying vec3 vSpillN;\nvarying vec3 vSeamPos;\n" + SPILL_GLSL);
			/* The crown seam. A painted line would read as a decal, so this is a
			   groove: the normal tilts into it from each side and the surface
			   inside it loses its polish, which is what a machined part line
			   does to a highlight. Object space, so it turns with the head. */
			shader.fragmentShader = shader.fragmentShader.replace(
				"#include <roughnessmap_fragment>",
				`#include <roughnessmap_fragment>
				float cavity = clamp( vCavity, 0.0, 1.0 );
				roughnessFactor = mix( roughnessFactor, 1.0, clamp( cavity * 1.6, 0.0, 1.0 ) );
				float seamY = vSeamPos.y - 0.62;
				float seam = exp( - ( seamY * seamY ) / 0.000045 );
				roughnessFactor = mix( roughnessFactor, 1.0, seam );
				diffuseColor.rgb *= 1.0 - 0.45 * seam;`,
			);
			shader.fragmentShader = shader.fragmentShader.replace(
				"#include <normal_fragment_begin>",
				`#include <normal_fragment_begin>
				normal = normalize( normal + ( viewMatrix * vec4( vec3( 0.0, sign( seamY ), 0.0 ) * seam * 1.4, 0.0 ) ).xyz );`,
			);
			/* The clearcoat has its own reflection layer, and a crevice that
			   only loses base roughness still keeps a polished highlight on
			   top of it. This drives the clearcoat roughness from the same
			   baked cavity, after three has set it up, which is where the
			   earlier attempt at this failed: it targeted a line that only
			   exists after the includes are expanded. */
			shader.fragmentShader = shader.fragmentShader.replace(
				"#include <lights_physical_fragment>",
				`#include <lights_physical_fragment>
				material.clearcoatRoughness = mix( material.clearcoatRoughness, 1.0, clamp( cavity * 1.6, 0.0, 1.0 ) );
				/* The crown's Fresnel peak. Where the shell turns tangent to
				   the view the coat's reflection piles into a point, so the
				   top of the head loses the polish it has everywhere else and
				   the peak spreads into the surface instead of sitting on it. */
				float crown = smoothstep( 0.84, 1.02, vSeamPos.y );
				material.clearcoatRoughness = mix( material.clearcoatRoughness, 0.6, crown );
				material.clearcoat = mix( material.clearcoat, 0.30, crown );`,
			);
			/* The shell takes the spill as light, after its own shading, so it
			   is shaped by the surface the same way a real light would be: the
			   falloff lands on the curve of the face and the crevice around the
			   frame stays dark because the frame is in the way. */
			shader.fragmentShader = shader.fragmentShader.replace(
				"#include <emissivemap_fragment>",
				"#include <emissivemap_fragment>\n" +
					"float sp = uSpillK * ( spillTerm( vSpillWorld, vSpillN, uSpillA, 0.02, 0.75 ) + spillTerm( vSpillWorld, vSpillN, uSpillB, 0.02, 0.75 ) );\n" +
					"totalEmissiveRadiance += " + SPILL_WARM + " * sp;",
			);
		};
		const head = new THREE.Mesh(headGeometry, headMaterial);
		head.scale.set(1, 1, 0.9);
		head.castShadow = true;
		head.receiveShadow = true;
		headGroup.add(head);

		/* --- the visor ---
		   The shell is a surface of revolution, and every piece of the visor
		   used to be a flat plate laid across it: the plate met the dome along
		   one line, its ends sank into the glass, and its straight top edge cut
		   the curve. Each piece is bent around the head's own axis before it is
		   added, so the assembly follows the surface it is set into - the way a
		   formed visor is made, not a flat one pressed on. */
		const VISOR_AXIS_Z = -0.14;
		const VISOR_RADIUS = 0.86;
		const bendPoint = (x: number, z: number): [number, number] => {
			const a = x / VISOR_RADIUS;
			const r = z - VISOR_AXIS_Z;
			return [Math.sin(a) * r, VISOR_AXIS_Z + Math.cos(a) * r];
		};
		/* Bake the mesh's own offset into its geometry, bend it, and leave the
		   mesh at the origin: every visor piece then lives in head space, which
		   is the only space the bend means anything in. */
		const bendGeometry = (geo: THREE.BufferGeometry, y: number, z: number) => {
			const pos = geo.attributes.position as THREE.BufferAttribute;
			for (let i = 0; i < pos.count; i += 1) {
				const [nx, nz] = bendPoint(pos.getX(i), pos.getZ(i) + z);
				pos.setX(i, nx);
				pos.setZ(i, nz);
				pos.setY(i, pos.getY(i) + y);
			}
			pos.needsUpdate = true;
			geo.computeVertexNormals();
			return geo;
		};
		const band = new THREE.Mesh(
			bendGeometry(new RoundedBoxGeometry(1.34, 0.4, 0.2, 2, 0.06), 0.12, 0.72),
			visorGlass,
		);
		band.castShadow = true;
		headGroup.add(band);

		/* --- the bevel highlight ---
		   The pane's top edge catches the key light as a continuous bright line that
		   peaks where the edge turns away at the leading corner and dies at both
		   ends, because the edge itself ends there. One geometry, one draw call:
		   a strip of additive quads sitting on the pane's front-face top edge, with
		   vertex colour carrying the falloff so the ends fade instead of stopping
		   in a hard rectangle. */
		{
			const EDGE_Y = 0.256;
			const EDGE_Z = 0.845;
			const X0 = -0.615;
			const X1 = 0.615;
			const A = 1.35;
			/* peak at the leading corner, falling along the length, zero at both ends */
			const profile = (u: number) => {
				const corner = 1 - Math.min(1, Math.abs(u + 0.82) / 0.30);
				const along = 1 - 0.62 * Math.max(0, u + 0.82) / 1.82;
				const ends = Math.min(1, Math.min(u + 1, 1 - u) / 0.09);
				return Math.max(0, (0.34 + 0.66 * corner) * along * Math.max(0, ends));
			};
			const verts: number[] = [];
			const cols: number[] = [];
			const idx: number[] = [];
			const steps = 24;
			const H = 0.007;
			for (let i = 0; i < steps; i += 1) {
				const u0 = -1 + (2 * i) / steps;
				const u1 = -1 + (2 * (i + 1)) / steps;
				const x0 = X0 + ((X1 - X0) * (u0 + 1)) / 2;
				const x1 = X0 + ((X1 - X0) * (u1 + 1)) / 2;
				const k0 = profile(u0) * A;
				const k1 = profile(u1) * A;
				const [bx0, bz0] = bendPoint(x0, EDGE_Z);
				const [bx1, bz1] = bendPoint(x1, EDGE_Z);
				verts.push(bx0, EDGE_Y + H, bz0, bx1, EDGE_Y + H, bz1, bx1, EDGE_Y - H, bz1, bx0, EDGE_Y - H, bz0);
				cols.push(
					k0, k0 * 0.99, k0 * 0.97, k1, k1 * 0.99, k1 * 0.97,
					k1, k1 * 0.99, k1 * 0.97, k0, k0 * 0.99, k0 * 0.97,
				);
				const vi = i * 4;
				idx.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
			}
			const geo = new THREE.BufferGeometry();
			geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
			geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
			geo.setIndex(idx);
			const mat = new THREE.MeshBasicMaterial({
				vertexColors: true,
				transparent: true,
				blending: THREE.AdditiveBlending,
				depthWrite: false,
				depthTest: false,
				side: THREE.DoubleSide,
				toneMapped: false,
			});
			const bevelLine = new THREE.Mesh(geo, mat);
			bevelLine.renderOrder = 5;
			headGroup.add(bevelLine);
		}

		/* A bezel around the band so the glass reads as recessed, not stuck on. */
		const bezel = new THREE.Mesh(
			bendGeometry(new RoundedBoxGeometry(1.4, 0.46, 0.16, 1, 0.016), 0.12, 0.68),
			trimMaterial,
		);
		bezel.castShadow = true;
		bezel.receiveShadow = true;
		headGroup.add(bezel);

		/* The two pills, set flush into the glass: the only saturated colour.
		   Held above white on purpose - the bloom pass picks up only what clears
		   its threshold, so the pills are the thing that glows. */
		const pillMaterial = new THREE.MeshBasicMaterial({ color: 0xffc76e, toneMapped: false });
		/* The pill is the emitter; this is the light in front of it. A capsule
		   on its own is one flat value with a hard edge - a painted oval. The
		   lens is a hot core falling to nothing, so the eye has depth at its
		   rim and a point that reads as the source. Canvas, not an asset. */
		const lensTexture = (() => {
			const size = 128;
			const canvas = document.createElement("canvas");
			canvas.width = size;
			canvas.height = size;
			const ctx = canvas.getContext("2d");
			if (ctx) {
				const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
				g.addColorStop(0, "rgba(255,252,240,0.95)");
				g.addColorStop(0.22, "rgba(255,226,168,0.72)");
				g.addColorStop(0.5, "rgba(255,199,110,0.34)");
				g.addColorStop(0.78, "rgba(217,143,44,0.1)");
				g.addColorStop(1, "rgba(217,143,44,0)");
				ctx.fillStyle = g;
				ctx.fillRect(0, 0, size, size);
			}
			return new THREE.CanvasTexture(canvas);
		})();
		const pillGeometry = new THREE.CapsuleGeometry(0.078, 0.16, 8, 24);
		/* Kept so the eyes can blink: a pill is a capsule turned on its side, so
		   its local x is the screen-vertical axis, and squashing x closes it. */
		const eyes: THREE.Mesh[] = [];
		for (const x of [-0.25, 0.25]) {
			const pill = new THREE.Mesh(pillGeometry, pillMaterial);
			/* Inside the slab, not on its face: with a transparent pane the glow
			   then reads through the glass instead of being painted over it. The
			   pill turns with the bend, so it faces out along the surface normal
			   instead of standing square to a plate that is no longer there. */
			const [px, pz] = bendPoint(x, 0.77);
			const lens = new THREE.Mesh(
				new THREE.PlaneGeometry(0.36, 0.21),
				new THREE.MeshBasicMaterial({
					map: lensTexture,
					transparent: true,
					blending: THREE.AdditiveBlending,
					depthWrite: false,
					toneMapped: false,
				}),
			);
			lens.position.set(px, 0.12, pz + 0.016);
			band.add(lens);
			/* The pill keeps facing forward while the frame around it curves.
			   Turning it with the surface made the two eyes project as
			   different shapes at the same distance, and a face whose eyes do
			   not match reads as a fault, not as perspective. */
			pill.rotation.set(0, 0, Math.PI / 2);
			pill.position.set(px, 0.12, pz);
			band.add(pill);
			eyes.push(pill);
		}

		/* The refraction pass renders the whole scene a second time, so a phone
		   never gets it - at 390px wide the bend is a pixel - and it is the
		   first thing the desktop gives up when it drops a quality step. The
		   pills stay on the face of the slab in both cases: an emissive seen
		   through transmission loses its edge at this size, and the glass is
		   here for the frame, the cavity and the reflection. */
		const setGlass = (expensive: boolean) => {
			band.material = expensive ? visorGlass : visorGlassPane;
		};
		setGlass(!coarse);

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
					opacity: 0.85,
					toneMapped: false,
				}),
			);
			halo.scale.set(0.46, 0.32, 1);
			const [hx, hz] = bendPoint(x, 0.86);
			halo.position.set(hx, 0.12, hz);
			band.add(halo);
			halos.push(halo);
		}

		/* --- details that stop it reading as a snowman --- */

		/* side pods: the ears, with a thin amber ring */
		/* The click reaction: one thin bar of light that crosses the visor and is
		   gone. It stays hidden, and costs nothing, until it is used. */
		const scanMaterial = new THREE.MeshBasicMaterial({
			color: 0xffd9a0,
			toneMapped: false,
			transparent: true,
			opacity: 0,
			depthWrite: false,
		});
		const scan = new THREE.Mesh(
			bendGeometry(new THREE.PlaneGeometry(1.26, 0.045), 0.12, 0.84),
			scanMaterial,
		);
		scan.visible = false;
		headGroup.add(scan);

		for (const side of [-1, 1]) {
			const pod = new THREE.Mesh(beveledCylinder(0.12, 0.14, 0.1, 0.018, 48), trimMaterial);
			pod.rotation.z = Math.PI / 2;
			pod.position.set(side * 0.885, 0.1, 0.0);
			pod.castShadow = true;
			headGroup.add(pod);

			const ring = new THREE.Mesh(
				new THREE.TorusGeometry(0.115, 0.009, 12, 48),
				new THREE.MeshBasicMaterial({ color: AMBER }),
			);
			ring.rotation.y = Math.PI / 2;
			ring.position.set(side * 0.935, 0.1, 0.0);
			headGroup.add(ring);
		}

		/* --- neck and shoulders --- */
		/* --- contact occlusion ---
		   The crevices go dark because there is something dark in them, not
		   because a gradient was painted on. Two pieces of geometry sit in the
		   two gaps: where the head rim meets the neck, and the shadow line
		   behind the visor frame. */
		const occlMaterial = new THREE.MeshBasicMaterial({ color: 0x04060a });
		/* The inside of the visor: the dark plane the pills sit in front of.
		   It is the surface that proves the pills are lighting the recess and
		   not just sitting on it, so it takes the strongest spill of the three.
		   Basic material, so the term is added to the outgoing colour. */
		occlMaterial.onBeforeCompile = (shader) => {
			spillVertex(shader);
			shader.fragmentShader = shader.fragmentShader.replace(
				"#include <opaque_fragment>",
				"float sp = uSpillK * ( spillTerm( vSpillWorld, vSpillN, uSpillA, 0.0036, 1.6 ) + spillTerm( vSpillWorld, vSpillN, uSpillB, 0.0036, 1.6 ) );\n" +
					"outgoingLight += " + SPILL_WARM + " * sp;\n" +
					"#include <opaque_fragment>",
			);
		};
		const neckOccl = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.3, 0.05, 48), occlMaterial);
		neckOccl.position.y = -0.51;
		scene.add(neckOccl);
		const visorOccl = new THREE.Mesh(
			bendGeometry(new THREE.PlaneGeometry(1.38, 0.44), 0.12, 0.665),
			occlMaterial,
		);
		headGroup.add(visorOccl);

		/* --- the mechanical pass: three details and no more ---
		   A manufactured object shows where its parts were put together. This
		   is a parting seam, a recessed opening in each side piece, and one
		   seam in the visor frame. Nothing across the shell, no bevels, no
		   surface noise. */
		const seamMaterial = new THREE.MeshBasicMaterial({ color: 0x0b0f14 });
		/* 1. the parting seam where the shell meets the neck collar */
		const neckSeam = new THREE.Mesh(new THREE.TorusGeometry(0.298, 0.0055, 6, 96), seamMaterial);
		neckSeam.rotation.x = Math.PI / 2;
		neckSeam.position.y = -1.05;
		headGroup.add(neckSeam);
		/* --- what the glass is wrapped around ---
		   A sealed dome over nothing reads as a bubble: through the lower half
		   of the shell you saw the collar, and past it the room, and the glow
		   off the visor spilled into open air. A head this size is mounted on
		   something, so there is now a spine in it - a turned post the dome
		   sits over, ringed where it is clamped. The glass then has a surface
		   behind it to refract, and the warm light lands inside the head
		   instead of on the background. */
		const spineMaterial = new THREE.MeshPhysicalMaterial({
			color: 0x12171d,
			roughness: 0.4,
			metalness: 0.92,
			clearcoat: 0.4,
			clearcoatRoughness: 0.18,
			envMapIntensity: 0.7,
		});
		/* The post ends behind the visor's dark backing plate, not in the open
		   glass: a turned part that stopped in mid-air would be the one thing
		   in here that is not a real object. */
		const spine = new THREE.Mesh(beveledCylinder(0.15, 0.185, 1.12, 0.022, 48), spineMaterial);
		spine.position.set(0, -0.5, -0.03);
		spine.castShadow = true;
		headGroup.add(spine);
		/* Two runs leave the spine and disappear into the housing under the
		   visor. Seen through the shell they are the thing that turns a post
		   into a machine: something is being carried up to the part that
		   needs it. */
		const cableMaterial = new THREE.MeshPhysicalMaterial({
			color: 0x0d1015,
			roughness: 0.82,
			metalness: 0.15,
			envMapIntensity: 0.5,
		});
		for (const side of [-1, 1]) {
			const run = new THREE.CatmullRomCurve3([
				new THREE.Vector3(side * 0.13, 0.0, -0.05),
				new THREE.Vector3(side * 0.22, -0.16, -0.14),
				new THREE.Vector3(side * 0.28, -0.38, -0.13),
				new THREE.Vector3(side * 0.24, -0.6, -0.07),
			]);
			const cable = new THREE.Mesh(new THREE.TubeGeometry(run, 32, 0.019, 8, false), cableMaterial);
			headGroup.add(cable);
		}

		for (const y of [-0.82, -0.5, -0.18]) {
			const rib = new THREE.Mesh(new THREE.TorusGeometry(0.163, 0.0085, 8, 56), spineMaterial);
			rib.rotation.x = Math.PI / 2;
			rib.position.set(0, y, -0.03);
			headGroup.add(rib);
		}

		/* 2. the side pieces become fasteners: a recessed opening with a lip */
		for (const side of [-1, 1]) {
			const recess = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.014, 28), seamMaterial);
			recess.rotation.z = Math.PI / 2;
			recess.position.set(side * 0.936, 0.1, 0);
			headGroup.add(recess);
			const lip = new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.004, 6, 44), trimMaterial);
			lip.rotation.y = Math.PI / 2;
			lip.position.set(side * 0.94, 0.1, 0);
			headGroup.add(lip);
		}
		/* 3. one fine seam in the visor frame */
		const visorSeam = new THREE.Mesh(
			bendGeometry(new THREE.BoxGeometry(1.31, 0.005, 0.005), 0.3, 0.795),
			seamMaterial,
		);
		headGroup.add(visorSeam);

		/* --- the body: the machining the head already had -------------------
		   Everything above the collar was a machined part; everything below it
		   was still a poured mass - a smooth lathe with no part line, no edge
		   and no break in its curvature. Four moves bring it into the same
		   language, and none of them is a groove: an earlier round measured
		   that at this size fine grooves read as a badly made part.

		   1. A yoke line where the shoulder section meets the chest plate,
		      cut as a real step in the profile, so the shoulder sits proud and
		      the chest starts under a chamfer. The step is the edge; the
		      shading below it is what the step casts.
		   2. A curvature break at the shoulder crest: four controls inside a
		      tenth of a unit, bunched the way the jaw's are, so the shoulder
		      turns hard instead of easing over like a casting.
		   3. A chest wall below the line that is nearly straight, so it reads
		      as a plate rather than a swell.
		   4. A fillet out of the neck that turns tightly at the top and dies
		      into the shoulder, with the crevice baked dark the way the
		      underside of the jaw is. */
		const YOKE = -1.3;
		const torsoProfile: [number, number][] = [
			[0.3, -0.78],
			[0.37, -0.87],
			[0.62, -0.945],
			[0.92, -1.035],
			[1.075, -1.088],
			[1.14, -1.128],
			[1.175, -1.163],
			[1.2, -1.225],
			[1.225, -1.27],
			[1.245, -1.31],
			[1.28, -1.37],
			[1.34, -1.52],
			[1.39, -1.7],
			[1.41, -1.9],
			[1.42, -2.3],
			/* The chest keeps going below anything the camera can see. On a
			   narrow canvas the figure sits a little smaller in frame, and the
			   old end at -2.3 came inside the bottom edge there: the body
			   stopped and the frame went to floor shadow under it, which reads
			   as a gap under the chest. */
			[1.43, -2.75],
			[1.45, -3.6],
		];
		/* The same cavity bake the head uses, for the same reason: the crevice
		   has to drive the reflection, not the base colour, because on a dark
		   metal under a clearcoat the diffuse term is a sliver of the image. */
		const bakeCavity = (geometry: THREE.BufferGeometry, fn: (y: number, r: number) => number) => {
			const pos = geometry.attributes.position as THREE.BufferAttribute;
			const values = new Float32Array(pos.count);
			for (let i = 0; i < pos.count; i += 1) {
				const x = pos.getX(i);
				const z = pos.getZ(i);
				values[i] = Math.max(0, Math.min(1, fn(pos.getY(i), Math.hypot(x, z))));
			}
			geometry.setAttribute("aCavity", new THREE.BufferAttribute(values, 1));
		};
		/* 288 segments around, not 176: the ledge is a near-grazing highlight
		   on a narrow ring, and with coarse facets each one catches the light
		   slightly differently, which reads as a dashed line rather than a
		   machined edge. The mesh is static, so the extra vertices cost one
		   upload and nothing per frame. */
		const torsoGeometry = new THREE.LatheGeometry(
			sampleProfile(torsoProfile, coarse ? 8 : 10),
			coarse ? 160 : 288,
		);
		/* --- the chest plates ---
		   A lathe is a surface of revolution, so the body had no parts on it at
		   all: a single swept skin from the collar to the bottom of the frame.
		   That is the last thing on the figure that still reads as poured.

		   The plates are cut into the surface the chest already has, displaced
		   outward along the radius and beveled back down to it. Cut, not added:
		   the geometry is the body, so a plate cannot float off it, cannot
		   intersect it, and cannot slide when the figure moves. What makes them
		   read is the bevel, not the height - a facet about a tenth of a unit
		   wide catches the key as a line, and the crease where the facet meets
		   the flat of the plate is the edge a machined part would have. Two
		   plates, not one: the gap between them is a sternum channel, which is
		   what turns a chest into a left and a right. */
		/* The band that is actually in frame. The bust runs from the collar at
		   -0.8 to well below the bottom edge, and the chest proper starts under
		   the yoke at -1.3, which on a phone is already under the caption. So
		   the plates go on the shoulder section above the yoke - the one part
		   of the body the frame shows lit and unoccluded - and the yoke step
		   becomes their lower seam. */
		const PLATE = {
			y0: -1.265,
			y1: -0.865,
			t0: 0.13,
			t1: 0.82,
			lift: 0.24,
			chamfer: 0.07,
			channel: 0.024,
			channelWidth: 0.1,
		};
		/* Signed radial offset in geometry units, in theta (0 at the front) and
		   height. Zero outside the plates, so the surface stays continuous. */
		const chestOffset = (theta: number, y: number, r: number) => {
			const a = Math.abs(theta);
			if (a > Math.PI / 2) return 0;
			const acrossIn = (a - PLATE.t0) * r;
			const acrossOut = (PLATE.t1 - a) * r;
			const down = y - PLATE.y0;
			const up = PLATE.y1 - y;
			const edge = Math.min(acrossIn, acrossOut, down, up);
			let offset = edge > 0 ? PLATE.lift * Math.min(1, edge / PLATE.chamfer) : 0;
			/* The channel: shallow enough to be a line rather than a gap, and
			   closed at both ends so it does not run out of the plate. */
			const band = Math.min(1, Math.max(0, down / 0.1)) * Math.min(1, Math.max(0, up / 0.1));
			offset -= PLATE.channel * Math.exp(-Math.pow(a / PLATE.channelWidth, 2)) * band;
			return offset;
		};
		{
			const pos = torsoGeometry.attributes.position as THREE.BufferAttribute;
			const plateAttr = new Float32Array(pos.count);
			const cavityAttr = new Float32Array(pos.count);
			for (let i = 0; i < pos.count; i += 1) {
				const x = pos.getX(i);
				const y = pos.getY(i);
				const z = pos.getZ(i);
				const r = Math.hypot(x, z);
				if (r < 1e-5) continue;
				const theta = Math.atan2(x, z);
				const a = Math.abs(theta);
				const edge = Math.min((a - PLATE.t0) * r, (PLATE.t1 - a) * r, y - PLATE.y0, PLATE.y1 - y);
				const offset = chestOffset(theta, y, r);
				if (offset !== 0) {
					const k = (r + offset) / r;
					pos.setX(i, x * k);
					pos.setZ(i, z * k);
				}
				/* aPlate: one on the flat of a plate, zero on the body. A plate
				   is a machined part fitted to a cast shell, so it is finished
				   differently, and on a dark metal that difference is what makes
				   the panel read at all: a bevel alone moves the normal into a
				   different part of a nearly black room, which is no change.
				   A polished flat against a satin body is. */
				plateAttr[i] = edge > 0 ? Math.min(1, edge / PLATE.chamfer) : 0;
				/* The crease where the bevel meets the flat, and the channel
				   between the plates: the two places a machined part is dark.
				   Occlusion is what draws the line at the size this is seen,
				   more than the bevel is. */
				const crease = edge > 0 ? 0.55 * Math.exp(-Math.pow((edge - PLATE.chamfer) / 0.03, 2)) : 0;
				const channelDark = 0.5 * Math.exp(-Math.pow(a / (PLATE.channelWidth * 1.5), 2));
				cavityAttr[i] = Math.max(crease, channelDark);
			}
			pos.needsUpdate = true;
			/* The lathe ships with its own normals, which are now wrong by the
			   slope of every bevel. Recomputed once, on a mesh that never moves
			   relative to itself. */
			torsoGeometry.computeVertexNormals();
			torsoGeometry.setAttribute("aPlate", new THREE.BufferAttribute(plateAttr, 1));
			/* The cavity the body already had - the shade under the yoke step and
			   the crevice where the neck fillet turns into the shoulder - folded
			   into the same attribute as the plate borders. */
			for (let i = 0; i < pos.count; i += 1) {
				const y = pos.getY(i);
				const r = Math.hypot(pos.getX(i), pos.getZ(i));
				const underStep = Math.exp(-Math.pow((y - (YOKE - 0.05)) / 0.042, 2)) * 0.34;
				const crevice = Math.max(0, Math.min(0.55, (y + 1.0) * 1.5)) * (r < 0.62 ? 1 : 0);
				cavityAttr[i] = Math.min(0.85, Math.max(cavityAttr[i], underStep + crevice));
			}
			torsoGeometry.setAttribute("aCavity", new THREE.BufferAttribute(cavityAttr, 1));
		}
		const torsoMaterial = new THREE.MeshPhysicalMaterial({
			color: SHELL,
			roughness: 1,
			roughnessMap: shellRoughness,
			metalness: 0.55,
			clearcoat: 0.62,
			clearcoatRoughness: 0.18,
			envMapIntensity: 0.85,
			sheen: 0.3,
			sheenColor: new THREE.Color(0x9fb4cc),
			sheenRoughness: 0.6,
			anisotropy: 0,
			anisotropyRotation: 0,
		});
		torsoMaterial.onBeforeCompile = (shader) => {
			shader.vertexShader = shader.vertexShader
				.replace(
					"#include <common>",
					"#include <common>\nattribute float aCavity;\nattribute float aPlate;\nvarying float vCavity;\nvarying float vPlate;\nvarying vec3 vSeamPos;",
				)
				.replace(
					"#include <begin_vertex>",
					"#include <begin_vertex>\nvCavity = aCavity;\nvPlate = aPlate;\nvSeamPos = position;",
				);
			shader.fragmentShader = shader.fragmentShader
				.replace("#include <common>", "#include <common>\nvarying float vCavity;\nvarying float vPlate;\nvarying vec3 vSeamPos;")
				.replace(
					"#include <roughnessmap_fragment>",
					`#include <roughnessmap_fragment>
					float cavity = clamp( vCavity, 0.0, 1.0 );
					roughnessFactor = mix( roughnessFactor, 1.0, clamp( cavity * 1.6, 0.0, 1.0 ) );
					/* the yoke line: a groove with the normal tilted into it from
					   each side, so the highlight breaks across it the way a real
					   part line does */
					float seamY = vSeamPos.y - ( ${YOKE.toFixed(4)} );
					float seam = exp( - ( seamY * seamY ) / 0.00012 );
					roughnessFactor = mix( roughnessFactor, 1.0, seam );
					diffuseColor.rgb *= 1.0 - 0.46 * seam;
					/* the chest plates are finished, the shell is cast */
					float plate = clamp( vPlate, 0.0, 1.0 );
					roughnessFactor = mix( roughnessFactor, roughnessFactor * 0.4, plate );
					/* a different alloy, and a finished one: the plate is a
					   little lighter than the cast shell it sits on */
					diffuseColor.rgb *= 1.0 + 0.45 * plate;`,
				)
				.replace(
					"#include <normal_fragment_begin>",
					`#include <normal_fragment_begin>
					normal = normalize( normal + ( viewMatrix * vec4( vec3( 0.0, sign( seamY ), 0.0 ) * seam * 1.15, 0.0 ) ).xyz );`,
				)
				.replace(
					"#include <lights_physical_fragment>",
					`#include <lights_physical_fragment>
					material.clearcoatRoughness = mix( material.clearcoatRoughness, 1.0, clamp( cavity * 1.6, 0.0, 1.0 ) );
					material.clearcoat = mix( material.clearcoat, 1.0, plate );
					material.clearcoatRoughness = mix( material.clearcoatRoughness, 0.05, plate );`,
				);
		};
		const torso = new THREE.Mesh(torsoGeometry, torsoMaterial);
		torso.scale.set(1, 1, 0.72);
		torso.receiveShadow = true;
		/* It receives the head's shadow, and it does not cast: the only thing
		   under it is its own shoulder, and the shadow map leaked a scatter of
		   bright specks along the new yoke ledge where that surface turns away.
		   The step's own shade is baked into the cavity term, which is exact
		   and costs nothing per frame. */
		torso.castShadow = false;

		/* The bust tips back about the base of the neck. The camera sits above
		   the chest, so its front was read almost edge-on, and the same surface
		   turned a few degrees toward the eye is what makes it legible. A
		   translation cannot do that: what is visible is set by the angle, not
		   by the framing. The pivot is held in place so the collar, the neck
		   and the head do not move at all. */
		const BUST_TILT = -0.16;
		const BUST_PIVOT = -0.95;
		torso.rotation.x = BUST_TILT;
		torso.position.set(
			0,
			BUST_PIVOT * (1 - Math.cos(BUST_TILT)),
			-BUST_PIVOT * Math.sin(BUST_TILT),
		);
		scene.add(torso);

		/* The neck does not butt into the chest: a fillet turns out of it and
		   dies into the shoulder. The controls bunch at the top so the surface
		   changes curvature where it leaves the neck, the way the jaw does,
		   rather than easing out of it over half the shoulder. */
		const filletGeometry = new THREE.LatheGeometry(
			sampleProfile(
				[
					[0.315, -0.83],
					[0.318, -0.85],
					[0.332, -0.866],
					[0.38, -0.882],
					[0.47, -0.905],
					[0.56, -0.935],
					[0.65, -0.965],
					[0.70, -0.985],
				],
				coarse ? 8 : 11,
			),
			coarse ? 96 : 128,
		);
		bakeCavity(filletGeometry, (y, r) => {
			/* the crevice is at the top, where the fillet turns out of the neck */
			const crevice = Math.max(0, Math.min(0.5, (y + 0.92) * 6));
			return crevice * (r < 0.6 ? 1 : 0.4);
		});
		const shoulderFillet = new THREE.Mesh(filletGeometry, torsoMaterial);
		/* The same squash the bust gets. Without it the fillet is a circle
		   while the chest is an ellipse, so it pushes out through the chest at
		   the front and back and leaves a hard intersection there. */
		shoulderFillet.scale.set(1, 1, 0.72);
		shoulderFillet.castShadow = true;
		shoulderFillet.receiveShadow = true;
		scene.add(shoulderFillet);

		/* The neck: a plain taper with the collar ring at its base. Chamfered
		   collars were tried and cut - at the size this is seen they read as
		   stacked rings and a dark gap, not as machining. */
		const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.56, 48), trimMaterial);
		neck.position.y = -0.56;
		neck.castShadow = true;
		scene.add(neck);

		/* The collar is a turned part, and at this size a turned part reads as
		   its edges and not its marks: a flat band with a chamfer top and
		   bottom gives four crisp lines where a rounded torus gave one soft
		   lip. Tested against fine concentric grooves first; they either
		   vanished or read as a ripple, so they were cut. */
		/* The collar keeps the mass it had: the same outer diameter, the same
		   height, and a rounded outer face like the ring it replaces, because
		   a broad curve is what gives it a highlight you can see from across
		   the room. What is cut into it is a flat face top and bottom, so the
		   two edges are crisp instead of rolling away. A flat outer face was
		   tried first and it lost the highlight, which read as a slimmer
		   collar even though the diameter was unchanged. */
		const collarY = -0.798;
		const collarRing = 0.315;
		const collarTube = 0.03;
		const collarFlat = 0.012;
		const collarArc = Math.acos(collarFlat / collarTube);
		const collarProfile: THREE.Vector2[] = [
			new THREE.Vector2(0.285, collarY + collarFlat),
			new THREE.Vector2(collarRing + Math.sin(collarArc) * collarTube, collarY + collarFlat),
		];
		for (let i = 1; i < 9; i += 1) {
			const theta = collarArc - (2 * collarArc * i) / 8;
			const point = new THREE.Vector2(
				collarRing + Math.sin(theta) * collarTube,
				collarY + Math.cos(theta) * collarTube,
			);
			collarProfile.push(point);
			/* Duplicated at the equator so the two halves meet in a crease
			   rather than a smooth roll: that line is the machined edge. */
			if (i === 4) collarProfile.push(point.clone());
		}
		collarProfile.push(new THREE.Vector2(collarRing + Math.sin(collarArc) * collarTube, collarY - collarFlat));
		collarProfile.push(new THREE.Vector2(0.285, collarY - collarFlat));
		const collar = new THREE.Mesh(new THREE.LatheGeometry(collarProfile, 96), trimMaterial);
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
			new THREE.PlaneGeometry(6.8, 6.8),
			new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }),
		);
		floor.rotation.x = -Math.PI / 2;
		floor.position.y = -2.3;
		scene.add(floor);

		/* A tighter, darker patch right under the bust: the wide blob says the
		   figure is lit by something above it, this one says it is touching
		   something. Two cheap textured quads, no shadow pass. */
		const contactTexture = (() => {
			const size = 128;
			const canvas = document.createElement("canvas");
			canvas.width = size;
			canvas.height = size;
			const ctx = canvas.getContext("2d");
			if (ctx) {
				const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
				gradient.addColorStop(0, "rgba(0,0,0,0.9)");
				gradient.addColorStop(0.4, "rgba(0,0,0,0.42)");
				gradient.addColorStop(1, "rgba(0,0,0,0)");
				ctx.fillStyle = gradient;
				ctx.fillRect(0, 0, size, size);
			}
			return new THREE.CanvasTexture(canvas);
		})();
		const contact = new THREE.Mesh(
			new THREE.PlaneGeometry(2.6, 2.6),
			new THREE.MeshBasicMaterial({ map: contactTexture, transparent: true, depthWrite: false, opacity: 0.9 }),
		);
		contact.rotation.x = -Math.PI / 2;
		contact.position.y = -2.29;
		contact.scale.set(1, 0.42, 1);
		scene.add(contact);

		/* --- post ---
		   The glow is thresholded: only what clears the threshold blooms, which
		   is the lit pills and the amber rim ring, not the whole frame. It is
		   hand-rolled rather than three's composer because a composer writes
		   opaque pixels: the bloom's additive pass leaves alpha at one across
		   the canvas, and a canvas that should be transparent becomes a black
		   box over the page. Here the last pass adds the glow to the scene and
		   writes coverage into alpha, so the page still shows through. */
		const targets: THREE.WebGLRenderTarget[] = [];
		const makeTarget = (samples = 0, depth = false) => {
			const target = new THREE.WebGLRenderTarget(1, 1, {
				type: THREE.HalfFloatType,
				depthBuffer: depth,
				stencilBuffer: false,
				samples,
			});
			targets.push(target);
			return target;
		};
		const sceneRT = makeTarget(Math.min(coarse ? 2 : 4, renderer.capabilities.maxSamples), true);
		const brightRT = makeTarget();
		const blurA = makeTarget();
		const blurB = makeTarget();
		/* A second, much wider bloom at quarter resolution. One blur radius
		   can only be one size: the tight chain gives the pills their edge and
		   nothing else, because widening it far enough to read as atmosphere
		   would smear the highlight across the shell. Two scales, added
		   together, is what a real emitter does to a lens - a core and a haze
		   around it - and the wide one costs four quarter-area passes. */
		const wideA = makeTarget();
		const wideB = makeTarget();
		/* --- depth, for the grade ---
		   The depth of field needs to know how far each pixel is, and the scene
		   target carries a multisampled depth buffer that cannot be sampled.
		   So a quarter-area pass renders the same geometry with a depth
		   material: no shading, no lights, no shadows, just distance. It is
		   the cheapest pass in the frame and it is what lets the blur be
		   depth driven instead of a uniform softness over the whole image. */
		const depthRT = new THREE.WebGLRenderTarget(1, 1, {
			minFilter: THREE.NearestFilter,
			magFilter: THREE.NearestFilter,
			depthBuffer: true,
			stencilBuffer: false,
		});
		targets.push(depthRT);
		const depthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });

		const VERT = /* glsl */ `
			varying vec2 vUv;
			void main() {
				vUv = uv;
				gl_Position = vec4( position.xy, 0.0, 1.0 );
			}
		`;

		const brightMaterial = new THREE.ShaderMaterial({
			uniforms: {
				tScene: { value: sceneRT.texture },
				threshold: { value: 0.82 },
				smoothWidth: { value: 0.25 },
			},
			vertexShader: VERT,
			fragmentShader: /* glsl */ `
				uniform sampler2D tScene;
				uniform float threshold;
				uniform float smoothWidth;
				varying vec2 vUv;
				void main() {
					vec4 texel = texture2D( tScene, vUv );
					float v = dot( texel.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
					gl_FragColor = vec4( texel.rgb * smoothstep( threshold, threshold + smoothWidth, v ), 1.0 );
				}
			`,
			depthTest: false,
			depthWrite: false,
		});

		const blurMaterial = new THREE.ShaderMaterial({
			uniforms: {
				tMap: { value: null },
				delta: { value: new THREE.Vector2() },
			},
			vertexShader: VERT,
			fragmentShader: /* glsl */ `
				uniform sampler2D tMap;
				uniform vec2 delta;
				varying vec2 vUv;
				void main() {
					/* Nine taps, not five. Five taps of a small hot specular
					   leave a copy of it at each tap offset, and the second axis
					   copies those copies: on the shell that read as a plaid,
					   a bright rectangle with a grid across it. The coat hid it
					   while the coat was soft. Nine taps of a normalised gaussian
					   spread the same energy with no lattice in it. */
					vec4 sum = texture2D( tMap, vUv ) * 0.1994711;
					sum += texture2D( tMap, vUv + delta * 1.0 ) * 0.1758607;
					sum += texture2D( tMap, vUv - delta * 1.0 ) * 0.1758607;
					sum += texture2D( tMap, vUv + delta * 2.0 ) * 0.1209811;
					sum += texture2D( tMap, vUv - delta * 2.0 ) * 0.1209811;
					sum += texture2D( tMap, vUv + delta * 3.0 ) * 0.0662831;
					sum += texture2D( tMap, vUv - delta * 3.0 ) * 0.0662831;
					sum += texture2D( tMap, vUv + delta * 4.0 ) * 0.0291593;
					sum += texture2D( tMap, vUv - delta * 4.0 ) * 0.0291593;
					gl_FragColor = sum;
				}
			`,
			depthTest: false,
			depthWrite: false,
		});

		const wideBrightMaterial = brightMaterial.clone();
		wideBrightMaterial.uniforms.threshold.value = 1.18;
		wideBrightMaterial.uniforms.smoothWidth.value = 0.55;

		const finalMaterial = new THREE.ShaderMaterial({
			uniforms: {
				tScene: { value: sceneRT.texture },
				tBloom: { value: blurB.texture },
				tBloomWide: { value: wideA.texture },
				uWide: { value: 0.45 },
				uAberration: { value: 0.0016 },
				tDepth: { value: depthRT.texture },
				strength: { value: 0.42 },
				/* The grade. Both of these were measured at the size the figure
				   is actually seen before they were kept; see the numbers in the
				   report. */
				uCocMax: { value: 2.0 },
				uFocus: { value: 6.65 },
				uRange: { value: 2.4 },
				uVignette: { value: 0.3 },
				/* The grade: an S-curve and a split tone, both measured on the
				   figure at the size it is seen before they were kept. */
				uContrast: { value: 1.22 },
				uPivot: { value: 0.13 },
				uStreak: { value: 2.6 },
				uStreakSpread: { value: 0.045 },
				uNear: { value: camera.near },
				uFar: { value: camera.far },
			},
			vertexShader: VERT,
			fragmentShader: /* glsl */ `
				uniform sampler2D tScene;
				uniform sampler2D tBloom;
				uniform sampler2D tBloomWide;
				uniform float uWide;
				uniform float uAberration;
				uniform sampler2D tDepth;
				uniform float strength;
				uniform float uCocMax;
				uniform float uFocus;
				uniform float uRange;
				uniform float uVignette;
				uniform float uContrast;
				uniform float uPivot;
				uniform float uStreak;
				uniform float uStreakSpread;
				uniform float uNear;
				uniform float uFar;
				varying vec2 vUv;

				vec3 rrtAndOdtFit( vec3 v ) {
					vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
					vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
					return a / b;
				}
				vec3 acesFilmic( vec3 color ) {
					const mat3 inputMat = mat3(
						vec3( 0.59719, 0.07600, 0.02840 ),
						vec3( 0.35458, 0.90834, 0.13383 ),
						vec3( 0.04823, 0.01566, 0.83777 )
					);
					const mat3 outputMat = mat3(
						vec3(  1.60475, -0.10208, -0.00327 ),
						vec3( -0.53108,  1.10813, -0.07276 ),
						vec3( -0.07367, -0.00605,  1.07602 )
					);
					color *= 1.0 / 0.6;
					color = inputMat * color;
					color = rrtAndOdtFit( color );
					color = outputMat * color;
					return clamp( color, 0.0, 1.0 );
				}
				vec3 agxContrast( vec3 x ) {
					vec3 x2 = x * x;
					vec3 x4 = x2 * x2;
					return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
				}
				vec3 agxFilmic( vec3 color ) {
					const mat3 agxIn = mat3(
						vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
						vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
						vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
					);
					const mat3 agxOut = mat3(
						vec3( 1.1271005818144368, -0.1413297634984383, -0.14132976349843826 ),
						vec3( -0.11060664309660323, 1.157823702216272, -0.11060664309660294 ),
						vec3( -0.016493938717834573, -0.016493938717834257, 1.2519364065950405 )
					);
					const float minEv = -12.47393;
					const float maxEv = 4.026069;
					color = agxIn * color;
					color = max( color, vec3( 1e-10 ) );
					color = log2( color );
					color = ( color - minEv ) / ( maxEv - minEv );
					color = clamp( color, 0.0, 1.0 );
					color = agxContrast( color );
					color = agxOut * color;
					return clamp( pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) ), 0.0, 1.0 );
				}
				vec3 linearToSRGB( vec3 c ) {
					return mix( c * 12.92, 1.055 * pow( c, vec3( 0.41666 ) ) - 0.055, step( vec3( 0.0031308 ), c ) );
				}
				/* three's RGBADepthPacking, unpacked back to a distance in front
				   of the camera. */
				float readDepth( vec2 uv ) {
					vec4 p = texture2D( tDepth, uv );
					float v = dot( p, vec4( 1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0 ) );
					float n = v * 255.0 / 255.0;
					return uNear * uFar / ( uFar - n * ( uFar - uNear ) );
				}
				void main() {
					/* A blur that only exists where the surface is off the focus
					   plane. Nine taps on a ring, scaled by the circle of
					   confusion, which is zero at the focus distance. */
					float d = readDepth( vUv );
					float coc = clamp( abs( d - uFocus ) / uRange, 0.0, 1.0 ) * uCocMax;
					vec4 base;
					if ( coc > 0.0005 ) {
						vec2 px = coc / vec2( 1008.0, 594.0 );
						base = texture2D( tScene, vUv ) * 0.28;
						base += texture2D( tScene, vUv + vec2( px.x, 0.0 ) ) * 0.09;
						base += texture2D( tScene, vUv - vec2( px.x, 0.0 ) ) * 0.09;
						base += texture2D( tScene, vUv + vec2( 0.0, px.y ) ) * 0.09;
						base += texture2D( tScene, vUv - vec2( 0.0, px.y ) ) * 0.09;
						base += texture2D( tScene, vUv + px * 0.7 ) * 0.09;
						base += texture2D( tScene, vUv - px * 0.7 ) * 0.09;
						base += texture2D( tScene, vUv + vec2( px.x, -px.y ) * 0.7 ) * 0.09;
						base += texture2D( tScene, vUv - vec2( px.x, -px.y ) * 0.7 ) * 0.09;
					} else {
						/* In focus, the lens shows its edges: the three channels
						   land on slightly different points, more so toward the
						   corners. It is the last thing a real lens does to an
						   image and the first thing a clean render does not. */
						vec4 centre = texture2D( tScene, vUv );
						vec2 ca = ( vUv - 0.5 ) * uAberration;
						base = vec4(
							texture2D( tScene, vUv + ca ).r,
							centre.g,
							texture2D( tScene, vUv - ca ).b,
							centre.a
						);
					}
					vec3 glow =
						texture2D( tBloom, vUv ).rgb * strength +
						texture2D( tBloomWide, vUv ).rgb * uWide;
					/* The scene colour is already premultiplied by its coverage and the
					   canvas is composited premultiplied, so the glow is added in that
					   space and its own brightness becomes coverage. That is what lets
					   the halo sit over the page instead of on a black box. */
					vec3 color = base.rgb + glow;
					float alpha = clamp( base.a + dot( glow, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.0, 1.0 );
					vec3 mapped = linearToSRGB( agxFilmic( color * 0.74 ) );
					/* --- the grade ---
					   AgX alone is a neutral film curve: it holds the highlights and
					   leaves the image where the lights put it, which is correct and
					   not yet a picture. Two moves on top of it. A soft S-curve, so
					   the metal has a shoulder and a toe instead of a straight ramp
					   out of the curve. And a split tone - cool in the shadows, warm
					   in the highlights - which is what a graded film does to a scene
					   lit by one warm key and one cool fill. Both are applied to the
					   figure only: the coverage in alpha is untouched, so the page
					   behind it never sees the grade. */
					mapped = clamp( ( mapped - uPivot ) * uContrast + uPivot, 0.0, 1.0 );
					float luma = dot( mapped, vec3( 0.2126, 0.7152, 0.0722 ) );
					mapped *= mix(
						vec3( 0.913, 1.006, 1.193 ),
						vec3( 1.118, 0.981, 0.843 ),
						smoothstep( 0.02, 0.55, luma )
					);
					/* The halo is added after the tone map, so it never meets AgX's
					   shoulder: the shell keeps the film curve, the glow keeps its
					   punch. It is tinted: an amber emitter halates amber, and a
					   white halo around a warm light is the tell of a bloom pass. */
					vec3 displayGlow = texture2D( tBloom, vUv ).rgb * strength * 1.35 * vec3( 1.06, 0.97, 0.88 );
					/* --- the streak ---
					   A lens does not draw a round halo around a bright emitter,
					   it draws a line: the anamorphic element spreads the point
					   horizontally and nowhere else. Taps of the same thresholded
					   bloom, smeared along x with a falloff and tinted amber, which
					   is what turns two lit eyes into a science-fiction frame
					   without a single sprite. */
					vec3 streak = vec3( 0.0 );
					float wsum = 0.0;
					for ( int i = -6; i <= 6; i += 1 ) {
						if ( i == 0 ) continue;
						float fi = float( i );
						float w = 1.0 / ( 1.0 + 0.55 * abs( fi ) );
						streak += texture2D( tBloom, vUv + vec2( fi * uStreakSpread, 0.0 ) ).rgb * w;
						wsum += w;
					}
					streak = streak / wsum * vec3( 1.0, 0.66, 0.34 ) * uStreak;
					/* The flare lives around the emitter, not on it: the emitters keep
					   the crisp edge they had and the streak reads in the dark beside
					   them instead of washing them out. */
					float coreLum = dot( mapped + displayGlow, vec3( 0.2126, 0.7152, 0.0722 ) );
					streak *= 1.0 - 0.9 * smoothstep( 0.30, 0.85, coreLum );
					/* A lens falloff, not a filter: it multiplies the figure and
					   leaves the page behind it alone, because the coverage is
					   what the page sees. */
					float vig = 1.0 - uVignette * smoothstep( 0.15, 0.62, length( vUv - vec2( 0.5 ) ) );
					vec3 lit = ( mapped + displayGlow + streak ) * vig;
					/* --- the dither ---
					   The last thing the frame gets. Every slow dark ramp on the
					   figure - the falloff under the jaw, the room on the shell,
					   the halo around the visor - is a gradient crossing eight
					   bits, and a slow gradient across eight bits is a set of
					   visible steps. A triangular dither of one code value per
					   channel, weighted toward the shadows where the steps live,
					   costs nothing and turns those steps into noise the eye does
					   not resolve. It is added after the vignette so it survives
					   the darkest corner, and it is one code value, so it can
					   never lift the blacks or the visor edge. */
					float litLuma = dot( lit, vec3( 0.2126, 0.7152, 0.0722 ) );
					float dn =
						fract( sin( dot( vUv, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) +
						fract( sin( dot( vUv, vec2( 39.3468, 11.135 ) ) ) * 24634.6345 ) -
						1.0;
					lit += dn * ( 1.0 / 255.0 ) * mix( 1.4, 0.5, smoothstep( 0.0, 0.30, litLuma ) );
					float cover = clamp( alpha + dot( streak, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.0, 1.0 );
					gl_FragColor = vec4( clamp( lit, 0.0, 1.0 ), cover );
				}
			`,
			depthTest: false,
			depthWrite: false,
			transparent: true,
		});

		const quad = new FullScreenQuad(brightMaterial);
		let bloomOn = true;
		let depthOn = true;

		const runQuad = (material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) => {
			quad.material = material;
			renderer.setRenderTarget(target);
			quad.render(renderer);
		};

		const drawPost = () => {
			if (depthOn) {
				scene.overrideMaterial = depthMaterial;
				renderer.setRenderTarget(depthRT);
				renderer.clear();
				renderer.render(scene, camera);
				scene.overrideMaterial = null;
			}
			renderer.setRenderTarget(sceneRT);
			renderer.clear();
			renderer.render(scene, camera);

			if (bloomOn) {
				runQuad(brightMaterial, brightRT);

				const texel = new THREE.Vector2(1 / brightRT.width, 1 / brightRT.height);
				blurMaterial.uniforms.tMap.value = brightRT.texture;
				blurMaterial.uniforms.delta.value.set(texel.x * 1.5, 0);
				runQuad(blurMaterial, blurA);
				blurMaterial.uniforms.tMap.value = blurA.texture;
				blurMaterial.uniforms.delta.value.set(0, texel.y * 1.5);
				runQuad(blurMaterial, blurB);
				blurMaterial.uniforms.tMap.value = blurB.texture;
				blurMaterial.uniforms.delta.value.set(texel.x * 4.0, 0);
				runQuad(blurMaterial, blurA);
				blurMaterial.uniforms.tMap.value = blurA.texture;
				blurMaterial.uniforms.delta.value.set(0, texel.y * 4.0);
				runQuad(blurMaterial, blurB);

				/* the same blur again, four times the radius, at a quarter of
				   the resolution: the sampling down to the smaller target is
				   the downsample, so this costs no extra pass of its own */
				/* The wide halo is fed by its own threshold, far above the
				   tight one: seeded from the tight result, the whole visor and
				   every highlight on the shell bloomed, and the face turned
				   into fog. Only the cores clear this one. */
				const wide = new THREE.Vector2(1 / wideA.width, 1 / wideA.height);
				runQuad(wideBrightMaterial, wideA);
				blurMaterial.uniforms.tMap.value = wideA.texture;
				blurMaterial.uniforms.delta.value.set(wide.x * 1.5, 0);
				runQuad(blurMaterial, wideB);
				blurMaterial.uniforms.tMap.value = wideB.texture;
				blurMaterial.uniforms.delta.value.set(0, wide.y * 1.5);
				runQuad(blurMaterial, wideA);
				blurMaterial.uniforms.tMap.value = wideA.texture;
				blurMaterial.uniforms.delta.value.set(wide.x * 5.0, 0);
				runQuad(blurMaterial, wideB);
				blurMaterial.uniforms.tMap.value = wideB.texture;
				blurMaterial.uniforms.delta.value.set(0, wide.y * 5.0);
				runQuad(blurMaterial, wideA);
			}

			runQuad(finalMaterial, null);
		};

		/* --- pointer --- */
		const target = { x: 0, y: 0 };
		const current = { x: 0, y: 0 };
		const velocity = { x: 0, y: 0 };
		/* Prediction: the pointer's own velocity leads the head, so it arrives
		   where the cursor is going instead of a beat behind it. The lead is
		   capped, and the velocity decays the moment the pointer stops, which
		   is what makes it settle rather than overshoot. */
		let velX = 0;
		let velY = 0;
		let lastMoveAt = -1;
		let pointerDist = 0;
		let hasPointer = false;
		let inputPending = false;
		/* One gesture, one meaning: a tap fires the scan, a drag steers the head.
		   A tap still sends a pointermove at the point it landed, so steering on
		   every touch move would park the head where the finger fell; the drag
		   only starts once the finger has actually travelled. */
		let touchStart: { x: number; y: number; t: number } | null = null;
		let touchDragging = false;
		const DRAG_PX = 5;
		/* A drag is a gesture across the figure, not a pointer position: the
		   finger only travels a fraction of the screen, so the travel is
		   multiplied to reach the full neck range with a comfortable swipe. */
		const DRAG_GAIN = 2.2;
		const steer = (clientX: number, clientY: number, gain = 1) => {
			const box = el.getBoundingClientRect();
			const nx = Math.max(-1, Math.min(1, (((clientX - box.left) / box.width) * 2 - 1) * gain));
			const ny = Math.max(-1, Math.min(1, (((clientY - box.top) / box.height) * 2 - 1) * gain));
			const now = performance.now();
			if (lastMoveAt > 0) {
				const span = Math.max(8, now - lastMoveAt) / 1000;
				velX = (nx - target.x) / span;
				velY = (ny - target.y) / span;
			}
			lastMoveAt = now;
			target.x = nx;
			target.y = ny;
			pointerDist = Math.min(1.4, Math.hypot(nx, ny));
			hasPointer = true;
			inputPending = true;
		};
		const dragStep = (clientX: number, clientY: number) => {
			if (!touchStart) return;
			if (!touchDragging) {
				const dx = Math.abs(clientX - touchStart.x);
				const dy = Math.abs(clientY - touchStart.y);
				if (dx <= DRAG_PX) return;
				/* A finger moving mostly down the page is scrolling it. Hand
				   that gesture back untouched rather than steering and scrolling
				   at once. A modest diagonal is still a drag. */
				if (dx <= dy * 0.9) {
					touchStart = null;
					return;
				}
				touchDragging = true;
			}
			steer(clientX, clientY, DRAG_GAIN);
		};
		const onMove = (event: PointerEvent) => {
			if (event.pointerType === "touch") {
				dragStep(event.clientX, event.clientY);
				return;
			}
			steer(event.clientX, event.clientY);
		};
		/* Chrome hands a touch gesture to the scroller and stops sending
		   pointermove for it, which is why a drag steered by almost nothing.
		   touchmove keeps arriving during a scroll, and it is read passively,
		   so the page still scrolls exactly as it did. */
		const onTouchMove = (event: TouchEvent) => {
			if (event.touches.length !== 1) return;
			dragStep(event.touches[0].clientX, event.touches[0].clientY);
		};
		window.addEventListener("pointermove", onMove, { passive: true });
		window.addEventListener("touchmove", onTouchMove, { passive: true });
		const LEAD = 0.1;
		const onScrollInput = () => { inputPending = true; };
		window.addEventListener("scroll", onScrollInput, { passive: true });

		/* --- mobile motion: the phone itself is the input ---
		   Three sources, one target: the device's own tilt, a slow sway that
		   never stops, and the page scroll. They write into the same target the
		   pointer writes on desktop, so the spring, the dead zone, the shadow,
		   the travelling light and the camera all keep working unchanged. */
		const motion = { tiltX: 0, tiltY: 0, hasTilt: false, swayPhase: Math.random() * Math.PI * 2 };
		/* Degrees of tilt that reach full deflection. Held in the hand the phone
		   moves far more than a cursor does, so this is generous enough to feel
		   responsive and wide enough that a shaky hand does nothing. */
		const TILT_GAMMA = 22;
		const TILT_BETA = 30;
		let baseGamma: number | null = null;
		let baseBeta: number | null = null;
		let orientAttached = false;
		const onOrient = (event: DeviceOrientationEvent) => {
			const gamma = typeof event.gamma === "number" ? event.gamma : null;
			const beta = typeof event.beta === "number" ? event.beta : null;
			if (gamma === null && beta === null) return;
			/* The baseline is however he happens to be holding it on the first
			   reading, so the head starts facing him instead of wherever the
			   phone's absolute axes happen to point. */
			if (baseGamma === null && gamma !== null) baseGamma = gamma;
			if (baseBeta === null && beta !== null) baseBeta = beta;
			if (gamma !== null && baseGamma !== null) {
				motion.tiltX = Math.max(-1, Math.min(1, (gamma - baseGamma) / TILT_GAMMA));
			}
			if (beta !== null && baseBeta !== null) {
				motion.tiltY = Math.max(-1, Math.min(1, (beta - baseBeta) / TILT_BETA));
			}
			motion.hasTilt = true;
		};
		const attachOrientation = () => {
			if (orientAttached) return;
			orientAttached = true;
			window.addEventListener("deviceorientation", onOrient, { passive: true });
		};
		/* iOS 13 and later only hand out orientation inside a user gesture, so
		   the ask is attached to the first touch anywhere on the page and then
		   removed. If there is no API, or he says no, nothing else changes: the
		   sway and the scroll motion carry the figure on their own. */
		const requestOrientation = () => {
			const DOE = window.DeviceOrientationEvent as
				| (typeof window.DeviceOrientationEvent & { requestPermission?: () => Promise<string> })
				| undefined;
			if (!DOE) return;
			if (typeof DOE.requestPermission === "function") {
				DOE.requestPermission()
					.then((answer) => {
						if (answer === "granted") attachOrientation();
					})
					.catch(() => {});
			} else {
				attachOrientation();
			}
		};
		if (isTouch && !reduced) {
			/* Listen from the first frame. Where the platform hands events out
			   freely - Android, desktop Chrome - the head follows the phone
			   immediately and never asks for a tap. Where it does not - iOS 13
			   and later - the listener simply stays silent until the permission
			   call on the first touch resolves, and the same listener picks up
			   the events from there. */
			attachOrientation();
			const DOE = window.DeviceOrientationEvent as
				| (typeof window.DeviceOrientationEvent & { requestPermission?: () => Promise<string> })
				| undefined;
			if (DOE && typeof DOE.requestPermission === "function") {
				window.addEventListener("pointerdown", requestOrientation, { once: true, passive: true });
			}
		}

		/* --- the menu glance: hovering a nav link turns the head toward it --- */
		let glanceTarget = 0;
		let glancePitchTarget = 0;
		let glanceHold = 0;
		const navLinks = Array.from(document.querySelectorAll<HTMLElement>("header a, nav a"));
		/* The span the links actually occupy, not the hero box. Mapping across the
		   hero box collapsed every link toward the centre - the nav only covers
		   the middle third of it - so a middle link moved the head by three
		   degrees, which reads as nothing at all. */
		const navSpan = () => {
			let left = Infinity;
			let right = -Infinity;
			for (const link of navLinks) {
				const box = link.getBoundingClientRect();
				if (box.width === 0) continue;
				left = Math.min(left, box.left);
				right = Math.max(right, box.right);
			}
			if (!Number.isFinite(left) || right <= left) {
				const box = el.getBoundingClientRect();
				return { left: box.left, width: box.width };
			}
			return { left, width: right - left };
		};
		const onLinkEnter = (event: Event) => {
			const node = event.currentTarget as HTMLElement;
			const span = navSpan();
			const r = node.getBoundingClientRect();
			const nx = Math.max(-1, Math.min(1, ((r.left + r.width / 2 - span.left) / span.width) * 2 - 1));
			/* A floor as well as a slope, and a look up as well as across: the nav
			   sits above the figure, so a glance that only swings sideways reads
			   as a twitch. The head lifts toward the bar and settles back. */
			const magnitude = 0.14 + 0.05 * Math.abs(nx);
			glanceTarget = nx >= 0 ? magnitude : -magnitude;
			glancePitchTarget = -(0.13 + 0.03 * Math.abs(nx));
			glanceHold = 1;
			inputPending = true;
		};
		const onLinkLeave = () => { glanceHold = 0; };
		for (const link of navLinks) {
			link.addEventListener("pointerenter", onLinkEnter);
			link.addEventListener("pointerleave", onLinkLeave);
		}

		/* A dead zone in the middle, then a smooth ramp out of it: the head sits
		   still while the pointer is near the centre of the figure, and picks the
		   movement up without a step where the zone ends. */
		/* The pointer needs a dead zone this wide; a phone tilt does not. At 0.16
		   a five degree tilt landed inside it and moved the head by nothing. */
		const DEAD = isTouch ? 0.04 : 0.16;
		const shape = (v: number) => {
			const a = Math.abs(v);
			if (a <= DEAD) return 0;
			const u = Math.min(1, (a - DEAD) / (1 - DEAD));
			return Math.sign(v) * u * u * (3 - 2 * u);
		};

		/* A critically damped spring instead of a lerp: it has weight, it does not
		   overshoot, and it comes to rest on its own. */
		const OMEGA = 7.2;
		const stepSpring = (value: number, speed: number, goal: number, dt: number) => {
			const accel = (goal - value) * OMEGA * OMEGA - speed * 2 * OMEGA;
			const nextSpeed = speed + accel * dt;
			return [value + nextSpeed * dt, nextSpeed] as const;
		};

		/* --- click: one blink of the visor and a scan line across it --- */
		/* Progress, not wall time: on a device drawing at 3fps a half-second
		   animation timed off the clock would be skipped entirely. Stepping it
		   by the frame delta means it always plays. */
		let clickP = -1;
		const onDown = () => {
			if (reduced) return;
			if (clickP < 0) clickP = 0;
		};
		/* On the window, not the canvas: the canvas is decorative and does not
		   take pointer events, so a press on the figure never reaches it. */
		const inside = (event: PointerEvent) => {
			const box = el.getBoundingClientRect();
			return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
		};
		const onDownWindow = (event: PointerEvent) => {
			if (event.pointerType === "touch") {
				/* The scan waits for the release: until then this might turn out
				   to be a drag, and a drag must not fire it. */
				if (inside(event)) {
					touchStart = { x: event.clientX, y: event.clientY, t: performance.now() };
					touchDragging = false;
				}
				return;
			}
			if (inside(event)) onDown();
		};
		const onUpWindow = (event: PointerEvent) => {
			if (event.pointerType !== "touch" || !touchStart) return;
			const moved = Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y);
			const quick = performance.now() - touchStart.t < 500;
			const wasDrag = touchDragging || moved > DRAG_PX;
			touchStart = null;
			touchDragging = false;
			if (!wasDrag && quick) onDown();
		};
		window.addEventListener("pointerdown", onDownWindow, { passive: true });
		window.addEventListener("pointerup", onUpWindow, { passive: true });
		window.addEventListener("pointercancel", onUpWindow, { passive: true });

		/* --- size, and the quality the device can hold ---
		   Three steps, and the first two are what a phone should stay on: the
		   ceiling is 2, a drop to 1.5 only happens if the frame time is bad, and
		   the last step is the bloom coming off. Nothing here fires on a machine
		   that is keeping up. */
		let width = 1;
		let height = 1;
		let step = 0;
		const pixelRatio = () => {
			const ceiling = step === 0 ? 2 : step === 1 ? 1.5 : 1.25;
			return Math.min(window.devicePixelRatio || 1, ceiling);
		};
		const applySize = () => {
			width = el.clientWidth || 1;
			height = el.clientHeight || 1;
			const ratio = pixelRatio();
			renderer.setPixelRatio(ratio);
			renderer.setSize(width, height, false);
			camera.aspect = width / height;
			camera.updateProjectionMatrix();
			const w = Math.max(1, Math.round(width * ratio));
			const h = Math.max(1, Math.round(height * ratio));
			sceneRT.setSize(w, h);
			brightRT.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1));
			blurA.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1));
			blurB.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1));
			wideA.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2));
			wideB.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2));
			depthRT.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2));
			bloomOn = step < 2;
			/* The flare is a lens effect, so its reach is in frame widths: on a
			   phone the visor is a bigger share of the frame and the same spread
			   washes it out and costs the separation between the two eyes, so it
			   is off there rather than softened. Measured, not guessed. */
			finalMaterial.uniforms.uStreakSpread.value = width < 800 ? 0.020 : 0.045;
			finalMaterial.uniforms.uStreak.value = width < 800 ? 0.0 : 2.60;
		};
		applySize();
		const observer = new ResizeObserver(applySize);
		observer.observe(el);

		const draw = () => {
			drawPost();
		};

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
		let shadowYaw = Number.NaN;
		let shadowPitch = Number.NaN;
		let shadowLift = Number.NaN;
		let lastShadow = -1;
		let nextBlink = 3 + Math.random() * 3;
		let blinkP = -1;
		let nextTilt = 5 + Math.random() * 4;
		let tiltStarted = -1;
		let tiltFrom = { y: 0, p: 0 };
		let tiltTo = { y: 0, p: 0 };
		let microYaw = 0;
		let microPitch = 0;
		let greeted = -1;
		let seen = false;
		let prevT = 0;
		let lastStep = -1;
		let lastInputT = 0;
		let wanderPhase = -1;
		let wanderStart = 0;
		let wanderYaw = 0;
		let wanderPitch = 0;
		let glanceYaw = 0;
		let glancePitch = 0;
		let aperture = 1;
		const WANDER_KF: [number, number, number][] = [
			[0, 0, 0], [2.4, 0.22, 0.02], [4.2, 0.22, 0.02], [6.6, -0.19, 0.05], [8.6, 0, 0],
		];

		const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
		const BREATH = (Math.PI * 2) / 5.5;
		const YAW_LIMIT = 0.26;
		const PITCH_LOW = -0.12;
		const PITCH_HIGH = 0.13;
		/* The phone tilts far more than a cursor moves, and a cursor never asks
		   the head to look up or down much. A wider neck range on touch only, so
		   tilting the phone forward actually reads as a nod. */
		const PITCH_LOW_TOUCH = -0.2;
		const PITCH_HIGH_TOUCH = 0.2;

		/* frame cost, measured only to decide whether to step down */
		let frames = 0;
		let spent = 0;
		let last = 0;

		const render = () => {
			raf = 0;
			if (!running) return;
			const t = clock.getElapsedTime();
			const dt = Math.min(0.05, Math.max(0.001, t - prevT));
			prevT = t;
			if (inputPending) {
				lastInputT = t;
				inputPending = false;
			}

			/* --- pointer: prediction, then a spring, through the dead zone --- */
			if (lastMoveAt > 0 && performance.now() - lastMoveAt > 140) {
				const decay = Math.max(0, 1 - dt * 6);
				velX *= decay;
				velY *= decay;
			}
			const leadX = Math.max(-0.35, Math.min(0.35, velX * LEAD));
			const leadY = Math.max(-0.35, Math.min(0.35, velY * LEAD));
			/* A glance and the pointer must not add up, so the pointer loses most
			   of its authority while the head is looking at a link. */
			const pointerWeight = glanceHold > 0 ? 0.35 : 1;
			const goalX = shape(clamp(target.x + leadX, -1, 1)) * pointerWeight;
			const goalY = shape(clamp(target.y + leadY, -1, 1)) * pointerWeight;
			const [nx, nvx] = stepSpring(current.x, velocity.x, goalX, dt);
			const [ny, nvy] = stepSpring(current.y, velocity.y, goalY, dt);
			current.x = clamp(nx, -1, 1);
			velocity.x = nvx;
			current.y = clamp(ny, -1, 1);
			velocity.y = nvy;

			/* --- mobile motion, composed into the same target --- */
			let mobileYaw = 0;
			let mobilePitch = 0;
			if (isTouch && !reduced) {
				if (motion.hasTilt) {
					/* Low-passed before the spring: raw orientation is noisy at
					   the degree level and the spring alone would transmit it. */
					const follow = Math.min(1, dt * 14);
					target.x += (motion.tiltX - target.x) * follow;
					target.y += (motion.tiltY - target.y) * follow;
				}
				/* The sway: one slow cycle every nine seconds, always running,
				   so the figure is never perfectly still even held flat on a
				   table where no tilt arrives at all. */
				const SWAY = (Math.PI * 2) / 9;
				mobileYaw = Math.sin(t * SWAY + motion.swayPhase) * 0.055;
				mobilePitch = Math.sin(t * SWAY * 0.62 + motion.swayPhase * 0.5) * 0.024;
			}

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

			/* --- idle: the breath --- */
			const lift = reduced ? 0 : Math.sin(t * BREATH) * 0.013;

			/* --- idle wander: only after 20 seconds with no input at all --- */
			if (!reduced && step < 2) {
				if (wanderPhase < 0 && t - lastInputT > 20) {
					wanderPhase = 0;
					wanderStart = t;
				}
				if (wanderPhase >= 0) {
					const p = t - wanderStart;
					const end = WANDER_KF[WANDER_KF.length - 1][0];
					if (p >= end) {
						wanderPhase = -1;
						wanderYaw = 0;
						wanderPitch = 0;
						lastInputT = t - 12;
					} else {
						let i = 0;
						while (i < WANDER_KF.length - 2 && p > WANDER_KF[i + 1][0]) i++;
						const a = WANDER_KF[i];
						const b = WANDER_KF[i + 1];
						const u = Math.min(1, Math.max(0, (p - a[0]) / Math.max(0.001, b[0] - a[0])));
						const e = u * u * (3 - 2 * u);
						wanderYaw = a[1] + (b[1] - a[1]) * e;
						wanderPitch = a[2] + (b[2] - a[2]) * e;
					}
				}
			}

			/* --- the glance: quick out, slower back --- */
			const glanceGoal = glanceHold > 0 ? glanceTarget : 0;
			const glancePitchGoal = glanceHold > 0 ? glancePitchTarget : 0;
			glanceYaw += (glanceGoal - glanceYaw) * Math.min(1, dt * (glanceHold > 0 ? 9 : 5));
			glancePitch += (glancePitchGoal - glancePitch) * Math.min(1, dt * (glanceHold > 0 ? 9 : 5));

			/* --- aperture: the pills narrow when the pointer is far away --- */
			const apertureGoal = reduced || !hasPointer ? 1 : 1.14 - 0.34 * Math.min(1, pointerDist / 1.05);
			aperture += (apertureGoal - aperture) * Math.min(1, dt * 3);
			for (const eye of eyes) eye.scale.y = aperture;
			for (const halo of halos) halo.scale.set(0.36 * aperture, 0.25, 1);

			/* --- idle: the micro tilt, every 6 to 12 seconds, eased over a second --- */
			if (!reduced) {
				if (tiltStarted < 0 && t >= nextTilt && wanderPhase < 0) {
					tiltStarted = t;
					tiltFrom = { y: microYaw, p: microPitch };
					const magnitude = 0.018 + Math.random() * 0.017;
					const sign = Math.random() < 0.5 ? -1 : 1;
					const yawOnly = Math.random() < 0.62;
					tiltTo = {
						y: yawOnly ? microYaw * 0.25 + sign * magnitude : microYaw * 0.4,
						p: yawOnly ? microPitch * 0.4 : microPitch * 0.25 + sign * magnitude * 0.7,
					};
					nextTilt = t + 6 + Math.random() * 6;
				}
				if (tiltStarted >= 0) {
					const p = (t - tiltStarted) / 1.0;
					if (p >= 1) {
						microYaw = tiltTo.y;
						microPitch = tiltTo.p;
						tiltStarted = -1;
					} else {
						const e = p * p * (3 - 2 * p);
						microYaw = tiltFrom.y + (tiltTo.y - tiltFrom.y) * e;
						microPitch = tiltFrom.p + (tiltTo.p - tiltFrom.p) * e;
					}
				}
			}

			/* --- idle: the blink, a dim to a third and back in 120ms --- */
			let blinkDim = 1;
			if (!reduced) {
				if (blinkP < 0 && t >= nextBlink) {
					blinkP = 0;
					nextBlink = t + 4 + Math.random() * 5;
				}
				if (blinkP >= 0) {
					blinkP += Math.min(1 / 3, dt / 0.12);
					if (blinkP >= 1) blinkP = -1;
					else blinkDim = 1 - 0.35 * Math.sin(blinkP * Math.PI);
				}
			}

			/* --- the page: the head follows him down it and settles --- */
			const scrollT = reduced ? 0 : clamp(window.scrollY / Math.max(1, height * 0.9), 0, 1);
			/* The phone gets more of it: the figure is the only thing moving up
			   there, and the hero scrolls past in one thumb-flick. */
			const scrollPitch = scrollT * (isTouch ? 0.15 : 0.09);
			const scrollYaw = isTouch && !reduced ? scrollT * 0.05 : 0;

			/* --- the click: one blink and a scan line across the visor --- */
			let clickDim = 1;
			if (clickP >= 0) {
				clickP += Math.min(1 / 3, dt / 0.5);
				if (clickP >= 1) {
					clickP = -1;
					scan.visible = false;
					scanMaterial.opacity = 0;
				} else {
					clickDim = 1 - 0.55 * Math.sin(Math.min(1, clickP / 0.35) * Math.PI);
					const s = (clickP - 0.1) / 0.55;
					if (s > 0 && s < 1) {
						scan.visible = true;
						scan.position.y = 0.12 + (0.5 - s) * 0.36;
						scanMaterial.opacity = Math.sin(Math.PI * s) * 0.9;
					} else {
						scan.visible = false;
					}
				}
			}

			/* Hard stops on the neck: past these the head reads as broken. */
			const yaw = clamp(
				0.09 + current.x * 0.34 + microYaw + glanceYaw + wanderYaw + mobileYaw + scrollYaw - away,
				0.09 - YAW_LIMIT,
				0.09 + YAW_LIMIT,
			);
			const pitch = clamp(
				current.y * (isTouch ? 0.3 : 0.16) + nod + microPitch + scrollPitch + wanderPitch + glancePitch + mobilePitch,
				isTouch ? PITCH_LOW_TOUCH : PITCH_LOW,
				isTouch ? PITCH_HIGH_TOUCH : PITCH_HIGH,
			);
			headGroup.position.y = 0.6 + lift;
			headGroup.rotation.y = yaw;
			headGroup.rotation.x = pitch;
			headGroup.rotation.z = -current.x * 0.05 + microYaw * 0.15;

			/* Shoulders take a share of the breath, so the whole bust moves and
			   not just the head sitting on a still body. */
			const chest = reduced ? 1 : 1 + Math.sin(t * BREATH + 0.6) * 0.005;
			torso.scale.set(1, chest, 0.72);

			/* The camera moves a few pixels with the pointer too, on top of the
			   head, which is what gives the figure a sense of sitting in space. */
			if (!reduced && step < 2) {
				camera.position.x = current.x * 0.07;
				camera.position.y = 0.22 - current.y * 0.045;
				camera.lookAt(0, -0.25, 0);
			}

			/* The highlight: this light is what travels across the shell. */
			spec.position.x = -1.3 + current.x * 1.6 + microYaw * 4;
			spec.position.y = 1.5 - current.y * 1.2 + microPitch * 3;
			spec.intensity = 6 * awake;

			/* The shadow is throttled: redrawn only when the pose has moved far
			   enough to see, and only a few times a second. Idle motion moves the
			   pose every frame, and a soft map is the most expensive thing here. */
			const shadowEvery = step >= 2 ? 0.26 : 0.15;
			if (
				(Math.abs(yaw - shadowYaw) > 0.02 ||
					Math.abs(pitch - shadowPitch) > 0.02 ||
					Math.abs(lift - shadowLift) > 0.02) &&
				t - lastShadow > shadowEvery
			) {
				shadowYaw = yaw;
				shadowPitch = pitch;
				shadowLift = lift;
				lastShadow = t;
				key.shadow.needsUpdate = true;
			}

			/* Giving quality back, in order: map size, then the travelling light,
			   then the scan line, then bloom (in applySize). */
			if (step !== lastStep) {
				lastStep = step;
				const mapSize = step === 0 ? 2048 : 1024;
				if (key.shadow.mapSize.x !== mapSize) {
					key.shadow.mapSize.set(mapSize, mapSize);
					key.shadow.map?.dispose();
					key.shadow.map = null;
					key.shadow.needsUpdate = true;
				}
				/* The travelling light is the expensive one - it shades every
				   fragment of every material - so it goes first. The scan line is
				   two triangles and stays: a device that has given up two steps
				   still gets an answer when it is clicked. */
				spec.visible = step < 2;
				setGlass(!coarse && step === 0);
			}

			const flicker = reduced ? 1 : 0.93 + Math.sin(t * 2.1) * 0.07;
			const lit = flicker * awake * blinkDim * clickDim;
			/* Above white on purpose: the bloom threshold has to see it. */
			pillMaterial.color.setRGB(2.15 * lit, 1.42 * lit, 0.6 * lit);
			/* The spill is the same number the pills are drawn at, so it dims,
			   blinks and reacts with them and can never outlive them. */
			eyes[0].getWorldPosition(spill.a.value);
			eyes[1].getWorldPosition(spill.b.value);
			spill.k.value = lit;
			for (const halo of halos) {
				(halo.material as THREE.SpriteMaterial).opacity = 0.85 * awake * blinkDim * clickDim;
			}

			draw();

			/* Frame cost, watched so a machine that cannot hold the quality can
			   give some back. The first second is shader compilation, not cost,
			   so it is not counted. */
			const now = performance.now();
			if (last && t > 1.2) {
				spent += now - last;
				frames += 1;
				if (frames >= 60) {
					if (spent / frames > 22 && step < 2) {
						step += 1;
						applySize();
					}
					frames = 0;
					spent = 0;
				}
			}
			last = now;

			raf = requestAnimationFrame(render);
		};

		const start = () => {
			if (running || !onScreen || !tabVisible) return;
			running = true;
			last = 0;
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

		if (reduced) {
			/* Nothing moves, so nothing needs a loop: one frame, and one more
			   whenever the box changes shape. */
			headGroup.rotation.y = 0.09;
			headGroup.rotation.x = 0;
			headGroup.rotation.z = 0;
			pillMaterial.color.setRGB(2.15, 1.42, 0.6);
			for (const halo of halos) (halo.material as THREE.SpriteMaterial).opacity = 0.85;
			draw();
		} else {
			start();
		}

		return () => {
			stop();
			io.disconnect();
			document.removeEventListener("visibilitychange", onVisibility);
			canvas.removeEventListener("webglcontextlost", onLost);
			canvas.removeEventListener("webglcontextrestored", onRestored);
			observer.disconnect();
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("touchmove", onTouchMove);
			window.removeEventListener("deviceorientation", onOrient);
			window.removeEventListener("pointerdown", requestOrientation);
			window.removeEventListener("pointerdown", onDownWindow);
			window.removeEventListener("pointerup", onUpWindow);
			window.removeEventListener("pointercancel", onUpWindow);
			window.removeEventListener("scroll", onScrollInput);
			for (const link of navLinks) {
				link.removeEventListener("pointerenter", onLinkEnter);
				link.removeEventListener("pointerleave", onLinkLeave);
			}
			quad.dispose();
			brightMaterial.dispose();
			blurMaterial.dispose();
			finalMaterial.dispose();
			for (const target of targets) target.dispose();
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
			glowTexture.dispose();
		shellRoughness.dispose();
			shadowTexture.dispose();
			contactTexture.dispose();
			el.removeChild(renderer.domElement);
		};
	}, []);

	return <div ref={host} className={className} />;
}
