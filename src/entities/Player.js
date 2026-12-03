/**
 * Player — the controller for Yiftach, who films the whole night on his phone.
 *
 * Owns:
 *  - kinematic movement (walk / sprint / crouch / jump / fall) against the world colliders and
 *    heightmap, ladder climbing, and a passive 'vehicle' mode that Vespa.js drives;
 *  - the camera rig: first person (head bob + a phone / oil-lamp view model parented to the camera),
 *    over-the-shoulder third person, and a front-camera "selfie" view;
 *  - the hand-held lights: phone flashlight, night-vision IR fill, camera-flash bulb and the oil
 *    lamp's glow, together with the battery economy;
 *  - the third-person body (a Character built from CAST.yiftach).
 *
 * Conventions: `pos` is the feet position in world metres. yaw 0 looks down -Z and grows when
 * turning left (three.js Y rotation); forward = (-sin yaw, -cos yaw), right = (cos yaw, -sin yaw).
 * Positive pitch looks up. battery / oil / stamina are 0..100.
 *
 * makeLamp() builds the clay oil lamp mesh (also used by Story for world props).
 */
import * as THREE from 'three';
import { clamp, damp } from '../core/utils.js';
import { CAST } from '../game/Cast.js';
import { Character } from './Character.js';
export class Player {
  constructor(game) {
    this.game = game;
    this.world = game.world;
    this.camera = game.camera;
    this.pos = new THREE.Vector3(); // feet, world space
    this.vel = new THREE.Vector3(); // m/s
    this.yaw = 0;
    this.pitch = 0;
    this.onGround = true;
    this.crouch = 0; // 0 standing .. 1 fully crouched (smoothed)
    this.stamina = 100;
    this.battery = 100; // phone battery: flashlight, night vision and flash drain it
    this.oil = 100; // lamp oil; drained by Game, refilled by Story
    this.flashlightOn = false;
    this.nv = false; // night vision
    this.hasLamp = false;
    this.lampColor = 'blue'; // 'blue' | 'orange'
    this.camMode = game.settings.get('camera') || 'first'; // 'first' | 'third'
    this.selfie = false; // front-camera view, overrides camMode while on
    this.mode = 'walk'; // 'walk' | 'ladder' | 'vehicle'
    this.locked = false; // true while Game holds an input lock (dialogue, cutscene, ...)
    this.radius = 0.3;
    this.height = 1.78;
    this.bobPhase = 0; // advances with distance walked; one footstep per PI
    this.bobAmp = 0;
    this.eyeY = 1.64;
    this.landDip = 0; // camera dip after a landing, decays to 0
    this.flashCooldown = 0; // seconds until the camera flash may fire again
    this.flashT = 1; // seconds since the last camera flash
    this.fallStartY = null; // height where the current fall began (null while grounded)
    this.ladder = null;
    this.noiseLevel = 0; // how far (metres) the monster can currently hear the player
    this.sprinting = false;
    this.lastSurface = 'asphalt';
    this.swayX = 0; // view-model lag behind mouse look
    this.swayY = 0;
    this.fovKick = 0; // extra FOV in degrees, driven by Game during the time shift
    this.camPos = new THREE.Vector3();
    this.tmp = new THREE.Vector3();

    // Third-person body. It carries its own phone/lamp props (added in buildViewmodel) and is
    // placed by updateCamera, so the Character's built-in phone and ground snapping are disabled.
    this.model = new Character(CAST.yiftach, game.cast.faces.yiftach, {
      world: this.world,
      noPhone: true,
    });
    this.model.noGround = true;
    game.scene.add(this.model.root);

    // Phone flashlight: warm spot with a cookie texture; shadows only on higher quality presets.
    const quality = game.renderer.q;
    this.flashlight = new THREE.SpotLight(0xfff1dc, 0, 52, 0.56, 0.6, 1.35);
    this.flashlight.map = game.world.tex.get('flashlightCookie');
    this.flashlight.castShadow = !!quality.flashShadow;
    this.flashShadowBuilt = !!quality.flashShadow;
    if (quality.flashShadow) {
      this.flashlight.shadow.mapSize.set(1024, 1024);
      this.flashlight.shadow.camera.near = 0.2;
      this.flashlight.shadow.camera.far = 46;
      this.flashlight.shadow.bias = -0.0006;
      this.flashlight.shadow.normalBias = 0.02;
    }
    game.scene.add(this.flashlight, this.flashlight.target);
    // Wide "infrared" fill that is only lit while night vision is on.
    this.ir = new THREE.SpotLight(0xffffff, 0, 30, 0.95, 0.8, 1.2);
    game.scene.add(this.ir, this.ir.target);
    // Short, very bright burst for the phone's camera flash.
    this.flashBulb = new THREE.PointLight(0xf4f7ff, 0, 26, 1.6);
    game.scene.add(this.flashBulb);
    // Glow of the oil lamp flame.
    this.lampLight = new THREE.PointLight(0x6fa8ff, 0, 7, 1.8);
    game.scene.add(this.lampLight);
    this.buildViewmodel();
  }

  /**
   * Builds the first-person arms (children of the camera, so coordinates are camera-local:
   * +X right, +Y up, -Z into the screen) and the matching props on the third-person body.
   * Right hand holds the filming phone, left hand the oil lamp (hidden until setLamp(true)).
   */
  buildViewmodel() {
    const viewmodel = (this.vm = new THREE.Group());
    viewmodel.name = 'viewmodel';
    const skinMat = new THREE.MeshStandardMaterial({
      color: CAST.yiftach.skin,
      roughness: 0.7,
    });
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x151517,
      roughness: 0.95,
    });

    // --- right arm: forearm, sleeve cuff, tattoo, hand, phone ---
    const rightArm = (this.vmRight = new THREE.Group());
    const rightForearm = makeForearm([0.015, -0.035, 0.0], [0.07, -0.17, 0.33], skinMat);
    rightArm.add(rightForearm);
    const rightCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.062, 0.12, 12, 1, true), sleeveMat);
    rightCuff.position.y = 0.2; // just past the elbow, mostly below the frame
    rightForearm.add(rightCuff);
    // Forearm tattoo, drawn to a canvas and laid along the top of the arm.
    const tattooCanvas = document.createElement('canvas');
    tattooCanvas.width = 512;
    tattooCanvas.height = 64;
    const tattoo2d = tattooCanvas.getContext('2d');
    tattoo2d.fillStyle = 'rgba(20,20,20,0.88)';
    tattoo2d.font = '700 46px "Frank Ruhl Libre", Georgia, serif';
    tattoo2d.textAlign = 'center';
    tattoo2d.textBaseline = 'middle';
    tattoo2d.fillText('ONE & ONLY GIRL', 256, 34);
    const tattooTex = new THREE.CanvasTexture(tattooCanvas);
    tattooTex.colorSpace = THREE.SRGBColorSpace;
    const tattoo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.026),
      new THREE.MeshStandardMaterial({
        map: tattooTex,
        transparent: true,
        roughness: 0.7,
        depthWrite: false,
      }),
    );
    // In the forearm's frame (+Y towards the elbow, +Z the top of the arm): along the arm, a
    // hair above the skin, tilted with the taper.
    tattoo.rotation.set(0.035, 0, Math.PI / 2);
    tattoo.position.set(0, -0.04, 0.0362);
    rightForearm.add(tattoo);
    // The phone stands upright in the right hand, screen towards the player. The hand is built in
    // the phone's own frame (x right, y up along the phone, z towards the player): the palm lies
    // behind its lower half, four fingers come round the left edge and the thumb rests on the
    // right edge of the screen.
    const phone = (this.phoneMesh = makePhone());
    phone.position.set(-0.01, 0.06, -0.02);
    phone.rotation.x = -0.25;
    rightArm.add(phone);
    const grip = new THREE.Group();
    const ellipsoid = (x, y, z, rx, ry, rz) => {
      const mesh = new THREE.Mesh(BALL, skinMat);
      mesh.position.set(x, y, z);
      mesh.scale.set(rx, ry, rz);
      grip.add(mesh);
    };
    ellipsoid(0.006, -0.036, -0.02, 0.045, 0.05, 0.017); // palm
    ellipsoid(0.02, -0.082, -0.012, 0.036, 0.034, 0.024); // heel of the hand, into the wrist
    [-0.052, -0.029, -0.006, 0.016].forEach((y, i) => {
      const r = 0.0088 - i * 0.0004;
      const reach = i === 3 ? 0.012 : 0.017; // the little finger shows less of its tip
      grip.add(limb([0.0, y, -0.014], [-0.043, y + 0.002, -0.012], r, skinMat)); // behind the phone
      grip.add(limb([-0.045, y + 0.002, -0.011], [-0.044, y + 0.003, 0.008], r * 0.96, skinMat)); // round the edge
      grip.add(limb([-0.044, y + 0.003, 0.0095], [-0.044 + reach, y + 0.005, 0.0105], r * 0.9, skinMat)); // fingertip on the glass
    });
    grip.add(limb([0.03, -0.085, -0.012], [0.046, -0.05, 0.0], 0.0125, skinMat)); // base of the thumb
    grip.add(limb([0.046, -0.05, 0.002], [0.04, -0.022, 0.0105], 0.0105, skinMat));
    grip.add(limb([0.04, -0.022, 0.0105], [0.026, -0.004, 0.0105], 0.0095, skinMat)); // thumb tip on the screen
    phone.add(grip);
    // Flash LED on the back of the phone; updateLights brightens it while the flashlight is on.
    this.led = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 4), new THREE.MeshBasicMaterial({ color: 0x222222 }));
    this.led.position.set(0.022, 0.12, -0.0055);
    phone.add(this.led);
    rightArm.position.set(0.25, -0.3, -0.5);
    rightArm.rotation.set(0.12, -0.15, 0.05);
    viewmodel.add(rightArm);

    // --- left arm: forearm, sleeve cuff, hand, oil lamp ---
    const leftArm = (this.vmLeft = new THREE.Group());
    const leftForearm = makeForearm([-0.012, -0.03, 0.06], [-0.07, -0.17, 0.38], skinMat);
    leftArm.add(leftForearm);
    const leftCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.06, 0.12, 12, 1, true), sleeveMat);
    leftCuff.position.y = 0.2;
    leftForearm.add(leftCuff);
    // Cupped left hand under the lamp: palm, four fingers curling up behind it, thumb at the side.
    const leftPalm = new THREE.Mesh(BALL, skinMat);
    leftPalm.scale.set(0.047, 0.019, 0.056);
    leftPalm.position.set(0, -0.004, -0.008);
    leftArm.add(leftPalm);
    const leftHeel = new THREE.Mesh(BALL, skinMat);
    leftHeel.scale.set(0.038, 0.024, 0.04);
    leftHeel.position.set(-0.008, -0.012, 0.04);
    leftArm.add(leftHeel);
    [-0.032, -0.011, 0.01, 0.031].forEach((x, i) => {
      const r = 0.0092 - Math.abs(i - 1.5) * 0.0006;
      leftArm.add(limb([x, -0.002, -0.045], [x, 0.012, -0.088], r, skinMat));
      leftArm.add(limb([x, 0.012, -0.089], [x * 0.92, 0.04, -0.1], r * 0.94, skinMat));
      leftArm.add(limb([x * 0.92, 0.04, -0.1], [x * 0.88, 0.058, -0.092], r * 0.88, skinMat));
    });
    leftArm.add(limb([0.034, -0.004, 0.02], [0.058, 0.014, -0.008], 0.012, skinMat));
    leftArm.add(limb([0.058, 0.014, -0.008], [0.058, 0.04, -0.03], 0.0102, skinMat));
    this.lampMesh = makeLamp();
    this.lampMesh.position.set(0, 0.04, -0.02);
    leftArm.add(this.lampMesh);
    leftArm.position.set(-0.24, -0.29, -0.52);
    leftArm.rotation.set(0.2, 0.3, -0.05);
    leftArm.visible = false;
    viewmodel.add(leftArm);
    viewmodel.scale.setScalar(0.85);
    this.camera.add(viewmodel);

    // --- props on the third-person body: lamp in arms[0] (left hand), phone in arms[1] (right) ---
    this.modelLamp = makeLamp();
    this.modelLamp.scale.setScalar(1.1);
    this.model.arms[0].hand.add(this.modelLamp);
    this.modelLamp.position.set(0, -0.08, 0.06);
    this.modelLamp.visible = false;
    const modelPhone = makePhone();
    modelPhone.position.set(0, -0.1, 0.03);
    this.model.arms[1].hand.add(modelPhone);
  }

  /** Gives / takes the oil lamp and sets its flame colour: 'blue' (default) or anything else for orange. */
  setLamp(hasLamp, lampColor = 'blue') {
    this.hasLamp = hasLamp;
    this.lampColor = lampColor;
    this.vmLeft.visible = hasLamp;
    this.modelLamp.visible = hasLamp;
    // Flame colours are HDR (components above 1) so the additive flame blooms.
    const flameColor = lampColor === 'blue' ? new THREE.Color(0.35, 0.6, 1.6) : new THREE.Color(2.4, 1.2, 0.3);
    for (const lamp of [this.lampMesh, this.modelLamp]) {
      lamp.userData.flame.material.uniforms.uColor.value.copy(flameColor);
    }
    this.lampLight.color.set(lampColor === 'blue' ? 0x6fa8ff : 0xffa040);
  }

  /** Teleports the player (feet at x,y,z), stops all motion and returns to walk mode. */
  setPosition(x, y, z, yaw = this.yaw, pitch = 0) {
    this.pos.set(x, y, z);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = pitch;
    this.onGround = true;
    this.fallStartY = null;
    this.mode = 'walk';
    this.ladder = null;
  }

  /** Unit view direction from yaw and pitch. */
  forward(out = new THREE.Vector3()) {
    return out.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
  }

  /** Eye position in world space. Returns the shared scratch vector `this.tmp`: copy it to keep it. */
  get eyePos() {
    return this.tmp.set(this.pos.x, this.pos.y + this.eyeY - this.crouch * 0.55, this.pos.z);
  }

  /** Per-frame tick: look, gadget toggles, movement for the current mode, battery, camera, lights. */
  update(dt) {
    const game = this.game;
    const input = game.input;
    this.world;
    // Input is ignored while locked (dialogue, cutscenes) or outside the 'play' state;
    // physics, camera and lights still run.
    const canControl = !this.locked && game.state === 'play';
    if (canControl && this.mode !== 'vehicle') {
      const look = input.look(dt);
      const pitchSign = this.camMode === 'selfie' ? -1 : 1;
      this.yaw -= look.dx;
      this.pitch = clamp(this.pitch - look.dy * pitchSign, -1.45, 1.45);
      // The view model lags slightly behind fast mouse movement.
      this.swayX = damp(this.swayX, clamp(look.dx * 6, -0.08, 0.08), 10, dt);
      this.swayY = damp(this.swayY, clamp(look.dy * 6, -0.08, 0.08), 10, dt);
    }
    if (canControl) {
      if (input.pressed('flashlight')) {
        this.toggleFlashlight();
      }
      if (input.pressed('nightvision')) {
        this.toggleNV();
      }
      if (input.pressed('flash')) {
        this.cameraFlash();
      }
      if (input.pressed('view')) {
        this.cycleView();
      }
      if (input.pressed('selfie')) {
        this.selfie = !this.selfie;
      }
    }
    // In 'vehicle' mode the Vespa moves the player, so neither mover runs.
    if (this.mode === 'ladder') {
      this.updateLadder(dt, canControl);
    } else if (this.mode === 'walk') {
      this.updateWalk(dt, canControl);
    }
    // Battery drain in percent per second; both gadgets switch off when it is empty.
    if (this.flashlightOn) {
      this.battery = Math.max(0, this.battery - dt * 0.12);
    }
    if (this.nv) {
      this.battery = Math.max(0, this.battery - dt * 0.3);
    }
    if (this.battery <= 0) {
      this.flashlightOn = false;
      this.nv = false;
    }
    this.flashCooldown = Math.max(0, this.flashCooldown - dt);
    this.flashT += dt;
    this.updateCamera(dt);
    this.updateLights(dt);
  }

  /** Ground movement: sprint / crouch / jump, ladder mounting, collision, falling, footsteps. */
  updateWalk(dt, canControl) {
    const game = this.game;
    const input = game.input;
    const world = this.world;
    // move.x = strafe (+right), move.y = forward (+ahead), length <= 1.
    const move = canControl ? input.move() : { x: 0, y: 0 };
    const crouchHeld = canControl && input.down('crouch');
    this.crouch = damp(this.crouch, +!!crouchHeld, 10, dt);
    const moving = Math.hypot(move.x, move.y) > 0.1;
    // Sprinting needs forward input, some stamina and a standing pose.
    this.sprinting = canControl && moving && input.down('sprint') && this.stamina > 2 && move.y > 0.2 && this.crouch < 0.3;
    // Stamina: -16/s while sprinting, +7/s while walking, +13/s while standing still.
    this.stamina = this.sprinting ? Math.max(0, this.stamina - dt * 16) : Math.min(100, this.stamina + dt * (moving ? 7 : 13));
    const maxSpeed = this.crouch > 0.5 ? 1.55 : this.sprinting ? 6.1 : 3.1; // m/s
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    if (this.camMode !== 'selfie') {
      this.selfie;
    }
    const targetVelX = (fwdX * move.y + rightX * move.x) * maxSpeed * 1;
    const targetVelZ = (fwdZ * move.y + rightZ * move.x) * maxSpeed * 1;
    // Much less steering authority in the air.
    const accelRate = this.onGround ? 14 : 3;
    this.vel.x = damp(this.vel.x, targetVelX, accelRate, dt);
    this.vel.z = damp(this.vel.z, targetVelZ, accelRate, dt);
    if (canControl && input.pressed('jump') && this.onGround && this.crouch < 0.5) {
      this.vel.y = 5.4;
      this.onGround = false;
      game.audio?.jump?.();
    }

    // Grab a ladder when walking into it: close enough, facing against its outward normal
    // (nx, nz) and with the feet between its lowest rung for this era and the top.
    if (canControl && move.y > 0.5) {
      for (const ladder of world.ladders) {
        const bottomY = ladder.y0[world.colliders.era === 'present' ? 'present' : 'past'];
        const dist = Math.hypot(this.pos.x - ladder.x, this.pos.z - ladder.z);
        const facing = -Math.sin(this.yaw) * -ladder.nx + -Math.cos(this.yaw) * -ladder.nz;
        if (dist < 0.75 && facing > 0.5 && this.pos.y >= bottomY - 1 && this.pos.y < ladder.top - 0.5 && this.pos.y + 2.2 > bottomY) {
          this.mode = 'ladder';
          this.ladder = ladder;
          this.vel.set(0, 0, 0);
          return;
        }
      }
    }

    // Horizontal step, pushed out of colliders. The collision band starts 0.42 m above the feet
    // (so low obstacles can be stepped onto) and ends at the, possibly crouched, head height.
    let nextX = this.pos.x + this.vel.x * dt;
    let nextZ = this.pos.z + this.vel.z * dt;
    const feetY = this.pos.y;
    const resolved = world.colliders.resolve(nextX, nextZ, this.radius, feetY + 0.42, feetY + this.height - this.crouch * 0.6);
    // Keep inside the playable square of the map.
    nextX = clamp(resolved.x, -470, 470);
    nextZ = clamp(resolved.z, -470, 470);
    const groundY = world.groundAt(nextX, nextZ, feetY, this.radius);
    if (this.onGround) {
      if (groundY >= feetY - 0.55 && groundY <= feetY + 0.45) {
        // Small step up or down: stay glued to the ground.
        this.pos.y = groundY;
        this.vel.y = 0;
      } else if (groundY < feetY - 0.55) {
        // Walked off an edge.
        this.onGround = false;
        this.fallStartY = feetY;
      } else {
        // Ground ahead is too high to step onto: cancel the horizontal move.
        nextX = this.pos.x;
        nextZ = this.pos.z;
      }
    }
    if (!this.onGround) {
      this.vel.y -= dt * 19; // gravity, m/s^2
      this.pos.y += this.vel.y * dt;
      if (this.fallStartY === null) {
        this.fallStartY = feetY;
      }
      const landY = world.groundAt(nextX, nextZ, Math.max(this.pos.y, feetY), this.radius);
      if (this.pos.y <= landY) {
        const impactSpeed = -this.vel.y;
        this.pos.y = landY;
        this.vel.y = 0;
        this.onGround = true;
        this.landDip = Math.min(0.25, impactSpeed * 0.02);
        const fallHeight = (this.fallStartY ?? landY) - landY;
        this.fallStartY = null;
        if (impactSpeed > 3) {
          this.game.audio?.land?.(impactSpeed);
        }
        // A drop of more than 7.5 m is reported to Game as a fatal fall.
        if (fallHeight > 7.5) {
          this.game.onPlayerFall?.(fallHeight);
        }
      }
    }
    this.pos.x = nextX;
    this.pos.z = nextZ;

    // Head bob and footsteps: the phase advances with distance travelled and a step sounds each
    // time it crosses a multiple of PI.
    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    this.bobAmp = damp(this.bobAmp, this.onGround ? clamp(horizSpeed / 3.1, 0, 1.6) : 0, 8, dt);
    const prevBobPhase = this.bobPhase;
    this.bobPhase += dt * horizSpeed * 1.9;
    if (this.onGround && horizSpeed > 0.5 && Math.floor(prevBobPhase / Math.PI) !== Math.floor(this.bobPhase / Math.PI)) {
      const terrainSurface = this.world.hm.surfaceAt(this.pos.x, this.pos.z);
      // Standing clearly above the terrain means standing on a built floor.
      const surface = this.pos.y - this.world.hm.heightAt(this.pos.x, this.pos.z) > 0.25 ? 'wood' : terrainSurface;
      this.lastSurface = surface;
      const stepVolume = this.sprinting ? 1 : this.crouch > 0.5 ? 0.25 : 0.55;
      this.game.audio?.footstep?.(surface, stepVolume);
      // Each step makes noise the monster can hear from this many metres away.
      this.noiseLevel = Math.max(this.noiseLevel, this.sprinting ? 22 : this.crouch > 0.5 ? 3 : 9);
    }
    this.noiseLevel = Math.max(0, this.noiseLevel - dt * 12);
  }

  /**
   * Climbing. A ladder is { x, z, nx, nz, y0: { past, present }, base, top, topExit: { x, z } }:
   * (nx, nz) is the outward normal, y0 the lowest usable rung per era, base the ground below.
   */
  updateLadder(dt, canControl) {
    const ladder = this.ladder;
    const input = this.game.input;
    const eraKey = this.world.colliders.era === 'present' ? 'present' : 'past';
    const bottomY = ladder.y0[eraKey];
    const move = canControl ? input.move() : { x: 0, y: 0 };
    // Snap onto the ladder axis and climb at 2.1 m/s with forward / back.
    this.pos.x = damp(this.pos.x, ladder.x, 12, dt);
    this.pos.z = damp(this.pos.z, ladder.z, 12, dt);
    this.pos.y += move.y * 2.1 * dt;
    this.bobPhase += Math.abs(move.y) * dt * 6;
    if (Math.abs(move.y) > 0.1 && Math.floor(this.bobPhase) !== Math.floor(this.bobPhase - Math.abs(move.y) * dt * 6)) {
      this.game.audio?.ladderStep?.();
    }
    // Reached the top: step off onto the platform.
    if (this.pos.y >= ladder.top - 0.05) {
      this.pos.set(ladder.topExit.x, ladder.top + 0.02, ladder.topExit.z);
      this.mode = 'walk';
      this.onGround = true;
      this.ladder = null;
      return;
    }
    if (this.pos.y < bottomY - 0.2) {
      // Below the lowest rung. If the ladder ends in mid-air in this era, let go and fall.
      if (bottomY > ladder.base + 0.5) {
        this.mode = 'walk';
        this.onGround = false;
        this.fallStartY = this.pos.y;
        this.pos.x += ladder.nx * 0.5;
        this.pos.z += ladder.nz * 0.5;
        this.ladder = null;
        return;
      }
      // Otherwise stand on the ground and step back off when pushing down.
      this.pos.y = Math.max(this.pos.y, ladder.base);
      if (move.y < -0.1 && this.pos.y <= ladder.base + 0.02) {
        this.mode = 'walk';
        this.pos.x += ladder.nx * 0.45;
        this.pos.z += ladder.nz * 0.45;
        this.ladder = null;
      }
    }
    // Jump lets go of the ladder.
    if (canControl && input.pressed('jump')) {
      this.mode = 'walk';
      this.onGround = false;
      this.fallStartY = this.pos.y;
      this.vel.set(ladder.nx * 2, 1, ladder.nz * 2);
      this.pos.x += ladder.nx * 0.4;
      this.pos.z += ladder.nz * 0.4;
      this.ladder = null;
    }
    this.vel.set(0, 0, 0);
  }

  /** Called by Game after the era swap: drop off a ladder whose lower part no longer exists. */
  onEraChanged() {
    if (this.mode === 'ladder' && this.ladder) {
      const eraKey = this.world.colliders.era === 'present' ? 'present' : 'past';
      if (this.pos.y < this.ladder.y0[eraKey] - 0.2) {
        this.mode = 'walk';
        this.onGround = false;
        this.fallStartY = this.pos.y;
        this.ladder = null;
      }
    }
  }

  /** Toggles first / third person and persists the choice in settings. */
  cycleView() {
    const modes = ['first', 'third'];
    this.camMode = modes[(modes.indexOf(this.camMode) + 1) % modes.length];
    this.game.settings.set('camera', this.camMode);
  }

  toggleFlashlight() {
    if (this.battery <= 0) {
      this.game.audio?.click?.(0.4);
      return;
    }
    this.flashlightOn = !this.flashlightOn;
    this.game.audio?.click?.(1);
  }

  toggleNV() {
    if (!(this.battery <= 0)) {
      this.nv = !this.nv;
      this.game.audio?.nv?.(this.nv);
    }
  }

  /** Fires the phone flash: 5 s cooldown, costs 5% battery; Game.onCameraFlash handles the effect. */
  cameraFlash() {
    if (this.flashCooldown > 0 || this.battery < 4) {
      this.game.audio?.click?.(0.4);
      return;
    }
    this.flashCooldown = 5;
    this.battery = Math.max(0, this.battery - 5);
    this.flashT = 0;
    this.game.audio?.shutter?.();
    this.game.onCameraFlash?.();
  }

  /** Places the camera for the active view and drives the third-person body. */
  updateCamera(dt) {
    const camera = this.camera;
    const eye = this.eyePos.clone();
    this.landDip = damp(this.landDip, 0, 6, dt);
    // Vertical bob runs at twice the frequency of the side-to-side sway.
    const bobY = Math.sin(this.bobPhase * 2) * 0.035 * this.bobAmp - this.landDip;
    const bobSide = Math.cos(this.bobPhase) * 0.028 * this.bobAmp;
    const targetFov = this.game.settings.get('fov') + (this.sprinting ? 7 : 0) + this.fovKick;
    camera.fov = damp(camera.fov, targetFov, 6, dt);
    camera.updateProjectionMatrix();
    // Effective view: riding beats selfie, selfie beats the first / third setting.
    const view = this.mode === 'vehicle' ? 'vehicle' : this.selfie ? 'selfie' : this.camMode;
    this.model.root.visible = view !== 'first';
    this.vm.visible = view === 'first';
    // While riding, Vespa.js positions both the camera and the body.
    if (view === 'vehicle') {
      return;
    }
    if (view === 'first') {
      camera.position.set(eye.x + Math.cos(this.yaw) * bobSide, eye.y + bobY, eye.z - Math.sin(this.yaw) * bobSide);
      camera.rotation.set(this.pitch, this.yaw, Math.sin(this.bobPhase) * 0.006 * this.bobAmp, 'YXZ');
      // Hands follow the bob, trail behind mouse look and tuck in while sprinting.
      this.vm.position.set(-this.swayX * 0.35 + bobSide * 0.4, this.swayY * 0.3 + bobY * 0.5 - (this.sprinting ? 0.04 : 0), 0);
      this.vm.rotation.set(this.swayY * 0.6 + (this.sprinting ? -0.2 : 0), -this.swayX * 0.8, 0);
      if (this.mode === 'ladder') {
        this.vm.position.y -= 0.25;
      }
    } else if (view === 'third') {
      // Over-the-right-shoulder boom: pivot at head height, camera up to 2.5 m behind along the
      // view direction, shortened when a collider is in the way and kept above the terrain.
      const fwd = this.forward();
      const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const pivot = new THREE.Vector3(this.pos.x, this.pos.y + 1.62 - this.crouch * 0.5, this.pos.z).addScaledVector(right, 0.42);
      let boomLen = 2.5;
      const back = fwd.clone().negate();
      const hitDist = this.world.colliders.raycast(pivot.x, pivot.z, back.x, back.z, boomLen + 0.3, pivot.y);
      boomLen = Math.min(boomLen, Math.max(0.4, hitDist - 0.3));
      const camTarget = pivot.clone().addScaledVector(back, boomLen);
      const minY = this.world.hm.heightAt(camTarget.x, camTarget.z) + 0.3;
      if (camTarget.y < minY) {
        camTarget.y = minY;
      }
      camera.position.lerp(camTarget, 1 - Math.exp(dt * -18));
      camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    } else if (view === 'selfie') {
      // Phone held at arm's length in front of the face, looking back at it;
      // pitch raises or lowers the phone.
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const face = new THREE.Vector3(this.pos.x, this.pos.y + 1.6 - this.crouch * 0.5, this.pos.z);
      camera.position.set(
        face.x + fwdX * 0.62 + Math.cos(this.yaw) * 0.08,
        face.y + 0.08 + this.pitch * 0.3,
        face.z + fwdZ * 0.62 - Math.sin(this.yaw) * 0.08,
      );
      camera.lookAt(face.x, face.y + 0.02, face.z);
    }

    // Third-person body. The Character mesh faces +Z, hence the half turn. Story may force a pose
    // through `modelPose` (e.g. 'sit'); selfie always uses the 'film' pose looking at the lens.
    const model = this.model;
    model.root.position.copy(this.pos);
    model.yaw = this.yaw + Math.PI;
    model.root.rotation.y = model.yaw;
    model.speed = Math.hypot(this.vel.x, this.vel.z);
    model.setPose(this.modelPose || (this.crouch > 0.5 ? 'crouch' : 'idle'));
    if (view === 'selfie') {
      model.setPose('film');
      model.lookAt(camera.position);
    } else {
      model.lookAt(null);
    }
    model.animate(dt);
    model.time += dt;
  }

  /** Flashlight, night vision, camera flash and oil-lamp lighting. Runs after updateCamera. */
  updateLights(dt) {
    const camera = this.camera;
    const flashlight = this.flashlight;
    // Below 15% battery the beam randomly dips to 15% brightness.
    const flicker = this.battery < 15 && Math.random() < 0.06 ? 0.15 : 1;
    const beamOn = this.flashlightOn && this.battery > 0;
    flashlight.intensity = damp(flashlight.intensity, beamOn ? flicker * 130 : 0, 25, dt);
    this.led.material.color.setScalar(beamOn ? 3 : 0.1);
    const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    // The beam starts at the phone (camera-local offset in first person, the body's right hand
    // otherwise) and always aims where the camera looks.
    if (this.vm.visible) {
      const handPos = new THREE.Vector3(0.2, -0.17, -0.42).applyMatrix4(camera.matrixWorld);
      flashlight.position.copy(handPos);
    } else {
      this.model.handWorld(1, flashlight.position);
    }
    flashlight.target.position.copy(camera.position).addScaledVector(camDir, 20);

    // Night vision: IR fill from the camera, boosted exposure and the green post effect.
    this.ir.position.copy(camera.position);
    this.ir.target.position.copy(camera.position).addScaledVector(camDir, 10);
    this.ir.intensity = this.nv ? 30 : 0;
    this.game.renderer.exposureBoost = damp(this.game.renderer.exposureBoost, this.nv ? 4.5 : 1, 10, dt);
    this.game.renderer.fx.uNV.value = damp(this.game.renderer.fx.uNV.value, +!!this.nv, 14, dt);

    // Camera flash: a burst that fades linearly over 0.14 s.
    const flashAge = this.flashT;
    this.flashBulb.position.copy(camera.position).addScaledVector(camDir, 0.5);
    this.flashBulb.intensity = flashAge < 0.14 ? (1 - flashAge / 0.14) * 900 : 0;

    if (this.hasLamp) {
      const flamePos = new THREE.Vector3();
      (this.vm.visible ? this.lampMesh : this.modelLamp).userData.flame.getWorldPosition(flamePos);
      if (this.vm.visible) {
        // Negative lerp pushes the light away from the camera, past the flame, and lifts it so
        // it lights the surroundings rather than the hand holding the lamp.
        flamePos.lerp(camera.position, -0.6).y += 0.25;
      }
      this.lampLight.position.copy(flamePos);
      const lampFlicker = 0.85 + Math.sin(performance.now() * 0.013) * 0.08 + Math.sin(performance.now() * 0.031) * 0.07;
      // The glow dims to 40% as the oil runs out; the orange flame is brighter than the blue one.
      this.lampLight.intensity = (this.lampColor === 'blue' ? 1.5 : 2.8) * lampFlicker * (0.4 + (this.oil / 100) * 0.6);
      for (const lamp of [this.lampMesh, this.modelLamp]) {
        const uniforms = lamp.userData.flame.material.uniforms;
        uniforms.uTime.value = performance.now() / 1000;
        // The blue flame shrinks with the oil level; the orange one stays large.
        uniforms.uSize.value = this.lampColor === 'blue' ? 0.7 + (this.oil / 100) * 0.3 : 1.2;
      }
    } else {
      this.lampLight.intensity = 0;
    }
  }
}

// ---- first-person hands and the phone -------------------------------------------------------
const BALL = new THREE.SphereGeometry(1, 20, 14);
// Forearm along +Y from the wrist (bottom, thin) to the elbow (top), a little oval like a real one.
const FOREARM = new THREE.CylinderGeometry(0.047, 0.033, 0.36, 16, 1).scale(1.12, 1, 0.9);
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Forearm from the wrist to the elbow (arrays, metres). In the mesh's own frame +Y runs towards
 * the elbow and +Z is the top of the arm (the side that faces up), so things can be laid on it.
 */
function makeForearm(wrist, elbow, material) {
  const from = new THREE.Vector3(...wrist);
  const along = new THREE.Vector3(...elbow).sub(from);
  const length = along.length();
  along.normalize();
  const side = new THREE.Vector3().crossVectors(along, UP).normalize();
  const top = new THREE.Vector3().crossVectors(side, along);
  const mesh = new THREE.Mesh(FOREARM, material);
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, along, top));
  mesh.position.copy(from).addScaledVector(along, length / 2);
  mesh.scale.y = length / 0.36;
  return mesh;
}

/** A finger segment: a capsule from point a to point b (arrays, metres). */
function limb(a, b, radius, material) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const length = from.distanceTo(to);
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 3, 8), material);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, to.sub(from).normalize());
  return mesh;
}

function roundedRect(width, height, radius) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

/**
 * The filming phone: a rounded slab (0.075 x 0.155 m, screen towards +Z) with the camera app on
 * its screen and a camera island on the back.
 */
function makePhone() {
  const bodyGeo = new THREE.ExtrudeGeometry(roundedRect(0.075, 0.155, 0.011), {
    depth: 0.0062,
    bevelEnabled: true,
    bevelThickness: 0.0012,
    bevelSize: 0.0012,
    bevelSegments: 2,
    curveSegments: 6,
  });
  bodyGeo.translate(0, 0, -0.0031);
  const phone = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.3, metalness: 0.6 }));

  // Screen: the viewfinder of the camera app (it glows, so it is not lit by the scene).
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 264;
  const c = canvas.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, 264);
  sky.addColorStop(0, '#0b1016');
  sky.addColorStop(0.55, '#121a22');
  sky.addColorStop(1, '#07090c');
  c.fillStyle = sky;
  c.fillRect(0, 0, 128, 264);
  c.strokeStyle = 'rgba(210,220,228,0.55)';
  c.lineWidth = 2;
  for (const [x, y, dx, dy] of [
    [14, 44, 1, 1],
    [114, 44, -1, 1],
    [14, 206, 1, -1],
    [114, 206, -1, -1],
  ]) {
    c.beginPath();
    c.moveTo(x + dx * 14, y);
    c.lineTo(x, y);
    c.lineTo(x, y + dy * 14);
    c.stroke();
  }
  c.strokeStyle = 'rgba(255,214,120,0.7)';
  c.strokeRect(46, 108, 36, 36); // focus box
  c.fillStyle = '#e0161c';
  c.beginPath();
  c.arc(20, 20, 7, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#c9d3da';
  c.font = '700 15px monospace';
  c.fillText('REC', 33, 25);
  c.font = '13px monospace';
  c.fillText('4K', 98, 25);
  c.fillStyle = 'rgba(0,0,0,0.55)';
  c.fillRect(0, 226, 128, 38);
  c.fillStyle = '#e8e8e8';
  c.beginPath();
  c.arc(64, 245, 13, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#e0161c';
  c.fillRect(57, 238, 14, 14); // the "stop recording" square
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const screenGeo = new THREE.ShapeGeometry(roundedRect(0.07, 0.15, 0.009), 6);
  const position = screenGeo.attributes.position;
  const uv = screenGeo.attributes.uv;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / 0.07 + 0.5, position.getY(i) / 0.15 + 0.5);
  }
  const screen = new THREE.Mesh(screenGeo, new THREE.MeshBasicMaterial({ map: texture, color: new THREE.Color(0.62, 0.62, 0.62) }));
  screen.position.z = 0.0045;
  phone.add(screen);

  // Camera island on the back with two lenses.
  const island = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRect(0.03, 0.034, 0.007), { depth: 0.0012, bevelEnabled: false, curveSegments: 5 }),
    new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.25, metalness: 0.7 }),
  );
  island.rotation.y = Math.PI;
  island.position.set(-0.016, 0.052, -0.0043);
  phone.add(island);
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.08, metalness: 0.9 });
  for (const y of [0.044, 0.061]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.0012, 14), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(-0.016, y, -0.0058);
    phone.add(lens);
  }
  return phone;
}

/**
 * Builds a small clay oil lamp (about 12 cm long) with an animated flame at the spout, which points
 * along -Z. The flame mesh is exposed as `userData.flame`; its ShaderMaterial uniforms are
 * uTime (seconds), uColor (HDR flame colour) and uSize (scale).
 */
export function makeLamp() {
  const lamp = new THREE.Group();
  const clayMat = new THREE.MeshStandardMaterial({
    color: 0x9a5a36,
    roughness: 0.92,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 10), clayMat);
  body.scale.set(1, 0.45, 1.25);
  lamp.add(body);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.06, 10), clayMat);
  spout.rotation.x = Math.PI / 2;
  spout.position.set(0, 0.006, -0.07);
  lamp.add(spout);
  const oilHole = new THREE.Mesh(new THREE.CircleGeometry(0.014, 10), new THREE.MeshBasicMaterial({ color: 0x110805 }));
  oilHole.rotation.x = -Math.PI / 2;
  oilHole.position.y = 0.023;
  lamp.add(oilHole);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 6, 10, Math.PI), clayMat);
  handle.position.set(0, 0.012, 0.06);
  handle.rotation.y = Math.PI / 2;
  lamp.add(handle);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.002, 4, 18),
    new THREE.MeshStandardMaterial({
      color: 0x5a3018,
      roughness: 1,
    }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.021;
  lamp.add(rim);
  // Flame: a camera-facing quad (the vertex shader offsets view-space XY from the mesh origin)
  // that wobbles sideways towards its tip and is drawn as an additive teardrop with a white core.
  const flameMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0.35, 0.6, 1.6) },
      uSize: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uSize;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position * uSize;
        p.x += sin(uTime * 9.0 + p.y * 40.0) * 0.004 * uv.y;
        vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mv.xy += p.xy;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - vec2(0.5, 0.25);
        float w = mix(0.45, 0.05, clamp(vUv.y, 0.0, 1.0));
        float d = length(vec2(c.x / w, c.y * 1.4));
        float a = smoothstep(1.0, 0.2, d) * smoothstep(1.0, 0.7, vUv.y + sin(uTime * 13.0) * 0.05);
        vec3 col = mix(uColor, vec3(2.6, 2.6, 2.4), smoothstep(0.6, 0.0, d));
        gl_FragColor = vec4(col * a, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.07), flameMat);
  // Shift the quad up so it grows from its base at the wick.
  flame.geometry.translate(0, 0.03, 0);
  flame.position.set(0, 0.02, -0.098);
  flame.renderOrder = 10;
  lamp.add(flame);
  lamp.userData.flame = flame;
  lamp.traverse((obj) => {
    if (obj.isMesh && obj !== flame) {
      obj.castShadow = true;
    }
  });
  return lamp;
}
