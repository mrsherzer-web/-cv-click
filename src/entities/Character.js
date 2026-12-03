/**
 * Procedural jointed human used for the whole cast (the four friends, the
 * player's third-person body and the frozen "echo" figures of the past).
 *
 * A Character is a hierarchy of joints (hips → spine → chest → neck → head,
 * two arms, two legs). The joints are THREE.Bone objects and double as the
 * skeleton of one skinned body mesh; the head and the hair are rigid meshes
 * on the head joint. All the geometry comes from CharacterMesh.js, which
 * shares the rig layout (joint offsets) with this file. The outfit is driven
 * by the cast definition (`def`, see game/Cast.js) and the face is a photo
 * texture projected onto the front of the head.
 *
 * There is no clip animation: every frame `animate()` writes a target Euler
 * rotation per joint from the current pose / gait and damps the joints
 * towards it; the skin simply follows the bones.
 *
 * Conventions
 *  - Units are metres and radians. The root origin is at the feet.
 *  - The model faces local +Z, so yaw = atan2(dx, dz) and +X is the
 *    character's LEFT. Index 0 of `arms` / `legs` is the +X (left) limb,
 *    index 1 the -X (right) limb.
 *  - Limbs hang along -Y. A negative rotation.x swings a limb forward, a
 *    positive one backward (knees bend with positive x).
 *  - `arms[i].hand` is the wrist joint. It keeps the orientation of the
 *    forearm (props are parented to it and sit at its +Z side); the hand
 *    itself is skinned to its child `arms[i].palm`, which turns the palm
 *    towards a prop or opens it for a wave.
 */
import * as THREE from 'three';
import { damp, dampAngle, clamp, wrapAngle } from '../core/utils.js';
import { BONE, rigLayout, buildBody, buildHeadGeometry, buildHairGeometry, bodyMaterials, sockMaterial, hairMaterial, faceMaterial, echoMaterial } from './CharacterMesh.js';

// Extra turn of the palm about the forearm when it is shown open (waving,
// pushing): rotation.y of the left palm joint, the right one is mirrored.
// Kept moderate, because a twist is blended linearly along the forearm.
const PALM_OPEN = -1;

// Canvas texture with one or more centred lines of text (tattoo, shirt
// prints). Transparent background unless `bg` is given.
function textTexture(lines, { w: width = 256, h: height = 64, font = '700 30px "Frank Ruhl Libre", serif', color = '#141414', bg = null } = {}) {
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
  // Lines are spread evenly over the canvas height.
  lines.forEach((line, lineIndex) => g.fillText(line, width / 2, (height / (lines.length + 1)) * (lineIndex + 1)));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Materials of the printed details (tattoo, chest prints), shared by every
// character that wears them. They sit a hair above the skin / cloth, so they
// are alpha blended without writing depth.
const decalCache = new Map();
function decalMaterial(kind) {
  if (!decalCache.has(kind)) {
    const map =
      kind === 'tattoo'
        ? textTexture(['ONE & ONLY GIRL'], { w: 512, h: 64, font: '700 44px "Frank Ruhl Libre", Georgia, serif', color: '#151515' })
        : kind === 'fume'
          ? textTexture(['FUME'], { w: 256, h: 96, font: '900 64px Impact, "Arial Black", sans-serif', color: '#e8752a' })
          : textTexture(['⌒⌒⌒'], { w: 128, h: 128, font: '400 40px sans-serif', color: '#e9e9e9' });
    decalCache.set(kind, new THREE.MeshStandardMaterial({ map, transparent: true, roughness: kind === 'tattoo' ? 0.7 : 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  }
  return decalCache.get(kind);
}

// Geometry and materials of the filming phone, shared by all characters.
let phoneParts = null;
function buildPhone() {
  phoneParts ||= {
    body: new THREE.BoxGeometry(0.072, 0.15, 0.009),
    bodyMat: new THREE.MeshStandardMaterial({ color: '#111114', roughness: 0.35, metalness: 0.3 }),
    screen: new THREE.PlaneGeometry(0.064, 0.135),
    screenMat: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.58, 0.72) }),
    dot: new THREE.CircleGeometry(0.006, 10),
    // HDR red (channel > 1) so the dot reads as a glowing light.
    dotMat: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.2, 0.15) }),
  };
  const phone = new THREE.Group();
  const body = new THREE.Mesh(phoneParts.body, phoneParts.bodyMat);
  body.castShadow = true;
  phone.add(body);
  // The screen and the red REC dot are unlit so they glow.
  const screen = new THREE.Mesh(phoneParts.screen, phoneParts.screenMat);
  screen.position.z = 0.0047;
  phone.add(screen);
  const recDot = new THREE.Mesh(phoneParts.dot, phoneParts.dotMat);
  recDot.position.set(0.02, 0.055, 0.0049);
  phone.add(recDot);
  return phone;
}

export class Character {
  /**
   * @param def     cast entry from game/Cast.js (colours, outfit flags, height)
   * @param faceTex face photo texture (cast.faces[id]); a canvas texture means
   *                the photos are missing and Cast.js drew a stand-in face
   * @param opts    { world?: World used for ground/collision when update() is
   *                  called without one (its quality tier also picks the mesh
   *                  detail), noPhone?: skip the filming phone prop,
   *                  fallbackFace?: override the stand-in face detection }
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

  // Assembles the joint hierarchy (the skeleton) and the meshes skinned or
  // attached to it.
  build(faceTex) {
    const def = this.def;
    const opts = this.opts;
    // Joint offsets; the body mesh is modelled around the same layout.
    const rig = (this.rig = rigLayout(def));
    // The low tier gets lighter meshes (there can be ten characters alive).
    const low = (opts.world ? opts.world.qualityName : opts.quality) === 'low';
    // Without photos the face texture is the canvas drawing of Cast.js, whose
    // features sit elsewhere in the image.
    const fallbackFace = opts.fallbackFace ?? !!(faceTex && faceTex.isCanvasTexture);

    // Joints are bones, listed in the order the skin weights refer to them.
    const bones = new Array(BONE.count);
    const addJoint = (parent, index, x, y, z) => {
      const bone = new THREE.Bone();
      bone.position.set(x, y, z);
      parent.add(bone);
      bones[index] = bone;
      return bone;
    };

    // --- Torso: hips → spine → chest → neck → head -------------------------
    const hips = (this.hips = addJoint(this.root, BONE.hips, 0, rig.hipY, 0));
    const spine = (this.spine = addJoint(hips, BONE.spine, 0, rig.spineY, 0));
    const chest = (this.chest = addJoint(spine, BONE.chest, 0, rig.chestY, 0));
    const neck = (this.neck = addJoint(chest, BONE.neck, ...rig.neck));
    const headJoint = (this.head = addJoint(neck, BONE.head, ...rig.head));
    // Helper bone in front of the ribs: sliding it forward swells the chest.
    this.breath = addJoint(spine, BONE.breath, ...rig.breath);

    // --- Arms: shoulder → elbow → wrist → palm -----------------------------
    // arms[0] is the +X (left) arm, arms[1] the -X (right) arm.
    this.arms = [];
    [1, -1].forEach((side, i) => {
      const shoulder = addJoint(chest, BONE.sh[i], side * rig.shoulderX, rig.shoulderY, 0);
      const elbow = addJoint(shoulder, BONE.el[i], 0, -rig.upperArm, 0);
      const hand = addJoint(elbow, BONE.hand[i], 0, -rig.forearm, 0);
      const palm = addJoint(hand, BONE.palm[i], 0, 0, 0);
      this.arms.push({ sh: shoulder, el: elbow, hand, palm, side });
    });

    // --- Legs: thigh (hip joint) → knee → ankle -----------------------------
    // legs[0] is the +X (left) leg, legs[1] the -X (right) leg.
    this.legs = [];
    [1, -1].forEach((side, i) => {
      const thigh = addJoint(hips, BONE.th[i], side * rig.hipX, -rig.hipDrop, 0);
      const knee = addJoint(thigh, BONE.kn[i], 0, -rig.thigh, 0);
      const ankle = addJoint(knee, BONE.an[i], 0, -rig.shin, 0);
      this.legs.push({ th: thigh, kn: knee, an: ankle, side });
    });

    // --- Body: one skinned mesh (torso, limbs, hands, shoes, clothes) -------
    // Its geometry is in root space in the rest pose the joints are in right
    // now, so the bind matrices are taken here, before anything moves.
    const body = buildBody(def, low);
    const bodyMesh = new THREE.SkinnedMesh(body.geometry, body.hasSockGroup ? [bodyMaterials(low), sockMaterial()] : bodyMaterials(low));
    bodyMesh.name = 'body';
    this.root.add(bodyMesh);
    this.root.updateMatrixWorld(true);
    bodyMesh.bind(new THREE.Skeleton(bones));
    // Culling a skinned mesh by its rest pose would make it pop out while
    // lying or crouching: use the fixed sphere that contains every pose.
    bodyMesh.boundingSphere = body.geometry.boundingSphere.clone();
    bodyMesh.boundingBox = body.geometry.boundingBox.clone();
    this.bodyMesh = bodyMesh;

    // --- Head and hair: rigid meshes around the head joint ------------------
    this.headMesh = new THREE.Mesh(buildHeadGeometry(def, low, fallbackFace), faceMaterial(faceTex));
    this.headMesh.name = 'head';
    this.headMesh.userData.faceMat = this.headMesh.material;
    this.hairMesh = new THREE.Mesh(buildHairGeometry(def, low), hairMaterial());
    this.hairMesh.name = 'hair';
    headJoint.add(this.headMesh, this.hairMesh);
    // Like the old meshes, the cast throws shadows but does not receive them.
    for (const mesh of [bodyMesh, this.headMesh, this.hairMesh]) {
      mesh.castShadow = true;
      mesh.receiveShadow = false;
    }

    // --- Props and printed details -----------------------------------------
    if (!opts.noPhone) {
      // Phone in the left hand, only shown while standing in the 'film' pose
      // (see animate). It leans on the palm with the screen towards the face.
      const phone = buildPhone();
      phone.position.set(0, -0.105, 0.034);
      phone.rotation.x = -0.32;
      phone.visible = false;
      this.arms[0].hand.add(phone);
      this.phone = phone;
    }
    // The decals are modelled in root space on the rest pose; each one rides
    // rigidly on the joint that carries the surface under it.
    const chestY = rig.hipY + rig.spineY + rig.chestY;
    if (def.tattoo) {
      // Text tattoo running down the front of the right forearm.
      const tattoo = new THREE.Mesh(body.forearmPatch(), decalMaterial('tattoo'));
      tattoo.position.set(rig.shoulderX, -(chestY + rig.shoulderY - rig.upperArm), 0);
      this.arms[1].el.add(tattoo);
    }
    if (def.shirtPrint) {
      // Chest print: the orange 'FUME' wordmark, or (any other value, e.g.
      // 'pocket') a small light logo on the opposite side of the chest.
      // Patch bounds are in the body tables' frame (chest joint at 1.44 m).
      const fume = def.shirtPrint === 'fume';
      const print = new THREE.Mesh(fume ? body.chestPatch(0.015, 0.125, 1.34, 1.38) : body.chestPatch(-0.105, -0.035, 1.325, 1.395), decalMaterial(fume ? 'fume' : 'pocket'));
      print.position.set(0, -(rig.hipY + rig.spineY), 0);
      spine.add(print);
    }
    this.height = def.height || 1.78;
  }

  // Texture of the patterned 'kitty' socks.
  kittySock() {
    return sockMaterial().map;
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
   * suffix 0 = left (+X) limb, 1 = right; ha0/ha1 turn the palms (the wrist
   * joints themselves never rotate, so props keep the forearm's frame).
   *
   * Uses this.time and this.speed but does not advance time itself (update()
   * does; callers that drive animate() directly must do it themselves).
   */
  animate(dt) {
    const time = this.time;
    const speed = this.speed;
    // Turn of the left palm joint that brings the palm from its relaxed
    // position round to +Z, facing whatever the wrist carries.
    const palmHold = this.rig.palmTurn;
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
    let hipY = this.rig.hipY;
    // Neutral stance: slow breathing, arms slightly away from the body, hands
    // relaxed (palms towards the thighs, as they are modelled).
    const breath = Math.sin(time * 1.6) * 0.02;
    // How far the ribs are pushed out (metres), in step with the chest tilt.
    // Kept to a few millimetres: prints and straps lie that close to the skin.
    let chestSwell = 0.003 + breath * 0.15;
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
        // Palms against whatever is pushed, wrists bent back.
        setRot('ha0', -0.7, PALM_OPEN, 0);
        setRot('ha1', -0.7, -PALM_OPEN, 0);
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
        setRot('ha0', 0, palmHold, 0);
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
        // Open palm towards whoever is greeted.
        setRot('ha0', 0, PALM_OPEN, 0);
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
        chestSwell = 0.004 + Math.sin(time * 7) * 0.004;
      } else if (pose === 'hold') {
        // Holding something in both hands in front and looking down at it.
        setRot('sh0', -0.9, 0, 0.1);
        setRot('el0', -0.9);
        setRot('ha0', 0, palmHold, 0);
        setRot('sh1', -0.9, 0, -0.1);
        setRot('el1', -0.9);
        setRot('ha1', 0, -palmHold, 0);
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
    // A hand that carries something (phone, lamp, ember…) presents its palm to
    // it: props are parented to the wrist joint, in front of the palm.
    for (let i = 0; i < 2; i++) {
      const arm = this.arms[i];
      if (arm.hand.children.some((child) => child !== arm.palm && child.visible)) {
        targets['ha' + i] = [0, arm.side * palmHold, 0];
      }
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
    applyJoint('ha0', arms[0].palm);
    applyJoint('ha1', arms[1].palm);
    applyJoint('th0', legs[0].th);
    applyJoint('th1', legs[1].th);
    applyJoint('kn0', legs[0].kn);
    applyJoint('kn1', legs[1].kn);
    applyJoint('an0', legs[0].an);
    applyJoint('an1', legs[1].an);
    // Hip height is damped too (starting at the target on the first frame).
    this.cur.hipY = damp(this.cur.hipY ?? hipY, hipY, 12, dt);
    this.hips.position.y = this.cur.hipY;
    this.breath.position.z = this.rig.breath[2] + chestSwell;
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

  // "Echo" look for the memory figures of the past: every mesh (props in the
  // hands included) gets a private copy of its material with a faint warm
  // emissive glow. Passing false restores the original (shared) materials and
  // frees the copies.
  setEcho(enabled) {
    this.root.traverse((obj) => {
      if (!obj.isMesh) {
        return;
      }
      const data = obj.userData;
      if (enabled) {
        data.origMat ||= obj.material;
        if (obj.material === data.origMat) {
          // The body is drawn with an array of materials when it has socks.
          obj.material = Array.isArray(data.origMat) ? data.origMat.map(echoMaterial) : echoMaterial(data.origMat);
        }
      } else if (data.origMat && obj.material !== data.origMat) {
        for (const copy of [].concat(obj.material)) {
          copy.dispose();
        }
        obj.material = data.origMat;
      }
    });
  }
}
