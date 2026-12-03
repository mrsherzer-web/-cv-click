import * as THREE from 'three';
import { rng, resamplePolyline } from '../core/utils.js';
import { STREETS, fenceRadius, PLACES, FENCE_GATE } from './Layout.js';
import { GeoBuilder } from './GeoBuilder.js';
import { BuildCtx } from './BuildCtx.js';
const CAR_COLORS = [15921904, 15263974, 12567495, 10133670, 2829875, 1911364, 8003359, 14275782, 3951162, 16777215];
function carGeometry(variant = 0) {
  let builder = new GeoBuilder();
  let length = variant === 1 ? 4.7 : 4.3;
  let width = 1.8;
  let bodyHeight = variant === 1 ? 0.85 : 0.75;
  builder.setColor(1, 1, 1);
  builder.box(0, 0.35 + bodyHeight / 2, 0, width, bodyHeight, length, {
    uvs: 1,
  });
  let cabinLength = variant === 1 ? 2.6 : 2.2;
  let cabinCenterZ = variant === 1 ? -0.2 : -0.1;
  let beltY = 0.35 + bodyHeight;
  let roofY = beltY + 0.62;
  let beltHalfW = width / 2 - 0.08;
  let roofHalfW = width / 2 - 0.2;
  let cabinRearZ = cabinCenterZ - cabinLength / 2;
  let cabinFrontZ = cabinCenterZ + cabinLength / 2;
  let roofRearZ = cabinRearZ + 0.35;
  let roofFrontZ = cabinFrontZ - 0.55;
  builder.setColor(0.08, 0.09, 0.11);
  builder.quad([-0.8200000000000001, beltY, cabinFrontZ], [beltHalfW, beltY, cabinFrontZ], [roofHalfW, roofY, roofFrontZ], [-0.7, roofY, roofFrontZ]);
  builder.quad([beltHalfW, beltY, cabinRearZ], [-0.8200000000000001, beltY, cabinRearZ], [-0.7, roofY, roofRearZ], [roofHalfW, roofY, roofRearZ]);
  builder.quad([beltHalfW, beltY, cabinFrontZ], [beltHalfW, beltY, cabinRearZ], [roofHalfW, roofY, roofRearZ], [roofHalfW, roofY, roofFrontZ]);
  builder.quad(
    [-0.8200000000000001, beltY, cabinRearZ],
    [-0.8200000000000001, beltY, cabinFrontZ],
    [-0.7, roofY, roofFrontZ],
    [-0.7, roofY, roofRearZ],
  );
  builder.setColor(1, 1, 1);
  builder.quad([-0.7, roofY, roofFrontZ], [roofHalfW, roofY, roofFrontZ], [roofHalfW, roofY, roofRearZ], [-0.7, roofY, roofRearZ]);
  builder.setColor(0.05, 0.05, 0.05);
  for (let sideSign of [-1, 1]) {
    for (let axleSign of [-1, 1]) {
      builder.setTransform(sideSign * (width / 2 - 0.12), 0.33, axleSign * (length / 2 - 0.75), Math.PI / 2);
      builder.cylinderX(0, 0, 0, 0.33, 0.24, 8);
    }
  }
  builder.setTransform(0, 0, 0, 0);
  builder.setColor(1.6, 1.5, 1.2);
  builder.box(-0.6, 0.35 + bodyHeight * 0.65, length / 2 + 0.01, 0.35, 0.12, 0.02);
  builder.box(0.6, 0.35 + bodyHeight * 0.65, length / 2 + 0.01, 0.35, 0.12, 0.02);
  builder.setColor(0.6, 0.02, 0.02);
  builder.box(-0.65, 0.35 + bodyHeight * 0.7, -length / 2 - 0.01, 0.3, 0.12, 0.02);
  builder.box(0.65, 0.35 + bodyHeight * 0.7, -length / 2 - 0.01, 0.3, 0.12, 0.02);
  builder.setColor(0.95, 0.78, 0.1);
  builder.box(0, 0.5, length / 2 + 0.02, 0.52, 0.12, 0.02);
  builder.box(0, 0.55, -length / 2 - 0.02, 0.52, 0.12, 0.02);
  return {
    geo: builder.toGeometry(),
    L: length,
    W: width,
  };
}
export class Props {
  constructor(ctx, plotsInfo, qualityName) {
    this.ctx = ctx;
    let rand = rng(9001);
    let hm = ctx.hm;
    this.group = new THREE.Group();
    this.group.name = 'props';
    let carModels = [carGeometry(0), carGeometry(1)];
    let carMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.35,
      metalness: 0.55,
    });
    let carsByModel = [[], []];
    let addCar = (x, z, rot) => {
      let model = rand.int(0, 1);
      carsByModel[model].push({
        x: x,
        z: z,
        rot: rot,
        y: hm.heightAt(x, z),
        color: rand.pick(CAR_COLORS),
      });
      ctx.colliders.box(x, z, carModels[model].W / 2, carModels[model].L / 2, rot, hm.heightAt(x, z) - 1, hm.heightAt(x, z) + 1.6, {
        tag: 'car',
      });
    };
    for (let entry of plotsInfo) {
      if (entry.info.hasDrive && rand() < 0.6) {
        addCar(entry.info.drive.x, entry.info.drive.z, entry.plot.rot + (rand() < 0.5 ? 0 : Math.PI));
      }
    }
    for (let street of STREETS) {
      if (street.main) {
        continue;
      }
      let pts = street.dense;
      for (let i = 4; i < pts.length - 4; i += rand.int(9, 26)) {
        if (rand() > 0.35) {
          continue;
        }
        let prev = pts[i - 1];
        let next = pts[i + 1];
        let dirX = next[0] - prev[0];
        let dirZ = next[1] - prev[1];
        let len = Math.hypot(dirX, dirZ);
        dirX /= len;
        dirZ /= len;
        let side = rand.sign();
        let carX = pts[i][0] - dirZ * side * (street.half - 1.15);
        let carZ = pts[i][1] + dirX * side * (street.half - 1.15);
        if (!(Math.hypot(carX, carZ) > 290)) {
          addCar(carX, carZ, Math.atan2(dirX, dirZ));
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      addCar(-30 + i * 2.6, -1.5, Math.PI / 2 + i * 0.05);
    }
    this.cars = [];
    carsByModel.forEach((cars, model) => {
      if (!cars.length) {
        return;
      }
      let mesh = new THREE.InstancedMesh(carModels[model].geo, carMat, cars.length);
      let matrix = new THREE.Matrix4();
      let quat = new THREE.Quaternion();
      let tint = new THREE.Color();
      cars.forEach((car, idx) => {
        quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), car.rot);
        matrix.compose(new THREE.Vector3(car.x, car.y + 0.02, car.z), quat, new THREE.Vector3(1, 1, 1));
        mesh.setMatrixAt(idx, matrix);
        mesh.setColorAt(idx, tint.set(car.color));
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      this.group.add(mesh);
      this.cars.push(...cars);
    });
    for (let street of STREETS) {
      let pts = street.dense;
      for (let i = 6; i < pts.length - 6; i += rand.int(18, 34)) {
        let prev = pts[i - 1];
        let next = pts[i + 1];
        let dirX = next[0] - prev[0];
        let dirZ = next[1] - prev[1];
        let len = Math.hypot(dirX, dirZ);
        dirX /= len;
        dirZ /= len;
        let side = rand.sign();
        let offset = street.half + 1;
        let propX = pts[i][0] - dirZ * side * offset;
        let propZ = pts[i][1] + dirX * side * offset;
        if (!(Math.hypot(propX, propZ) > 292) && !(hm.asphaltDist(propX, propZ) < 0.5)) {
          Math.atan2(-dirZ * side, dirX * side) + Math.PI / 2;
          if (rand() < 0.55) {
            this.greenBin(propX, propZ, Math.atan2(dirZ * side, -dirX * side));
          } else if (rand() < 0.4) {
            this.bench(propX, propZ, Math.atan2(dirZ * side, -dirX * side) + Math.PI);
          }
        }
      }
      let signPt = pts[Math.min(6, pts.length - 1)];
      let nextPt = pts[Math.min(7, pts.length - 1)];
      let signDirX = nextPt[0] - signPt[0];
      let signDirZ = nextPt[1] - signPt[1];
      let signDirLen = Math.hypot(signDirX, signDirZ) || 1;
      this.streetSign(
        signPt[0] + (signDirZ / signDirLen) * (street.half + 1.4),
        signPt[1] - (signDirX / signDirLen) * (street.half + 1.4),
        Math.atan2(signDirX, signDirZ) + Math.PI / 2,
        street.name,
      );
    }
    this.bottleCage(-22, -14, 0.3);
    this.greenBin(-24, -16, 0.3);
    this.greenBin(-26.2, -16.6, 0.3);
    this.mailboxes(12, -18, -0.6);
    for (let i = 0; i < 6; i++) {
      let angle = (i / 6) * Math.PI * 2 + 0.5;
      this.bench(Math.cos(angle) * 16.5, Math.sin(angle) * 16.5, -angle + Math.PI / 2);
    }
    this.fence(qualityName);
    this.gate();
    this.busStop();
    this.playground();
    this.court();
    this.speedBumps();
  }
  greenBin(x, z, rot) {
    let ctx = this.ctx;
    let groundY = ctx.place(x, z, rot, ['plain']);
    let plain = ctx.g('plain');
    plain.setColor(0.1, 0.3, 0.16);
    plain.box(0, 0.65, 0, 1.3, 1.1, 1);
    plain.setColor(0.08, 0.24, 0.13);
    plain.box(0, 1.24, -0.02, 1.36, 0.08, 1.06);
    plain.setColor(0.04, 0.04, 0.04);
    for (let sx of [-1, 1]) {
      for (let sz of [-1, 1]) {
        plain.box(sx * 0.5, 0.06, sz * 0.38, 0.1, 0.12, 0.1);
      }
    }
    ctx.colliders.box(x, z, 0.68, 0.52, rot, groundY - 1, groundY + 1.3, {
      tag: 'bin',
    });
  }
  bottleCage(x, z, rot) {
    let ctx = this.ctx;
    let groundY = ctx.place(x, z, rot, ['trim']);
    let trim = ctx.g('trim');
    trim.setColor(0.95, 0.45, 0.08);
    for (let i = 0; i <= 6; i++) {
      trim.box(-0.9 + i * 0.3, 1, 0.6, 0.04, 2, 0.04);
    }
    for (let i = 0; i <= 6; i++) {
      trim.box(-0.9 + i * 0.3, 1, -0.6, 0.04, 2, 0.04);
    }
    for (let i = 0; i <= 4; i++) {
      trim.box(0.9, 1, -0.6 + i * 0.3, 0.04, 2, 0.04);
      trim.box(-0.9, 1, -0.6 + i * 0.3, 0.04, 2, 0.04);
    }
    for (let railY of [0.05, 1, 1.98]) {
      trim.box(0, railY, 0.6, 1.84, 0.05, 0.05);
      trim.box(0, railY, -0.6, 1.84, 0.05, 0.05);
      trim.box(0.9, railY, 0, 0.05, 0.05, 1.24);
      trim.box(-0.9, railY, 0, 0.05, 0.05, 1.24);
    }
    trim.setColor(0.2, 0.45, 0.25);
    trim.box(0, 0.45, 0, 1.6, 0.8, 1);
    ctx.colliders.box(x, z, 0.95, 0.65, rot, groundY - 1, groundY + 2, {
      tag: 'cage',
    });
  }
  bench(x, z, rot) {
    let ctx = this.ctx;
    let groundY = ctx.place(x, z, rot, ['wood', 'trim']);
    let wood = ctx.g('wood');
    let trim = ctx.g('trim');
    wood.setColor(0.85, 0.75, 0.6);
    wood.box(0, 0.45, 0, 1.8, 0.06, 0.45, {
      uvs: 0.6,
    });
    wood.box(0, 0.75, -0.24, 1.8, 0.3, 0.05, {
      uvs: 0.6,
    });
    trim.setColor(0.18, 0.2, 0.22);
    for (let legX of [-0.75, 0.75]) {
      trim.box(legX, 0.22, 0, 0.06, 0.45, 0.4);
      trim.box(legX, 0.62, -0.24, 0.06, 0.4, 0.05);
    }
    ctx.colliders.box(x, z, 0.9, 0.28, rot, groundY - 1, groundY + 0.5, {
      tag: 'bench',
    });
  }
  streetSign(x, z, rot, name) {
    let ctx = this.ctx;
    let groundY = ctx.place(x, z, rot, ['trim']);
    let trim = ctx.g('trim');
    trim.setColor(0.45, 0.47, 0.5);
    trim.cylinder(0, 0, 0, 0.04, 2.6, 6);
    let signTex = ctx.tex.sign(name, {
      w: 512,
      h: 128,
      bg: '#1f4f9c',
      fg: '#ffffff',
      border: '#ffffff',
      size: 70,
    });
    let signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.5,
      emissive: 16777215,
      emissiveMap: signTex,
      emissiveIntensity: 0.06,
    });
    let front = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), signMat);
    let back = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), signMat);
    back.rotation.y = Math.PI;
    let plate = new THREE.Group();
    plate.add(front, back);
    plate.position.set(x, groundY + 2.45, z);
    plate.rotation.y = rot;
    ctx.addMesh(plate);
  }
  mailboxes(x, z, rot) {
    let ctx = this.ctx;
    let groundY = ctx.place(x, z, rot, ['trim', 'concrete']);
    let concrete = ctx.g('concrete');
    let trim = ctx.g('trim');
    concrete.setColor(0.85, 0.83, 0.78);
    concrete.box(0, 1, 0, 3.4, 2, 0.5);
    concrete.box(0, 2.12, 0.1, 3.8, 0.12, 0.9);
    trim.setColor(0.65, 0.66, 0.68);
    for (let col = 0; col < 8; col++) {
      for (let row = 0; row < 5; row++) {
        trim.box(-1.4 + col * 0.4, 0.5 + row * 0.3, 0.26, 0.36, 0.26, 0.03);
      }
    }
    ctx.colliders.box(x, z, 1.7, 0.3, rot, groundY - 1, groundY + 2.2);
  }
  speedBumps() {
    let ctx = this.ctx;
    for (let [x, z, rot] of [
      [60, 50, 0.69],
      [-4, 80, 0.12],
      [-110, -3, 1.57],
      [5, -130, 1.55],
      [130, 108, 0.69],
    ]) {
      ctx.place(x, z, rot, ['plain']);
      let plain = ctx.g('plain');
      for (let i = 0; i < 8; i++) {
        plain.setColor(i % 2 ? 0.95 : 0.06, i % 2 ? 0.75 : 0.06, i % 2 ? 0.05 : 0.06);
        plain.box(-3.15 + i * 0.9 + 0.45, 0.05, 0, 0.9, 0.1, 0.5);
      }
    }
  }
  fence(qualityName) {
    let ctx = this.ctx;
    let hm = ctx.hm;
    let outline = [];
    for (let i = 0; i < 160; i++) {
      let angle = (i / 160) * Math.PI * 2;
      let radius = fenceRadius(angle);
      outline.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
    }
    let posts = resamplePolyline(outline, 3, true);
    let gap = PLACES.fenceGap;
    let chainTex = this.chainLinkTexture();
    this.fenceHoleMarker(gap);
    let positions = [];
    let uvs = [];
    let trim = ctx.g('trim');
    trim.setTransform(0, 0, 0, 0);
    let lampCount = 0;
    for (let i = 0; i < posts.length; i++) {
      let postA = posts[i];
      let postB = posts[(i + 1) % posts.length];
      let midX = (postA[0] + postB[0]) / 2;
      let midZ = (postA[1] + postB[1]) / 2;
      if (Math.hypot(midX - FENCE_GATE.x, midZ - FENCE_GATE.z) < 7 || Math.hypot(midX - gap.x, midZ - gap.z) < 3.4) {
        continue;
      }
      let yA = hm.heightAt(postA[0], postA[1]);
      let yB = hm.heightAt(postB[0], postB[1]);
      let fenceH = 2.5;
      positions.push(
        postA[0],
        yA,
        postA[1],
        postB[0],
        yB,
        postB[1],
        postB[0],
        yB + fenceH,
        postB[1],
        postA[0],
        yA,
        postA[1],
        postB[0],
        yB + fenceH,
        postB[1],
        postA[0],
        yA + fenceH,
        postA[1],
      );
      let u0 = i;
      let u1 = i + 1;
      uvs.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
      trim.setColor(0.4, 0.42, 0.44);
      trim.setTransform(postA[0], yA, postA[1], 0);
      trim.cylinder(0, 0, 0, 0.05, 2.85, 5);
      trim.box(0, 2.8, 0, 0.04, 0.04, 0.04);
      let spanLen = Math.hypot(postB[0] - postA[0], postB[1] - postA[1]);
      ctx.colliders.box(
        midX,
        midZ,
        spanLen / 2 + 0.05,
        0.08,
        Math.atan2(postB[0] - postA[0], postB[1] - postA[1]) + Math.PI / 2,
        Math.min(yA, yB) - 2,
        Math.max(yA, yB) + fenceH,
        {
          tag: 'fence',
          seeThrough: true,
        },
      );
      if (i % 12 == 0) {
        let inX = -midX / Math.hypot(midX, midZ);
        let inZ = -midZ / Math.hypot(midX, midZ);
        let lampX = postA[0] + inX * 0.6;
        let lampZ = postA[1] + inZ * 0.6;
        this.ctx.streetLights?.addLamp(lampX, lampZ, inX, inZ, {
          h: 5.2,
          arm: 0.9,
          color: 16756810,
          kind: 'fence',
          intensity: 0.8,
          range: 18,
          postColor: 5593179,
        });
        lampCount++;
      }
    }
    let geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    let mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: chainTex,
        alphaTest: 0.5,
        side: 2,
        roughness: 0.6,
        metalness: 0.6,
        color: 11580600,
      }),
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    ctx.addMesh(mesh);
  }
  fenceHoleMarker(gap) {
    let ctx = this.ctx;
    let hm = ctx.hm;
    let bearing = Math.atan2(gap.z, gap.x);
    let alongX = -Math.sin(bearing);
    let alongZ = Math.cos(bearing);
    let outX = Math.cos(bearing);
    let outZ = Math.sin(bearing);
    let groundY = hm.heightAt(gap.x, gap.z);
    let trim = ctx.g('trim');
    trim.setTransform(0, 0, 0, 0);
    trim.setColor(0.5, 0.52, 0.55);
    for (let side of [-1, 1]) {
      for (let step = 0; step < 6; step++) {
        let along = side * (3 - step * 0.12);
        trim.boxR(
          gap.x + alongX * along + outX * 0.15 * step,
          groundY + 0.25 + step * 0.38,
          gap.z + alongZ * along + outZ * 0.15 * step,
          0.025,
          0.42,
          0.025,
          bearing + step * 0.5,
          {},
        );
      }
    }
    let stakeX = gap.x + alongX * 3.3 - outX * 0.6;
    let stakeZ = gap.z + alongZ * 3.3 - outZ * 0.6;
    let stakeY = hm.heightAt(stakeX, stakeZ);
    trim.setColor(0.42, 0.33, 0.24);
    trim.boxR(stakeX, stakeY + 1, stakeZ, 0.07, 2, 0.07, bearing, {});
    let plain = ctx.g('plain');
    plain.setTransform(0, 0, 0, 0);
    plain.setColor(0.85, 0.08, 0.06);
    plain.boxR(stakeX + alongX * 0.18, stakeY + 1.75, stakeZ + alongZ * 0.18, 0.02, 0.32, 0.36, bearing + Math.PI / 2, {});
    let bulb = ctx.g('bulb');
    bulb.setTransform(0, 0, 0, 0);
    [
      [0.4, 3.2, 0.5],
      [3.2, 1.4, 0.2],
      [0.4, 3.2, 0.5],
    ].forEach((rgb, idx) => {
      bulb.setColor(...rgb);
      let stickX = gap.x + alongX * (idx - 1) * 0.9 - outX * 0.8;
      let stickZ = gap.z + alongZ * (idx - 1) * 0.9 - outZ * 0.8;
      bulb.boxR(stickX, hm.heightAt(stickX, stickZ) + 0.03, stickZ, 0.035, 0.035, 0.2, bearing + idx, {});
    });
    ctx.emitter(
      gap.x - outX * 0.8,
      groundY + 0.6,
      gap.z - outZ * 0.8,
      9305978,
      0.35,
      7,
      {
        past: 0.3,
        present: 1,
      },
      {
        tag: 'fence-hole',
      },
    );
  }
  chainLinkTexture() {
    let canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    let g = canvas.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(220,220,220,1)';
    g.lineWidth = 2.2;
    let pitch = 128 / 6;
    for (let i = -6; i <= 12; i++) {
      g.beginPath();
      g.moveTo(i * pitch, 0);
      g.lineTo(i * pitch + 128, 128);
      g.stroke();
      g.beginPath();
      g.moveTo(i * pitch, 128);
      g.lineTo(i * pitch + 128, 0);
      g.stroke();
    }
    g.lineWidth = 3;
    for (let y of [4, 12]) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(128, y);
      g.stroke();
    }
    let tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }
  gate() {
    let ctx = this.ctx;
    let { x: gateX, z: gateZ, dir: dir } = FENCE_GATE;
    let yaw = Math.atan2(Math.cos(dir), Math.sin(dir));
    ctx.hm.heightAt(gateX, gateZ);
    let [boothX, boothZ] = BuildCtx.local(gateX, gateZ, yaw, 6.5, 0);
    let boothY = ctx.place(boothX, boothZ, yaw, ['plaster', 'concrete', 'trim', 'window', 'bulb']);
    let plaster = ctx.g('plaster');
    let concrete = ctx.g('concrete');
    ctx.g('trim');
    let windowPanes = ctx.g('window');
    let bulb = ctx.g('bulb');
    plaster.setColor(0.92, 0.9, 0.85);
    plaster.box(0, 1.35, 0, 2.6, 2.7, 2.6);
    concrete.setColor(0.6, 0.6, 0.6);
    concrete.box(0, 2.8, 0, 3.2, 0.2, 3.2);
    windowPanes.setExtra(0, 1);
    windowPanes.setColor(1, 1, 1);
    let paneUvs = [
      [0.51, 0.01],
      [0.99, 0.01],
      [0.99, 0.49],
      [0.51, 0.49],
    ];
    windowPanes.quad([-1, 1, 1.32], [1, 1, 1.32], [1, 2.2, 1.32], [-1, 2.2, 1.32], ...paneUvs);
    windowPanes.quad([-1.32, 1, -1], [-1.32, 1, 1], [-1.32, 2.2, 1], [-1.32, 2.2, -1], ...paneUvs);
    bulb.setColor(3, 2.6, 1.8);
    bulb.box(-1.4, 2.6, 1.3, 0.25, 0.15, 0.15);
    ctx.emitter(...[BuildCtx.local(boothX, boothZ, yaw, -1.4, 1.6)].map(([wx, wz]) => [wx, boothY + 2.6, wz])[0], 16767392, 0.9, 16);
    ctx.colliders.box(boothX, boothZ, 1.3, 1.3, yaw, boothY - 1, boothY + 3);
    ctx.place(gateX, gateZ, yaw, ['plain']);
    let plain = ctx.g('plain');
    plain.setColor(0.3, 0.3, 0.3);
    plain.box(4.6, 0.55, 0, 0.4, 1.1, 0.4);
    for (let i = 0; i < 9; i++) {
      plain.setColor(i % 2 ? 0.95 : 0.85, i % 2 ? 0.8 : 0.1, (i % 2, 0.1));
      plain.box(4.4 - i * 0.5 - 0.25, 1, 0, 0.5, 0.12, 0.08);
    }
    let [wallX, wallZ] = BuildCtx.local(gateX, gateZ, yaw, -6.5, -3);
    let wallY = ctx.place(wallX, wallZ, yaw, ['stone']);
    let stone = ctx.g('stone');
    stone.setColor(0.95, 0.9, 0.8);
    stone.box(0, 0.9, 0, 4.2, 1.8, 0.6);
    ctx.colliders.box(wallX, wallZ, 2.1, 0.3, yaw, wallY - 1, wallY + 1.8);
    let welcomeTex = ctx.tex.sign('קציר', {
      w: 512,
      h: 160,
      bg: '#e9dfc9',
      fg: '#2a3b1f',
      border: null,
      size: 96,
      sub: 'ברוכים הבאים',
    });
    let welcomeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 1.12),
      new THREE.MeshStandardMaterial({
        map: welcomeTex,
        roughness: 0.8,
      }),
    );
    let signGroup = new THREE.Group();
    welcomeSign.position.set(0, 1, -0.31);
    welcomeSign.rotation.y = Math.PI;
    signGroup.add(welcomeSign);
    signGroup.position.set(wallX, wallY, wallZ);
    signGroup.rotation.y = yaw;
    ctx.addMesh(signGroup);
    let [poleX, poleZ] = BuildCtx.local(gateX, gateZ, yaw, -9, 0);
    let poleY = ctx.place(poleX, poleZ, 0, ['trim']);
    ctx.g('trim').setColor(0.8, 0.8, 0.8);
    ctx.g('trim').cylinder(0, 0, 0, 0.05, 7, 6);
    let flagTex = this.flagTexture();
    let flag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 1.1, 8, 4),
      new THREE.MeshStandardMaterial({
        map: flagTex,
        side: 2,
        roughness: 0.9,
      }),
    );
    flag.position.set(poleX + 0.82, poleY + 6.4, poleZ);
    flag.name = 'flag';
    ctx.addMesh(flag);
    this.flag = flag;
  }
  flagTexture() {
    let canvas = document.createElement('canvas');
    canvas.width = 220;
    canvas.height = 160;
    let g = canvas.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 220, 160);
    g.fillStyle = '#0038b8';
    g.fillRect(0, 15, 220, 25);
    g.fillRect(0, 120, 220, 25);
    g.strokeStyle = '#0038b8';
    g.lineWidth = 5;
    for (let phase of [0, Math.PI]) {
      g.beginPath();
      for (let corner = 0; corner < 3; corner++) {
        let angle = phase - Math.PI / 2 + (corner * 2 * Math.PI) / 3;
        if (corner) {
          g.lineTo(110 + Math.cos(angle) * 26, 80 + Math.sin(angle) * 26);
        } else {
          g.moveTo(110 + Math.cos(angle) * 26, 80 + Math.sin(angle) * 26);
        }
      }
      g.closePath();
      g.stroke();
    }
    let tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  busStop() {
    let ctx = this.ctx;
    let { x: x, z: z } = PLACES.busStop;
    let rot = PLACES.busStop.rot;
    let groundY = ctx.place(x, z, rot, ['trim', 'wood', 'bulb', 'concrete']);
    let trim = ctx.g('trim');
    let wood = ctx.g('wood');
    let bulb = ctx.g('bulb');
    let concrete = ctx.g('concrete');
    concrete.setColor(0.7, 0.7, 0.68);
    concrete.box(0, 0.08, 0, 5, 0.16, 2.4);
    trim.setColor(0.25, 0.3, 0.35);
    for (let postX of [-2.2, 2.2]) {
      trim.box(postX, 1.35, -0.9, 0.08, 2.7, 0.08);
      trim.box(postX, 1.35, 0.9, 0.08, 2.7, 0.08);
    }
    trim.box(0, 2.75, 0, 5, 0.1, 2.3);
    trim.setColor(0.6, 0.65, 0.7);
    trim.box(0, 1.5, -0.95, 4.4, 2, 0.04);
    wood.setColor(0.8, 0.7, 0.55);
    wood.box(0, 0.48, -0.6, 3.6, 0.06, 0.45);
    bulb.setColor(1.6, 1.8, 2);
    bulb.box(0, 2.68, 0, 3, 0.04, 0.2);
    ctx.emitter(x, groundY + 2.6, z, 14674175, 0.7, 12);
    let [poleX, poleZ] = BuildCtx.local(x, z, rot, 2.8, 1);
    let poleY = ctx.place(poleX, poleZ, rot, ['trim']);
    trim.setColor(0.5, 0.5, 0.5);
    trim.cylinder(0, 0, 0, 0.05, 2.8, 6);
    let signTex = ctx.tex.sign('תחנת אוטובוס · קציר', {
      w: 512,
      h: 128,
      bg: '#f1f1f1',
      fg: '#1b1b1b',
      border: '#2a7a3a',
      size: 52,
    });
    let sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.28),
      new THREE.MeshStandardMaterial({
        map: signTex,
        side: 2,
      }),
    );
    sign.position.set(poleX, poleY + 2.6, poleZ);
    sign.rotation.y = rot;
    ctx.addMesh(sign);
    ctx.colliders.box(...BuildCtx.local(x, z, rot, 0, -0.95), 2.3, 0.1, rot, groundY - 1, groundY + 2.8);
    ctx.colliders.box(...BuildCtx.local(x, z, rot, 0, -0.6), 1.8, 0.25, rot, groundY - 1, groundY + 0.5);
  }
  playground() {
    let ctx = this.ctx;
    let { x: x, z: z } = PLACES.playground;
    let rot = 0.4;
    let groundY = ctx.place(x, z, rot, ['trim', 'plain', 'wood']);
    let trim = ctx.g('trim');
    let plain = ctx.g('plain');
    let wood = ctx.g('wood');
    trim.setColor(0.2, 0.45, 0.75);
    trim.box(-5, 1.25, -2.5, 0.1, 2.5, 0.1);
    trim.box(-5, 1.25, 0.5, 0.1, 2.5, 0.1);
    trim.box(-1, 1.25, -2.5, 0.1, 2.5, 0.1);
    trim.box(-1, 1.25, 0.5, 0.1, 2.5, 0.1);
    trim.box(-3, 2.5, -2.5, 4.1, 0.1, 0.1);
    trim.box(-3, 2.5, 0.5, 4.1, 0.1, 0.1);
    trim.box(-3, 2.5, -1, 4.1, 0.08, 0.08);
    for (let seatX of [-4, -2]) {
      trim.setColor(0.15, 0.15, 0.15);
      trim.box(seatX - 0.25, 1.65, -1, 0.02, 1.7, 0.02);
      trim.box(seatX + 0.25, 1.65, -1, 0.02, 1.7, 0.02);
      plain.setColor(0.1, 0.1, 0.1);
      plain.box(seatX, 0.8, -1, 0.6, 0.05, 0.25);
    }
    plain.setColor(0.85, 0.2, 0.15);
    plain.box(3, 1, 0, 1.6, 0.1, 1.6);
    trim.setColor(0.95, 0.75, 0.1);
    for (let legX of [2.25, 3.75]) {
      for (let legZ of [-0.75, 0.75]) {
        trim.box(legX, 1.1, legZ, 0.1, 2.2, 0.1);
      }
    }
    plain.setColor(0.2, 0.6, 0.3);
    plain.quad([2.3, 1.05, 0.8], [3.7, 1.05, 0.8], [3.7, 0.12, 3.6], [2.3, 0.12, 3.6]);
    plain.quad([3.7, 1, 0.8], [2.3, 1, 0.8], [2.3, 0.07, 3.6], [3.7, 0.07, 3.6]);
    plain.setColor(0.95, 0.75, 0.1);
    plain.quad([2.2, 2.2, -0.8], [3.8, 2.2, -0.8], [3, 3, 0], [3, 3, 0]);
    plain.quad([3.8, 2.2, 0.8], [2.2, 2.2, 0.8], [3, 3, 0], [3, 3, 0]);
    plain.setColor(0.9, 0.5, 0.1);
    plain.box(0.5, 0.55, 4, 0.3, 0.5, 0.8);
    wood.setColor(0.8, 0.7, 0.55);
    wood.box(-4, 0.45, 5, 2, 0.06, 0.45);
    ctx.boxLocal(
      {
        x: x,
        z: z,
        rot: rot,
        y: groundY,
      },
      -3,
      -1,
      4.4,
      3.4,
      -1,
      2.6,
      {
        tag: 'swings',
        noStand: true,
      },
    );
    ctx.boxLocal(
      {
        x: x,
        z: z,
        rot: rot,
        y: groundY,
      },
      3,
      0.4,
      1.8,
      1.8,
      -1,
      1.05,
      {
        tag: 'slide',
      },
    );
    let shadeSail = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshStandardMaterial({
        color: 15262936,
        side: 2,
        roughness: 1,
      }),
    );
    let positions = [];
    let cornerA = BuildCtx.local(x, z, rot, -6, -4);
    let cornerB = BuildCtx.local(x, z, rot, 6, -3);
    let cornerC = BuildCtx.local(x, z, rot, 0, 6);
    positions.push(cornerA[0], groundY + 4.2, cornerA[1], cornerB[0], groundY + 3.6, cornerB[1], cornerC[0], groundY + 4, cornerC[1]);
    shadeSail.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    shadeSail.geometry.computeVertexNormals();
    shadeSail.castShadow = true;
    ctx.addMesh(shadeSail);
  }
  court() {
    let ctx = this.ctx;
    let { x: x, z: z, w: width, d: depth } = PLACES.court;
    let rot = -0.38;
    let baseY = ctx.hm.heightAt(x, z);
    let canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 472;
    let g = canvas.getContext('2d');
    g.fillStyle = '#2f6b4e';
    g.fillRect(0, 0, 256, 472);
    g.fillStyle = '#9b3a2e';
    g.fillRect(14, 14, 228, 444);
    g.strokeStyle = '#f2f2f2';
    g.lineWidth = 3;
    g.strokeRect(14, 14, 228, 444);
    g.beginPath();
    g.moveTo(14, 236);
    g.lineTo(242, 236);
    g.stroke();
    g.beginPath();
    g.arc(128, 236, 34, 0, Math.PI * 2);
    g.stroke();
    for (let baselineY of [14, 458]) {
      g.beginPath();
      g.arc(128, baselineY, 120, baselineY < 100 ? 0 : Math.PI, baselineY < 100 ? Math.PI : Math.PI * 2);
      g.stroke();
      g.strokeRect(88, baselineY < 100 ? 14 : 362, 80, 96);
    }
    let courtTex = new THREE.CanvasTexture(canvas);
    courtTex.colorSpace = THREE.SRGBColorSpace;
    courtTex.anisotropy = 8;
    let surfaceGeo = new THREE.PlaneGeometry(width, depth, 6, 12);
    surfaceGeo.rotateX(-Math.PI / 2);
    let posAttr = surfaceGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      let [wx, wz] = BuildCtx.local(x, z, rot, posAttr.getX(i), posAttr.getZ(i));
      posAttr.setY(i, ctx.hm.heightAt(wx, wz) + 0.04 - baseY);
    }
    surfaceGeo.computeVertexNormals();
    let surface = new THREE.Mesh(
      surfaceGeo,
      new THREE.MeshStandardMaterial({
        map: courtTex,
        roughness: 0.75,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    surface.position.set(x, baseY, z);
    surface.rotation.y = rot;
    surface.receiveShadow = true;
    ctx.addMesh(surface);
    ctx.place(x, z, rot, ['trim']);
    let trim = ctx.g('trim');
    for (let end of [-1, 1]) {
      trim.setColor(0.25, 0.27, 0.3);
      trim.box(0, 1.6, end * (depth / 2 + 0.4), 0.14, 3.2, 0.14);
      trim.box(0, 3.1, end * (depth / 2 - 0.1), 0.1, 0.1, 1);
      trim.setColor(0.95, 0.95, 0.95);
      trim.box(0, 3.3, end * (depth / 2 - 0.6), 1.8, 1.05, 0.05);
      trim.setColor(0.9, 0.35, 0.05);
      trim.box(0, 3.05, end * (depth / 2 - 0.85), 0.45, 0.03, 0.45);
      let [poleX, poleZ] = BuildCtx.local(x, z, rot, 0, end * (depth / 2 + 0.4));
      ctx.colliders.circle(poleX, poleZ, 0.15, baseY - 1, baseY + 3.4);
    }
    for (let side of [-1, 1]) {
      trim.setColor(0.35, 0.4, 0.35);
      for (let i = 0; i <= 6; i++) {
        trim.box(side * (width / 2 + 0.6), 2, -depth / 2 + (i * depth) / 6, 0.08, 4, 0.08);
      }
      trim.box(side * (width / 2 + 0.6), 4, 0, 0.06, 0.06, depth);
      let [fenceX, fenceZ] = BuildCtx.local(x, z, rot, side * (width / 2 + 0.6), 0);
      ctx.colliders.box(fenceX, fenceZ, 0.06, depth / 2, rot, baseY - 1, baseY + 4, {
        seeThrough: true,
      });
    }
  }
}
