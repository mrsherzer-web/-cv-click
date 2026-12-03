/**
 * Procedural jointed human used for the whole cast (the four friends, the
 * player's third-person body and the frozen "echo" figures of the past).
 *
 * A Character is a hierarchy of pivot Groups (hips → spine → chest → neck →
 * head, two arms, two legs) with primitive meshes hung off them. The outfit is
 * driven by the cast definition (`def`, see game/Cast.js) and the face is a
 * photo texture projected onto the front of the head.
 *
 * There is no skeleton or clip animation: every frame `animate()` writes a
 * target Euler rotation per joint from the current pose / gait and damps the
 * joints towards it.
 *
 * Conventions
 *  - Units are metres and radians. The root origin is at the feet.
 *  - The model faces local +Z, so yaw = atan2(dx, dz) and +X is the
 *    character's LEFT. Index 0 of `arms` / `legs` is the +X (left) limb,
 *    index 1 the -X (right) limb.
 *  - Limbs hang along -Y. A negative rotation.x swings a limb forward, a
 *    positive one backward (knees bend with positive x).
 */
import * as THREE from 'three';
import { rng, damp, dampAngle, clamp, wrapAngle } from '../core/utils.js';

// Shared MeshStandardMaterials, keyed by colour|roughness|metalness, so all
// characters reuse the same skin / cloth materials.
const matCache = new Map();
function mat(color, roughness = 0.85, metalness = 0) {
  const key = `${color}|${roughness}|${metalness}`;
  if (!matCache.has(key)) {
    matCache.set(
      key,
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
      }),
    );
  }
  return matCache.get(key);
}

// Limb segment: a capsule whose top sits on the origin and which hangs down
// -Y, so it can be parented directly to a joint pivot. `length` is the
// cylindrical part only (total height = length + 2 * radius).
function capsule(radius, length, material, radialSegments = 10) {
  const geo = new THREE.CapsuleGeometry(radius, length, 4, radialSegments);
  geo.translate(0, -length / 2 - radius, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  return mesh;
}

// Canvas texture with one or more centred lines of text (tattoo, shirt
// prints). Transparent background unless `bg` is given; `rotate` (radians)
// turns the text around the canvas centre.
function textTexture(
  lines,
  { w: width = 256, h: height = 64, font = '700 30px "Frank Ruhl Libre", serif', color = '#141414', bg = null, rotate = 0 } = {},
) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, width, height);
  } else {
    g.clearRect(0, 0, width, height);
  }
  g.fillStyle = color;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (rotate) {
    g.translate(width / 2, height / 2);
    g.rotate(rotate);
    g.translate(-width / 2, -height / 2);
  }
  // Lines are spread evenly over the canvas height.
  lines.forEach((line, lineIndex) => g.fillText(line, width / 2, (height / (lines.length + 1)) * (lineIndex + 1)));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the head group (origin at the head centre, facing +Z): skull, photo
 * face, ears, hair and glasses temples.
 *
 * The head is one sphere split into two longitude wedges: a 2.4 rad wide
 * front wedge carrying the face photo and the remaining back part in plain
 * skin colour. Both are squashed by the same non-uniform scale.
 */
function buildHead(def, faceTex) {
  const headR = 0.118;
  const headGroup = new THREE.Group();
  const skinMat = mat(def.skin, 0.66);
  // Back and sides of the head (everything except the face wedge around +Z).
  const skull = new THREE.Mesh(new THREE.SphereGeometry(headR, 28, 20, Math.PI / 2 + 1.2, Math.PI * 2 - 2.4, 0, Math.PI), skinMat);
  skull.scale.set(0.9, 1.1, 0.98);
  skull.castShadow = true;
  headGroup.add(skull);
  // Face wedge. Its UVs are replaced by a planar projection along Z so the
  // photo is not stretched by the sphere's default mapping; the photo's
  // centre line is u = 0.5 and its eye-ish level v = 0.62.
  const faceGeo = new THREE.SphereGeometry(headR, 40, 34, Math.PI / 2 - 1.2, 2.4, 0, Math.PI);
  const facePos = faceGeo.attributes.position;
  const faceUv = faceGeo.attributes.uv;
  for (let i = 0; i < facePos.count; i++) {
    const x = facePos.getX(i);
    const y = facePos.getY(i);
    faceUv.setXY(i, 0.5 + x / (headR * 2.6), 0.62 + (y - headR * 0.08) / (headR * 2.19));
  }
  faceUv.needsUpdate = true;
  const faceMesh = new THREE.Mesh(
    faceGeo,
    new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.66,
    }),
  );
  faceMesh.scale.copy(skull.scale);
  headGroup.add(faceMesh);
  headGroup.userData.faceMat = faceMesh.material;
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), skinMat);
    ear.scale.set(0.45, 1, 0.8);
    ear.position.set(side * headR * 0.92, -0.005, -0.005);
    headGroup.add(ear);
  }

  // --- Hair ---------------------------------------------------------------
  // Positions below use spherical coordinates on the head: `polar` is the
  // angle down from the crown, `azimuth` the angle around Y measured from the
  // front (+Z). The seed only depends on the id length, so the layout is
  // stable between runs.
  const hairMat = mat(def.hair, 0.95);
  const rand = rng(def.id.length * 97 + 3);
  const hairGroup = new THREE.Group();
  if (def.hairStyle === 'straight') {
    // Smooth cap on top, a band around the back, and a fringe of small
    // tilted boxes along the hairline above the forehead.
    const topCap = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.04, 26, 12, 0, Math.PI * 2, 0, 0.95), hairMat);
    topCap.scale.copy(skull.scale);
    topCap.position.y = 0.006;
    hairGroup.add(topCap);
    const backCap = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.035, 24, 10, Math.PI / 2 + 1.3, Math.PI * 2 - 2.6, 0.9, 1.05), hairMat);
    backCap.scale.copy(skull.scale);
    hairGroup.add(backCap);
    for (let i = 0; i < 11; i++) {
      const azimuth = -0.75 + (1.5 / 10) * i;
      // The hairline dips slightly towards the temples.
      const polar = 0.88 + Math.abs(azimuth) * 0.12;
      const shellR = headR * 1.05;
      const fringeLock = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.045, 0.01), hairMat);
      fringeLock.position.set(
        Math.sin(polar) * Math.sin(azimuth) * shellR * 0.9,
        Math.cos(polar) * shellR * 1.1 + 0.002,
        Math.sin(polar) * Math.cos(azimuth) * shellR * 0.98,
      );
      fringeLock.rotation.set(0.55, azimuth, (i - 5) * 0.07);
      hairGroup.add(fringeLock);
    }
  } else {
    // 'curly' (any other value) and 'curlyFade': a base cap plus a cloud of small
    // icosahedron curls. The fade variant is shorter on top, has fewer curls
    // and its side band is tinted halfway towards the skin colour.
    const isFade = def.hairStyle === 'curlyFade';
    const capPolar = isFade ? 0.82 : 0.98;
    const topCap = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.03, 24, 10, 0, Math.PI * 2, 0, capPolar), hairMat);
    topCap.scale.copy(skull.scale);
    topCap.position.y = 0.004;
    hairGroup.add(topCap);
    const sideBand = new THREE.Mesh(
      new THREE.SphereGeometry(headR * 1.02, 22, 10, Math.PI / 2 + 1.3, Math.PI * 2 - 2.6, capPolar - 0.05, isFade ? 0.75 : 1),
      isFade ? mat(new THREE.Color(def.hair).lerp(new THREE.Color(def.skin), 0.45).getStyle(), 1) : hairMat,
    );
    sideBand.scale.copy(skull.scale);
    hairGroup.add(sideBand);
    const curlCount = isFade ? 120 : 210;
    const curlGeo = new THREE.IcosahedronGeometry(0.019, 1);
    // Base colour plus a lighter and a darker shade for variation.
    const curlMats = [
      hairMat,
      mat(new THREE.Color(def.hair).multiplyScalar(1.6).getStyle(), 0.95),
      mat(new THREE.Color(def.hair).multiplyScalar(0.65).getStyle(), 0.95),
    ];
    const maxPolar = isFade ? 0.85 : 1.25;
    for (let i = 0; i < curlCount; i++) {
      // Uniform-by-area sample on the spherical cap [0, maxPolar].
      const polar = Math.acos(1 - rand() * (1 - Math.cos(maxPolar)));
      const azimuth = rand.range(0, Math.PI * 2);
      // 1 = straight ahead, -1 = back of the head.
      const frontness = Math.cos(azimuth);
      // Keep the forehead and face clear of curls.
      if ((frontness > 0.3 && polar > 0.6) || (frontness > -0.1 && polar > 0.95)) {
        continue;
      }
      const shellR = headR * (1.02 + rand.range(0.03, 0.17) * (isFade ? 0.8 : 1));
      const curl = new THREE.Mesh(curlGeo, rand.pick(curlMats));
      curl.position.set(
        Math.sin(polar) * Math.sin(azimuth) * shellR * 0.92,
        Math.cos(polar) * shellR * 1.08 + 0.01,
        Math.sin(polar) * frontness * shellR * 0.99,
      );
      curl.scale.setScalar(rand.range(0.85, 1.4));
      curl.rotation.set(rand() * 3, rand() * 3, 0);
      hairGroup.add(curl);
    }
  }
  headGroup.add(hairGroup);
  // Only the temple arms of the glasses are modelled; the lenses and frame
  // front are part of the face photo.
  if (def.glasses) {
    const frameMat = mat('#6d6d72', 0.5, 0.4);
    for (const side of [-1, 1]) {
      const templeArm = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.085), frameMat);
      templeArm.position.set(side * headR * 0.9, 0.012, 0.02);
      headGroup.add(templeArm);
    }
  }
  headGroup.userData.R = headR;
  return headGroup;
}

export class Character {
  /**
   * @param def     cast entry from game/Cast.js (colours, outfit flags, height)
   * @param faceTex face photo texture (cast.faces[id])
   * @param opts    { world?: World used for ground/collision when update() is
   *                  called without one, noPhone?: skip the filming phone prop }
   */
  constructor(def, faceTex, opts = {}) {
    this.def = def;
    this.id = def.id;
    this.root = new THREE.Group();
    this.root.name = 'char-' + def.id;
    // Smoothed horizontal speed (m/s); drives the walk/run cycle.
    this.speed = 0;
    this.yaw = 0;
    // Heading the body turns towards; null leaves root.rotation.y alone.
    this.targetYaw = null;
    this.pose = 'idle';
    // Animation clock, randomised so idle motions are not in sync.
    this.time = Math.random() * 10;
    // Gait cycle phase (radians).
    this.phase = 0;
    // Vector3-like {x, y, z}, a function returning one, or null.
    this.lookTarget = null;
    // While frozen, update() does nothing (the past era is a still image).
    this.frozen = false;
    // Active walk: { points: [{x, z}], i, speed, onDone, noCollide? }.
    this.path = null;
    this.visibleEra = 'all';
    this.world = opts.world || null;
    // Current (damped) joint rotations keyed by joint name, plus `hipY`.
    this.cur = {};
    this.opts = opts;
    this.build(faceTex);
  }

  // Assembles the joint hierarchy and all body / outfit meshes.
  build(faceTex) {
    const def = this.def;
    const height = def.height || 1.78;
    // Only the hip height scales with body height; limb lengths are fixed.
    const heightScale = height / 1.78;
    const skinMat = mat(def.skin, 0.7);
    const shirtMat = mat(def.shirt, def.buttoned ? 0.8 : 0.9);
    const pantsMat = mat(def.pants, 0.9);
    const shoeMat = mat(def.shoes, 0.6);
    // Adds an empty pivot Group (a joint) at an offset inside its parent.
    const addJoint = (parent, x, y, z) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      parent.add(pivot);
      return pivot;
    };
    // Adds a body mesh that casts but does not receive shadows.
    const addMesh = (parent, mesh) => {
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      parent.add(mesh);
      return mesh;
    };

    // --- Torso: hips → spine → chest → neck → head -------------------------
    const hips = (this.hips = addJoint(this.root, 0, heightScale * 0.95, 0));
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.16, 0.2, 14), pantsMat);
    pelvis.scale.set(1, 1, 0.66);
    addMesh(hips, pelvis);
    const spine = (this.spine = addJoint(hips, 0, 0.07, 0));
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(def.tank ? 0.175 : 0.19, 0.165, 0.46, 16), shirtMat);
    torso.scale.set(1, 1, 0.62);
    torso.position.y = 0.21;
    addMesh(spine, torso);
    const chest = (this.chest = addJoint(spine, 0, 0.42, 0));
    // Flattened half sphere closing the top of the torso (bare skin for a
    // tank top, shirt cloth otherwise).
    const shoulderDome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), def.tank ? skinMat : shirtMat);
    shoulderDome.scale.set(1.08, 0.42, 0.66);
    addMesh(chest, shoulderDome);
    if (def.tank) {
      // Tank top: two shoulder straps and a smaller cloth dome over the chest.
      for (const side of [-1, 1]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.24), shirtMat);
        strap.position.set(side * 0.085, 0.075, 0);
        addMesh(chest, strap);
      }
      const tankTop = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), shirtMat);
      tankTop.scale.set(0.82, 0.3, 0.62);
      tankTop.position.y = -0.02;
      addMesh(chest, tankTop);
    }
    const neck = (this.neck = addJoint(chest, 0, 0.06, 0.005));
    addMesh(neck, new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.12, 10), skinMat)).position.y = 0.04;
    const headJoint = (this.head = addJoint(neck, 0, 0.15, 0.014));
    this.headMesh = buildHead(def, faceTex);
    headJoint.add(this.headMesh);

    // --- Arms: shoulder → elbow → hand -------------------------------------
    // arms[0] is the +X (left) arm, arms[1] the -X (right) arm.
    this.arms = [];
    for (const side of [1, -1]) {
      const shoulder = addJoint(chest, side * 0.205, 0.02, 0);
      // A hoodie has full-length sleeves.
      const longSleeve = !!def.hood;
      const sleeveMat = def.tank ? skinMat : shirtMat;
      // Bare upper arm (the comma expression always yields skinMat); the
      // sleeve capsule below covers it unless the character wears a tank top.
      addMesh(shoulder, capsule(0.052, 0.2, (def.tank, skinMat)));
      if (!def.tank) {
        addMesh(shoulder, capsule(0.062, longSleeve ? 0.2 : def.buttoned ? 0.17 : 0.08, sleeveMat));
      }
      const elbow = addJoint(shoulder, 0, -0.3, 0);
      const forearm = capsule(0.045, 0.19, longSleeve ? shirtMat : skinMat);
      addMesh(elbow, forearm);
      if (def.buttoned) {
        // Sleeve cuff wrapped around the elbow (sleeves rolled up).
        const cuff = capsule(0.053, 0.03, shirtMat);
        cuff.position.y = 0.02;
        addMesh(elbow, cuff);
      }
      const hand = addJoint(elbow, 0, -0.27, 0);
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.1, 0.035), skinMat);
      palm.position.y = -0.04;
      addMesh(hand, palm);
      const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.05, 0.022), skinMat);
      thumb.position.set(-side * 0.04, -0.02, 0.015);
      thumb.rotation.z = side * 0.5;
      addMesh(hand, thumb);
      this.arms.push({
        sh: shoulder,
        el: elbow,
        hand,
        side,
        fa: forearm,
      });
    }

    // --- Props and outfit details ------------------------------------------
    if (!this.opts.noPhone) {
      // Phone in the left hand, only shown while standing in the 'film' pose
      // (see animate). The screen and the red REC dot are unlit so they glow.
      const phone = new THREE.Group();
      phone.add(new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.15, 0.009), mat('#111114', 0.35, 0.3)));
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.064, 0.135),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(0.5, 0.58, 0.72),
        }),
      );
      screen.position.z = 0.0047;
      phone.add(screen);
      const recDot = new THREE.Mesh(
        new THREE.CircleGeometry(0.006, 10),
        new THREE.MeshBasicMaterial({
          // HDR red (channel > 1) so the dot reads as a glowing light.
          color: new THREE.Color(3, 0.2, 0.15),
        }),
      );
      recDot.position.set(0.02, 0.055, 0.0049);
      phone.add(recDot);
      phone.position.set(0, -0.11, 0.02);
      phone.rotation.x = -0.2;
      phone.visible = false;
      this.arms[0].hand.add(phone);
      this.phone = phone;
    }
    if (def.tattoo) {
      // Text tattoo running down the right forearm (texture turned 90°).
      const tattooTex = textTexture(['ONE & ONLY GIRL'], {
        w: 512,
        h: 64,
        font: '700 44px "Frank Ruhl Libre", Georgia, serif',
        color: '#151515',
      });
      const tattooMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.035, 0.17),
        new THREE.MeshStandardMaterial({
          map: tattooTex,
          transparent: true,
          roughness: 0.7,
          depthWrite: false,
        }),
      );
      tattooTex.center.set(0.5, 0.5);
      tattooTex.rotation = Math.PI / 2;
      tattooMesh.position.set(0, -0.12, 0.047);
      this.arms[1].el.add(tattooMesh);
    }
    if (def.chain) {
      // Black watch on the left wrist plus a silver necklace with a
      // hexagonal (Star of David) pendant.
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12), mat('#0d0d0d', 0.4));
      watch.position.y = -0.24;
      this.arms[0].el.add(watch);
      const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.004, 6, 24, Math.PI), mat('#d6d6d6', 0.25, 0.9));
      necklace.rotation.x = Math.PI / 2 + 0.5;
      necklace.rotation.z = Math.PI;
      necklace.position.set(0, 0.03, 0.035);
      chest.add(necklace);
      const pendant = new THREE.Mesh(new THREE.CircleGeometry(0.014, 6), mat('#e0e0e0', 0.2, 0.9));
      pendant.position.set(0, -0.06, 0.12);
      chest.add(pendant);
    }
    if (def.hood) {
      // Hoodie: hood bunched behind the neck, a rim in the hood's lining
      // colour (def.hood) and two white drawstrings on the chest.
      const hoodBack = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(def.shirt, 0.95));
      hoodBack.scale.set(1.1, 0.7, 0.75);
      hoodBack.rotation.x = -1.9;
      hoodBack.position.set(0, 0.04, -0.1);
      chest.add(hoodBack);
      const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 6, 18, Math.PI * 1.25), mat(def.hood, 0.9));
      hoodRim.rotation.x = Math.PI / 2;
      hoodRim.rotation.z = Math.PI * 0.875 + Math.PI;
      hoodRim.position.set(0, 0.07, -0.01);
      chest.add(hoodRim);
      for (const side of [-1, 1]) {
        const drawstring = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 4), mat('#f2f2f2', 0.9));
        drawstring.position.set(side * 0.04, -0.08, 0.125);
        chest.add(drawstring);
      }
    }
    if (def.buttoned) {
      // Button-up shirt: open collar ring and a patch of skin showing at
      // the neckline.
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 14, Math.PI * 1.5), shirtMat);
      collar.rotation.x = Math.PI / 2;
      collar.rotation.z = Math.PI * 0.25 + Math.PI / 2;
      collar.position.set(0, 0.075, 0.01);
      chest.add(collar);
      const collarGap = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.1), skinMat);
      collarGap.position.set(0, 0, 0.122);
      chest.add(collarGap);
    }
    if (def.shirtPrint) {
      // Chest print: the orange 'FUME' wordmark, or (any other value, e.g.
      // 'pocket') a small light logo on the opposite side of the chest.
      const printTex =
        def.shirtPrint === 'fume'
          ? textTexture(['FUME'], {
              w: 256,
              h: 96,
              font: '900 64px Impact, "Arial Black", sans-serif',
              color: '#e8752a',
            })
          : textTexture(['⌒⌒⌒'], {
              w: 128,
              h: 128,
              font: '400 40px sans-serif',
              color: '#e9e9e9',
            });
      const printMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(def.shirtPrint === 'fume' ? 0.11 : 0.07, def.shirtPrint === 'fume' ? 0.04 : 0.07),
        new THREE.MeshStandardMaterial({
          map: printTex,
          transparent: true,
          roughness: 0.9,
          depthWrite: false,
        }),
      );
      printMesh.position.set(def.shirtPrint === 'fume' ? 0.07 : -0.07, -0.08, 0.12);
      chest.add(printMesh);
    }

    // --- Legs: thigh (hip joint) → knee → ankle -----------------------------
    // legs[0] is the +X (left) leg, legs[1] the -X (right) leg.
    this.legs = [];
    for (const side of [1, -1]) {
      const thigh = addJoint(hips, side * 0.095, -0.05, 0);
      addMesh(thigh, capsule(0.078, 0.33, pantsMat));
      const knee = addJoint(thigh, 0, -0.46, 0);
      addMesh(knee, capsule(0.062, 0.32, def.shorts ? skinMat : pantsMat));
      if (def.shorts) {
        const shortsHem = capsule(0.08, 0.02, pantsMat);
        shortsHem.position.y = 0.06;
        addMesh(knee, shortsHem);
      }
      const ankle = addJoint(knee, 0, -0.44, 0);
      // Socks are only visible with shorts, or when they are the patterned
      // 'kitty' pair.
      const sockTex = def.socks === 'kitty' ? this.kittySock() : null;
      const sock = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.05, 0.12, 10),
        sockTex
          ? new THREE.MeshStandardMaterial({
              map: sockTex,
              roughness: 0.9,
            })
          : mat(def.socks || '#ffffff', 0.9),
      );
      sock.position.y = 0.055;
      if (def.shorts || def.socks === 'kitty') {
        addMesh(ankle, sock);
      }
      // Shoe upper pointing towards +Z, a light sole, and a white side
      // stripe on black shoes.
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.075, 0.27), shoeMat);
      shoe.position.set(0, -0.03, 0.06);
      addMesh(ankle, shoe);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.025, 0.28), mat(def.shoes === '#111111' ? '#f0f0f0' : '#dcdcdc', 0.8));
      sole.position.set(0, -0.07, 0.06);
      addMesh(ankle, sole);
      if (def.shoes === '#111111') {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.02, 0.15), mat('#f0f0f0', 0.7));
        stripe.position.set(0, -0.02, 0.07);
        addMesh(ankle, stripe);
      }
      this.legs.push({
        th: thigh,
        kn: knee,
        an: ankle,
        side,
      });
    }
    this.root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
      }
    });
    this.height = height;
  }

  // 64x64 sock texture: white with a teal band and a row of pink dots.
  kittySock() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const g = canvas.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#5fd0c9';
    g.fillRect(0, 24, 64, 16);
    g.fillStyle = '#ff7eb6';
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(8 + i * 16, 12, 4, 0, Math.PI * 2);
      g.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // World position of the feet.
  setPosition(x, y, z) {
    this.root.position.set(x, y, z);
  }
  get position() {
    return this.root.position;
  }

  // Turn towards `yaw` (smoothly in update(), or immediately with `snap`).
  face(yaw, snap = false) {
    this.targetYaw = yaw;
    if (snap) {
      this.yaw = yaw;
      this.root.rotation.y = yaw;
    }
  }
  // Turn towards the world point (x, z).
  faceTowards(x, z, snap = false) {
    this.face(Math.atan2(x - this.root.position.x, z - this.root.position.z), snap);
  }
  // Head/neck look-at target: a {x, y, z} point, a function returning one
  // (re-evaluated every frame), or null to release the head.
  lookAt(target) {
    this.lookTarget = target;
  }

  /**
   * Walk through `points` (each [x, z] or {x, z}, world coords) at `speed`
   * m/s; `onDone` fires once after the last waypoint is reached. Replaces any
   * walk in progress. Callers may set `this.path.noCollide = true` afterwards
   * to skip collision resolution for this walk.
   */
  walkPath(points, speed = 1.4, onDone = null) {
    this.path = {
      points: points.map((point) =>
        Array.isArray(point)
          ? {
              x: point[0],
              z: point[1],
            }
          : point,
      ),
      i: 0,
      speed,
      onDone,
    };
  }
  stop() {
    this.path = null;
    this.speed = 0;
  }
  // Standing pose used whenever the character is not walking (see animate).
  setPose(pose) {
    this.pose = pose;
  }

  /**
   * Per-frame step: follow the walk path, stick to the ground, turn towards
   * targetYaw and animate. `world` defaults to the one given at construction;
   * without a world there is no collision or ground snapping.
   */
  update(dt, world) {
    if (this.frozen) {
      return;
    }
    this.time += dt;
    world = world || this.world;
    let targetSpeed = 0;
    if (this.path) {
      const path = this.path;
      const waypoint = path.points[path.i];
      const pos = this.root.position;
      const dx = waypoint.x - pos.x;
      const dz = waypoint.z - pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) {
        // Waypoint reached (within 35 cm): advance, or finish the walk.
        path.i++;
        if (path.i >= path.points.length) {
          const onDone = path.onDone;
          // Clear the path first so onDone may start a new walk.
          this.path = null;
          this.speed = 0;
          if (onDone) {
            onDone();
          }
        }
      } else {
        const walkSpeed = path.speed;
        const step = Math.min(dist, walkSpeed * dt);
        let nextX = pos.x + (dx / dist) * step;
        let nextZ = pos.z + (dz / dist) * step;
        if (world && !path.noCollide) {
          // Push a 0.28 m radius body, spanning shin to head height, out of
          // any colliders (2 solver iterations).
          const feetY = pos.y;
          const resolved = world.colliders.resolve(nextX, nextZ, 0.28, feetY + 0.45, feetY + 1.7, 2);
          nextX = resolved.x;
          nextZ = resolved.z;
        }
        pos.x = nextX;
        pos.z = nextZ;
        this.targetYaw = Math.atan2(dx, dz);
        targetSpeed = walkSpeed;
      }
    }
    this.speed = damp(this.speed, targetSpeed, 8, dt);
    if (world && !this.noGround) {
      // Follow terrain / floors, probing from 0.3 m above the feet.
      const groundY = world.groundAt(this.root.position.x, this.root.position.z, this.root.position.y + 0.3, 0.25);
      this.root.position.y = damp(this.root.position.y, groundY, 18, dt);
    }
    if (this.targetYaw !== null) {
      this.yaw = dampAngle(this.yaw, this.targetYaw, 8, dt);
      this.root.rotation.y = this.yaw;
    }
    this.animate(dt);
  }

  /**
   * Procedural animation. Builds a table of target Euler rotations
   * [x, y, z] per joint, then damps every joint towards its target.
   *
   * Joint keys: hips, spine, chest, neck, head, sh0/sh1 (shoulders),
   * el0/el1 (elbows), th0/th1 (thighs), kn0/kn1 (knees), an0/an1 (ankles);
   * suffix 0 = left (+X) limb, 1 = right. ha0/ha1 (hands) get targets but
   * are never applied.
   *
   * Uses this.time and this.speed but does not advance time itself (update()
   * does; callers that drive animate() directly must do it themselves).
   */
  animate(dt) {
    const time = this.time;
    const speed = this.speed;
    const targets = {};
    const setRot = (joint, rx = 0, ry = 0, rz = 0) => {
      targets[joint] = [rx, ry, rz];
    };
    for (const joint of [
      'hips',
      'spine',
      'chest',
      'neck',
      'head',
      'sh0',
      'sh1',
      'el0',
      'el1',
      'th0',
      'th1',
      'kn0',
      'kn1',
      'an0',
      'an1',
      'ha0',
      'ha1',
    ]) {
      setRot(joint);
    }
    // Height of the hip joint above the root; poses lower or replace it.
    let hipY = (this.height / 1.78) * 0.95;
    // Neutral stance: slow breathing, arms slightly away from the body.
    const breath = Math.sin(time * 1.6) * 0.02;
    setRot('chest', breath, 0, 0);
    setRot('sh0', 0.05, 0, 0.12);
    setRot('sh1', 0.05, 0, -0.12);
    setRot('el0', -0.15);
    setRot('el1', -0.15);
    if (speed > 0.15) {
      // --- Locomotion (overrides the pose while moving) ---------------------
      // runBlend: 0 = walk (up to 2.2 m/s) … 1 = full run (4.7 m/s and above).
      const runBlend = clamp((speed - 2.2) / 2.5, 0, 1);
      // Metres per step; the phase advances by π for every step travelled so
      // the feet roughly keep pace with the ground.
      const stepLen = 1.35 + runBlend * 0.9;
      this.phase += (speed / stepLen) * Math.PI * 2 * dt * 0.5;
      const phase = this.phase;
      const legSwing = 0.45 + runBlend * 0.45;
      setRot('th0', Math.sin(phase) * legSwing, 0, 0);
      setRot('th1', -Math.sin(phase) * legSwing, 0, 0);
      setRot('kn0', Math.max(0, -Math.cos(phase)) * (0.7 + runBlend * 0.8) + 0.1, 0, 0);
      setRot('kn1', Math.max(0, Math.cos(phase)) * (0.7 + runBlend * 0.8) + 0.1, 0, 0);
      setRot('an0', Math.max(0, Math.sin(phase)) * 0.2);
      setRot('an1', Math.max(0, -Math.sin(phase)) * 0.2);
      // Arms counter-swing against the leg on the same side and bend more
      // when running.
      setRot('sh0', -Math.sin(phase) * (0.35 + runBlend * 0.6), 0, 0.12);
      setRot('sh1', Math.sin(phase) * (0.35 + runBlend * 0.6), 0, -0.12);
      setRot('el0', -0.25 - runBlend * 1.1);
      setRot('el1', -0.25 - runBlend * 1.1);
      // Forward lean plus a little torso twist; hips bob twice per cycle.
      setRot('spine', 0.04 + runBlend * 0.18, Math.sin(phase) * 0.06, 0);
      hipY += Math.abs(Math.cos(phase)) * (0.03 + runBlend * 0.04) - 0.02;
    } else {
      // --- Standing poses ---------------------------------------------------
      const pose = this.pose;
      if (pose === 'sit') {
        // Seated, hands resting on the lap.
        hipY = 0.5;
        setRot('th0', -1.45, 0, 0.05);
        setRot('th1', -1.45, 0, -0.05);
        setRot('kn0', 1.45);
        setRot('kn1', 1.45);
        setRot('sh0', -0.35, 0, 0.1);
        setRot('sh1', -0.35, 0, -0.1);
        setRot('el0', -0.9);
        setRot('el1', -0.9);
        setRot('spine', 0.18 + breath);
      } else if (pose === 'sitTalk') {
        // Seated and chatting: left hand gestures, head nods and turns.
        hipY = 0.5;
        setRot('th0', -1.45, 0, 0.12);
        setRot('th1', -1.45, 0, -0.12);
        setRot('kn0', 1.45);
        setRot('kn1', 1.45);
        setRot('spine', 0.25 + breath, 0, 0);
        setRot('sh0', -0.6 + Math.sin(time * 2.1) * 0.15, 0, 0.2);
        setRot('sh1', -0.5, 0, -0.15);
        setRot('el0', -1.2 + Math.sin(time * 2.7) * 0.2);
        setRot('el1', -1);
        setRot('head', 0.05 + Math.sin(time * 1.7) * 0.06, Math.sin(time * 0.9) * 0.15, 0);
      } else if (pose === 'talk') {
        // Standing conversation with a gesturing left hand.
        setRot('sh0', -0.25 + Math.sin(time * 2.3) * 0.25, 0, 0.25);
        setRot('el0', -0.9 + Math.sin(time * 3.1) * 0.3);
        setRot('sh1', 0.05, 0, -0.15);
        setRot('head', Math.sin(time * 1.9) * 0.06, Math.sin(time * 1.1) * 0.12, 0);
      } else if (pose === 'dance') {
        // Party dance: arms pumping overhead, bouncing on alternating legs.
        const beat = time * 7.5;
        hipY += Math.abs(Math.sin(beat)) * 0.06 - 0.04;
        setRot('hips', 0, Math.sin(beat * 0.5) * 0.25, Math.sin(beat) * 0.05);
        setRot('sh0', -2.4 + Math.sin(beat) * 0.4, 0, 0.3);
        setRot('sh1', -2.4 - Math.sin(beat) * 0.4, 0, -0.3);
        setRot('el0', -0.5 + Math.sin(beat + 1) * 0.4);
        setRot('el1', -0.5 - Math.sin(beat + 1) * 0.4);
        setRot('head', Math.sin(beat) * 0.15, 0, Math.sin(beat * 0.5) * 0.1);
        // th0/th1 are assigned twice; the second (knee-lifting, negative)
        // pair is the one that takes effect.
        setRot('th0', Math.max(0, Math.sin(beat)) * 0.3);
        setRot('th1', Math.max(0, -Math.sin(beat)) * 0.3);
        setRot('th0', -Math.max(0, Math.sin(beat)) * 0.3);
        setRot('th1', -Math.max(0, -Math.sin(beat)) * 0.3);
        setRot('kn0', Math.max(0, Math.sin(beat)) * 0.5);
        setRot('kn1', Math.max(0, -Math.sin(beat)) * 0.5);
      } else if (pose === 'scared') {
        // Cowering: half squat, hands up by the head, trembling.
        hipY -= 0.25;
        setRot('spine', 0.5);
        setRot('th0', -0.7);
        setRot('th1', -0.7);
        setRot('kn0', 1.2);
        setRot('kn1', 1.2);
        setRot('an0', -0.4);
        setRot('an1', -0.4);
        setRot('sh0', -2.2, 0, 0.6);
        setRot('sh1', -2.2, 0, -0.6);
        setRot('el0', -2);
        setRot('el1', -2);
        setRot('head', 0.4 + Math.sin(time * 20) * 0.02);
      } else if (pose === 'crouch') {
        hipY -= 0.4;
        setRot('spine', 0.35);
        setRot('th0', -1.3);
        setRot('th1', -1.1);
        setRot('kn0', 2.1);
        setRot('kn1', 1.9);
        setRot('an0', -0.6);
        setRot('an1', -0.6);
        setRot('sh0', -0.8, 0, 0.1);
        setRot('sh1', -0.6, 0, -0.1);
        setRot('el0', -0.8);
        setRot('el1', -0.8);
      } else if (pose === 'sleep') {
        // Slumped asleep in a seat, leaning back with the head tipped aside.
        hipY = 0.5;
        setRot('th0', -1.2, 0, 0.1);
        setRot('th1', -1, 0, -0.1);
        setRot('kn0', 0.9);
        setRot('kn1', 0.7);
        setRot('spine', -0.35);
        setRot('head', -0.25, 0.4, 0.35);
        setRot('sh0', 0.2, 0, 0.35);
        setRot('sh1', 0.2, 0, -0.35);
        setRot('el0', -1.3);
        setRot('el1', -1.3);
      } else if (pose === 'push') {
        // Both arms straight out, legs braced.
        setRot('spine', 0.25);
        setRot('sh0', -1.5, 0, 0.1);
        setRot('sh1', -1.5, 0, -0.1);
        setRot('el0', -0.15);
        setRot('el1', -0.15);
        setRot('th0', 0.4);
        setRot('th1', -0.3);
        setRot('kn1', 0.3);
      } else if (pose === 'angry') {
        // Arguing: agitated arm jabs and head shakes.
        setRot('spine', 0.12 + Math.sin(time * 6) * 0.03);
        setRot('sh0', -0.4 + Math.sin(time * 5) * 0.4, 0, 0.35);
        setRot('el0', -1.4);
        setRot('sh1', -0.3 - Math.sin(time * 4) * 0.3, 0, -0.35);
        setRot('el1', -1.2);
        setRot('head', 0.1 + Math.sin(time * 6) * 0.05, Math.sin(time * 2) * 0.1, 0);
      } else if (pose === 'film') {
        // Holding the phone up in the left hand to film.
        setRot('sh0', -1.35, 0.25, 0.25);
        setRot('el0', -1.2);
        setRot('sh1', -0.4, 0, -0.2);
        setRot('el1', -1.2);
        setRot('head', 0.08, 0.1, 0);
      } else if (pose === 'cut') {
        // Working with both hands raised in front (e.g. a haircut), head
        // bowed.
        setRot('spine', 0.25);
        setRot('sh0', -1.25 + Math.sin(time * 3) * 0.15, 0.2, 0.15);
        setRot('el0', -1.3 + Math.sin(time * 6) * 0.2);
        setRot('sh1', -1.1, -0.2, -0.15);
        setRot('el1', -1);
        setRot('head', 0.35, 0, 0);
      } else if (pose === 'peek') {
        // Leaning sideways to peek around a corner.
        setRot('spine', 0.1, 0, 0.25);
        setRot('neck', 0, 0, 0.2);
        setRot('head', 0, 0.2, 0.15);
        setRot('sh1', -0.3, 0, -0.1);
        setRot('el1', -1.8);
      } else if (pose === 'wave') {
        setRot('sh0', -2.7, 0, 0.3);
        setRot('el0', -0.4 + Math.sin(time * 9) * 0.35);
      } else if (pose === 'bar') {
        // Tending the bar: forearms forward over the counter, scanning the room.
        setRot('spine', 0.15);
        setRot('sh0', -0.7, 0, 0.1);
        setRot('sh1', -0.7, 0, -0.1);
        setRot('el0', -0.6);
        setRot('el1', -0.6);
        setRot('head', 0.1 + Math.sin(time * 1.3) * 0.05, Math.sin(time * 0.7) * 0.25, 0);
      } else if (pose === 'lean') {
        // Leaning casually: hips shifted sideways, right forearm bent up.
        setRot('hips', 0, 0, 0.06);
        setRot('th0', 0.1, 0, 0.08);
        setRot('kn0', -0.15);
        setRot('sh0', 0.1, 0, 0.3);
        setRot('sh1', -0.25, 0, -0.25);
        setRot('el1', -1.6);
      } else if (pose === 'pant') {
        // Out of breath: bent far forward, arms hanging, head lifted.
        hipY -= 0.08;
        setRot('spine', 0.75 + Math.sin(time * 7) * 0.04);
        setRot('th0', -0.35);
        setRot('th1', -0.35);
        setRot('kn0', 0.45);
        setRot('kn1', 0.45);
        setRot('sh0', -0.9, 0, 0.15);
        setRot('sh1', -0.9, 0, -0.15);
        setRot('el0', -0.2);
        setRot('el1', -0.2);
        setRot('head', -0.5);
      } else if (pose === 'hold') {
        // Holding something in both hands in front and looking down at it.
        setRot('sh0', -0.9, 0, 0.1);
        setRot('el0', -0.9);
        setRot('sh1', -0.9, 0, -0.1);
        setRot('el1', -0.9);
        setRot('head', 0.3);
      } else if (pose === 'lie') {
        // Lying flat on the back: the whole body is tipped over at the hips.
        hipY = 0.16;
        setRot('hips', -Math.PI / 2, 0, 0);
        setRot('sh0', 0.2, 0, 0.3);
        setRot('sh1', 0.2, 0, -0.3);
      } else {
        // 'idle' and any unknown pose: gentle sway and looking around.
        setRot('hips', 0, Math.sin(time * 0.4) * 0.05, Math.sin(time * 0.6) * 0.02);
        setRot('head', Math.sin(time * 0.5) * 0.04, Math.sin(time * 0.33) * 0.15, 0);
      }
    }
    if (this.phone) {
      this.phone.visible = this.pose === 'film' && speed <= 0.15;
    }
    // Look-at overrides whatever the pose wanted for head and neck. Yaw is
    // relative to the body and limited to ±1.1 rad, pitch (measured from an
    // assumed eye height of 1.6 m above the feet) to ±0.6 rad; the turn is
    // split 70 % head / 30 % neck.
    const look = typeof this.lookTarget == 'function' ? this.lookTarget() : this.lookTarget;
    if (look) {
      const pos = this.root.position;
      const dx = look.x - pos.x;
      const dz = look.z - pos.z;
      let headYaw = wrapAngle(Math.atan2(dx, dz) - this.yaw);
      headYaw = clamp(headYaw, -1.1, 1.1);
      const dy = look.y - (pos.y + 1.6);
      const headPitch = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.6, 0.6);
      targets.head = [headPitch * 0.7, headYaw * 0.7, 0];
      targets.neck = [headPitch * 0.3, headYaw * 0.3, 0];
    }
    // Exponentially damp each joint's Euler angles towards its target, which
    // is what blends poses and smooths the walk cycle.
    const applyJoint = (joint, node) => {
      const goal = targets[joint];
      const current = (this.cur[joint] ||= [0, 0, 0]);
      for (let axis = 0; axis < 3; axis++) {
        current[axis] = damp(current[axis], goal[axis], 12, dt);
      }
      node.rotation.set(current[0], current[1], current[2]);
    };
    applyJoint('hips', this.hips);
    applyJoint('spine', this.spine);
    applyJoint('chest', this.chest);
    applyJoint('neck', this.neck);
    applyJoint('head', this.head);
    const arms = this.arms;
    const legs = this.legs;
    applyJoint('sh0', arms[0].sh);
    applyJoint('sh1', arms[1].sh);
    applyJoint('el0', arms[0].el);
    applyJoint('el1', arms[1].el);
    applyJoint('th0', legs[0].th);
    applyJoint('th1', legs[1].th);
    applyJoint('kn0', legs[0].kn);
    applyJoint('kn1', legs[1].kn);
    applyJoint('an0', legs[0].an);
    applyJoint('an1', legs[1].an);
    // Hip height is damped too (starting at the target on the first frame).
    this.cur.hipY = damp(this.cur.hipY ?? hipY, hipY, 12, dt);
    this.hips.position.y = this.cur.hipY;
  }

  // World position of a hand joint (0 = left, 1 = right), written into `out`.
  handWorld(armIndex = 0, out = new THREE.Vector3()) {
    return this.arms[armIndex].hand.getWorldPosition(out);
  }
  // World position of the head joint (base of the skull), written into `out`.
  headWorld(out = new THREE.Vector3()) {
    return this.head.getWorldPosition(out);
  }
  setVisible(visible) {
    this.root.visible = visible;
  }

  // "Echo" look for the memory figures of the past: every mesh gets a private
  // clone of its material with a faint warm emissive glow. Passing false
  // restores the original (shared) materials.
  setEcho(enabled) {
    this.root.traverse((obj) => {
      if (obj.isMesh) {
        if (enabled) {
          obj.userData.origMat ||= obj.material;
          const echoMat = obj.userData.origMat.clone();
          if (echoMat.isMeshStandardMaterial) {
            echoMat.emissive = new THREE.Color(0x3a2a18);
            echoMat.emissiveIntensity = 0.35;
          }
          obj.material = echoMat;
        } else if (obj.userData.origMat) {
          obj.material = obj.userData.origMat;
        }
      }
    });
  }
}
