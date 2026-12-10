/* drive.js: test drive. Modelo "bicicleta cinemática" arcade-realista + colisões simples + câmeras. */
import * as THREE from 'three';
import { buildWorld } from './world.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export class Drive {
  constructor(renderer, input, sound) {
    this.r = renderer; this.input = input; this.sound = sound;
    this.world = buildWorld(renderer);
    this.scene = this.world.scene;
    this.camera = new THREE.PerspectiveCamera(60, 1, .08, 1600);
    this.camera.position.set(0, 3, -10);
    this.car = null; this.active = false;
    this.camMode = 0; this.camNames = ['Terceira pessoa', 'Capô', 'Cockpit'];
    this.camYawOff = 0; this.camYaw = 0; this.camPos = new THREE.Vector3(); this.shake = 0;
    this.hud = { speed: 0, camName: this.camNames[0], hb: false };
    this.t = 0;
    this.S = null;
    this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._e = new THREE.Euler();
    this.hornOn = false;
    this.events = []; // 'crash', 'cone'
  }
  setCar(car, params) {
    if (this.car) this.scene.remove(this.car.root);
    this.car = car; this.scene.add(car.root);
    const d = car.dims; this.P = Object.assign({
      vmax: 150 / 3.6, a0: 5, brake: 11, rev: 7, wb: d.wb, wr: d.wr, steerMax: .62, steerHi: .085, grip: 10, kind: 'ev'
    }, params);
    this.camModes = car.hasInterior ? 3 : 2;
    this.camMode = 0; this.reset();
  }
  reset() {
    this.S = { x: 0, z: -118, yaw: 0, vf: 0, vl: 0, steer: 0, yawRate: 0, pitch: 0, pitchV: 0, roll: 0, rollV: 0, heave: 0, heaveV: 0, wheelRot: 0, slip: 0, odo: 0 };
    this.camYaw = 0; this.camYawOff = 0; this.shake = 0; this.cooldown = 0;
    const W = this.world; W.coneList.forEach((c, i) => { if (c.hit) { c.x = c.ox; c.z = c.oz; c.y = 0; c.rx = c.rz = 0; c.hit = c.moving = false; W.writeCone(c, i); } }); W.cones.instanceMatrix.needsUpdate = true;
    if (this.car) { this.car.root.position.set(0, 0, this.S.z); this.car.root.rotation.y = 0; }
    this._snapCamera = true;
  }
  enter() { this.active = true; this.input.capture = true; this._snapCamera = true; }
  leave() { this.active = false; this.input.capture = false; this.sound && this.sound.silence(); }
  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  /* ---- passo de física ---- */
  step(h, inp) {
    const S = this.S, P = this.P;
    // esterço: limite cai com a velocidade
    const sp = Math.abs(S.vf);
    const maxSt = lerp(P.steerMax, P.steerHi, smooth(sp / 38));
    const target = -inp.steer * maxSt;
    const rate = Math.abs(target) > Math.abs(S.steer) ? 3.4 : 5.2;
    S.steer += clamp(target - S.steer, -rate * h, rate * h);
    // longitudinal
    let a = 0;
    const fwd = S.vf > .3, back = S.vf < -.3;
    if (inp.throttle > 0) {
      if (back && !inp.handbrake) a += P.brake * inp.throttle;
      else a += P.a0 * inp.throttle * Math.max(0, 1 - Math.pow(Math.max(S.vf, 0) / P.vmax, 2.2)) + 0.25 * inp.throttle;
    }
    if (inp.brake > 0) {
      if (fwd) a -= P.brake * inp.brake;
      else a -= P.a0 * .55 * inp.brake * Math.max(0, 1 - Math.pow(Math.max(-S.vf, 0) / P.rev, 2));
    }
    const hb = inp.handbrake;
    if (hb) a -= Math.sign(S.vf) * Math.min(3.2, sp / h * .5);
    // resistência
    const drag = .22 + .0011 * S.vf * S.vf; const coast = (inp.throttle < .02 && inp.brake < .02) ? .55 : 0;
    a -= Math.sign(S.vf) * Math.min(sp / h, drag + coast);
    S.vf += a * h;
    // lateral / guinada
    const delta = S.steer, wb = P.wb;
    let yawT = S.vf * Math.tan(delta) / wb;
    const aMax = hb ? 13 : 9.2, lim = aMax / Math.max(sp, 1);
    const understeer = Math.abs(yawT) > lim; yawT = clamp(yawT, -lim, lim);
    if (hb && sp > 7) yawT *= 1.55;
    S.yawRate = damp(S.yawRate, yawT, hb ? 6 : 14, h);
    S.yaw += S.yawRate * h;
    // grip: remove o componente lateral gradualmente (derrapagem leve no freio de mão)
    const grip = hb ? 1.3 : (understeer ? 5.5 : P.grip);
    S.vl += (-S.yawRate * S.vf * .0) * h; // termo reservado
    // a rotação do corpo gira o vetor velocidade: parte vira lateral
    S.vl -= S.vf * S.yawRate * h * (hb ? .55 : .0) * Math.sign(1);
    S.vl *= Math.exp(-grip * h);
    S.slip = clamp(Math.abs(S.vl) / 8 + (understeer ? .25 : 0) + (hb && sp > 7 ? .6 : 0), 0, 1);
    // integra posição (velocidade no mundo)
    const sy = Math.sin(S.yaw), cy = Math.cos(S.yaw);
    const vx = sy * S.vf + cy * S.vl, vz = cy * S.vf - sy * S.vl;
    S.x += vx * h; S.z += vz * h; S.odo += Math.abs(S.vf) * h;
    this._v.set(vx, 0, vz);
    this.aLat = S.yawRate * S.vf; this.aLong = a;
    this.collide(h, vx, vz);
  }

  collide(h, vx, vz) {
    const S = this.S, d = this.car.dims, W = this.world, rad = d.W * .5 * .92, l0 = d.rearZ + rad + .1, l2 = d.frontZ - rad - .1, ls = [l0, (l0 + l2) / 2, l2];
    const sy = Math.sin(S.yaw), cy = Math.cos(S.yaw);
    let impact = 0, nxs = 0, nzs = 0;
    const resolve = (px, pz, nx, nz, pen) => { S.x += nx * pen; S.z += nz * pen; nxs += nx; nzs += nz; };
    for (const l of ls) {
      const cx = S.x + sy * l, cz = S.z + cy * l;
      for (const c of W.colliders.circles) {
        const dx = cx - c.x, dz = cz - c.z; if (dx > 4 || dx < -4 || dz > 4 || dz < -4) continue;
        const rr = rad + c.r, d2 = dx * dx + dz * dz; if (d2 >= rr * rr) continue;
        const dist = Math.sqrt(d2) || .001, nx = dx / dist, nz = dz / dist; resolve(cx, cz, nx, nz, rr - dist); impact = Math.max(impact, 1);
      }
      for (const b of W.colliders.boxes) {
        if (cx < b.minX - rad || cx > b.maxX + rad || cz < b.minZ - rad || cz > b.maxZ + rad) continue;
        const qx = clamp(cx, b.minX, b.maxX), qz = clamp(cz, b.minZ, b.maxZ); let dx = cx - qx, dz = cz - qz, d2 = dx * dx + dz * dz;
        if (d2 >= rad * rad) continue;
        let nx, nz, pen;
        if (d2 > 1e-8) { const dist = Math.sqrt(d2); nx = dx / dist; nz = dz / dist; pen = rad - dist; }
        else { const l1 = cx - b.minX, l2 = b.maxX - cx, l3 = cz - b.minZ, l4 = b.maxZ - cz, m = Math.min(l1, l2, l3, l4); if (m === l1) { nx = -1; nz = 0; } else if (m === l2) { nx = 1; nz = 0; } else if (m === l3) { nx = 0; nz = -1; } else { nx = 0; nz = 1; } pen = rad + m; }
        resolve(cx, cz, nx, nz, pen); impact = Math.max(impact, 1);
      }
      // cones: empurra, não para o carro
      for (let i = 0; i < W.coneList.length; i++) {
        const c = W.coneList[i]; if (c.hit) continue;
        const dx = c.x - cx, dz = c.z - cz; if (dx > 3 || dx < -3 || dz > 3 || dz < -3) continue;
        if (dx * dx + dz * dz < (rad + .2) * (rad + .2)) {
          c.hit = true; c.moving = true; c.sx = c.x; const sp = Math.hypot(vx, vz), dist = Math.hypot(dx, dz) || 1;
          c.vx = vx * .8 + dx / dist * (2 + sp * .3); c.vz = vz * .8 + dz / dist * (2 + sp * .3); c.vy = 2.5 + sp * .25; c.ax = (Math.random() - .5) * 14; c.az = (Math.random() - .5) * 14;
          this.events.push({ t: 'cone', v: clamp(sp / 15, .2, 1) }); S.vf *= .985;
        }
      }
    }
    if (impact) {
      const n = Math.hypot(nxs, nzs) || 1, nx = nxs / n, nz = nzs / n;
      const vn = vx * nx + vz * nz;
      if (vn < 0) { // anula componente normal com pequena restituição
        const sy2 = Math.sin(S.yaw), cy2 = Math.cos(S.yaw);
        const bounce = -vn * .25, vf0 = S.vf, vl0 = S.vl;
        const vfN = nx * sy2 + nz * cy2, vlN = nx * cy2 - nz * sy2; // normal em eixos do carro
        S.vf += vfN * (-vn + bounce); S.vl += vlN * (-vn + bounce); S.vf *= .93;
        const imp = Math.min(1, -vn / 14);
        if (-vn > 1.2 && this.cooldown <= 0) { this.events.push({ t: 'crash', v: imp }); this.cooldown = .25; this.shake = Math.max(this.shake, imp); S.pitchV += (vf0 > 0 ? 1 : -1) * 2.5 * imp; S.rollV += vlN * 3 * imp; }
      }
    }
    this.cooldown -= h;
  }

  stepCones(dt) {
    const W = this.world; let dirty = false;
    for (let i = 0; i < W.coneList.length; i++) {
      const c = W.coneList[i]; if (!c.moving) continue; dirty = true;
      c.vy -= 16 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; c.rx += c.ax * dt; c.rz += c.az * dt;
      if (c.y <= 0) { c.y = 0; if (c.vy < -1.2) { c.vy *= -.35; c.vx *= .7; c.vz *= .7; c.ax *= .6; c.az *= .6; } else { c.vy = 0; c.vx *= Math.exp(-3 * dt); c.vz *= Math.exp(-3 * dt); c.ax *= Math.exp(-4 * dt); c.az *= Math.exp(-4 * dt); if (Math.hypot(c.vx, c.vz) < .1) { c.moving = false; c.rx = Math.round(c.rx / 1.5708) * 1.5708 * .85; c.rz = Math.round(c.rz / 1.5708) * 1.5708 * .85; } } }
      W.writeCone(c, i);
    }
    if (dirty) W.cones.instanceMatrix.needsUpdate = true;
  }

  update(dt) {
    dt = Math.min(dt, 1 / 15); const inp = this.input.state, S = this.S, car = this.car, P = this.P;
    this.t += dt;
    if (this.input.pressed.has('camera')) { this.camMode = (this.camMode + 1) % this.camModes; this.hud.camName = this.camNames[this.camMode]; this._snapCamera = true; }
    if (this.input.pressed.has('lights')) car.setLights(!car.lightsOn);
    if (this.input.pressed.has('reset')) this.reset();
    const n = Math.max(1, Math.ceil(dt / (1 / 100))), h = dt / n;
    for (let i = 0; i < n; i++) this.step(h, inp);
    this.stepCones(dt);
    // suspensão (molas em pitch, roll, heave)
    const k = 120, c = 14;
    const pitchT = clamp(-this.aLong * .0075, -.05, .05) + 0, rollT = clamp(this.aLat * .0042, -.06, .06) * (P.kind === 'ev' && car.dims.L < 4 ? 1.25 : 1);
    S.pitchV += (-k * (S.pitch - pitchT) - c * S.pitchV) * dt; S.pitch += S.pitchV * dt;
    S.rollV += (-k * (S.roll - rollT) - c * S.rollV) * dt; S.roll += S.rollV * dt;
    const bump = Math.sin(S.odo * 1.7) * .0006 * Math.min(1, Math.abs(S.vf) / 12) + Math.sin(S.odo * 4.3) * .0004 * Math.min(1, Math.abs(S.vf) / 20);
    S.heaveV += (-k * 1.4 * (S.heave - bump) - c * 1.2 * S.heaveV) * dt; S.heave += S.heaveV * dt;
    // aplica no carro
    car.root.position.set(S.x, 0, S.z); car.root.rotation.y = S.yaw;
    this._e.set(S.pitch, 0, S.roll, 'XZY'); this._q.setFromEuler(this._e); car.chassis.quaternion.copy(this._q);
    this._v.set(0, .5, 0); const pr = this._v.clone().applyQuaternion(this._q); car.chassis.position.set(-pr.x, .5 - pr.y + S.heave, -pr.z);
    car.setSteer(S.steer * 1.0);
    car.spinWheels(S.vf / car.dims.wr * dt);
    car.setBrake(inp.brake > .05 && S.vf > .3 || inp.handbrake);
    // háptico e som
    const spn = Math.abs(S.vf) / P.vmax;
    this.input.rumble(.0, Math.min(.35, spn * .25 * inp.throttle + S.slip * .5), 70);
    for (const e of this.events) { if (e.t === 'crash') { this.input.rumble(.35 + e.v * .65, .5 + e.v * .5, 160 + e.v * 160); this.sound.thump(e.v); } else this.input.rumble(.0, .55, 70); }
    this.events.length = 0;
    this.sound.update(spn, inp.throttle, S.slip, true); this.sound.horn(inp.horn);
    this.world.follow(S.x, S.z);
    this.updateCamera(dt, inp);
    this.hud.speed = Math.abs(S.vf) * 3.6; this.hud.hb = inp.handbrake; this.hud.steer = S.steer; this.hud.throttle = inp.throttle; this.hud.brake = inp.brake; this.hud.rev = S.vf < -.3;
    this.shake = Math.max(0, this.shake - dt * 2.5);
  }

  updateCamera(dt, inp) {
    const S = this.S, cam = this.camera, d = this.car.dims, spn = Math.abs(S.vf) / this.P.vmax;
    // órbita pelo analógico direito (volta ao centro ao soltar)
    if (Math.abs(inp.camX) > .02) this.camYawOff = clamp(this.camYawOff - inp.camX * 2.2 * dt, -Math.PI, Math.PI);
    else this.camYawOff = damp(this.camYawOff, 0, 1.6, dt);
    const snap = this._snapCamera; this._snapCamera = false;
    // yaw da câmera segue o carro com atraso (e olha para o vetor velocidade quando derrapa)
    let tgt = S.yaw; let dy = Math.atan2(Math.sin(tgt - this.camYaw), Math.cos(tgt - this.camYaw));
    this.camYaw += dy * (snap ? 1 : 1 - Math.exp(-(3.2 + spn * 2) * dt));
    const shk = this.shake * .12;
    let fov = 58 + spn * 16;
    if (this.camMode === 0) {
      const dist = d.L * .95 + 3.4 + spn * 1.2, hgt = d.H + .75 - spn * .2, ang = this.camYaw + this.camYawOff;
      const px = S.x - Math.sin(ang) * dist, pz = S.z - Math.cos(ang) * dist;
      if (snap) this.camPos.set(px, hgt, pz); else { this.camPos.x = damp(this.camPos.x, px, 9, dt); this.camPos.z = damp(this.camPos.z, pz, 9, dt); this.camPos.y = damp(this.camPos.y, hgt, 5, dt); }
      cam.position.set(this.camPos.x + (Math.random() - .5) * shk, this.camPos.y + (Math.random() - .5) * shk, this.camPos.z);
      const lookD = 5 + spn * 6; cam.lookAt(S.x + Math.sin(S.yaw) * lookD, d.H * .55, S.z + Math.cos(S.yaw) * lookD);
    } else {
      const car = this.car, zz = this.camMode === 1 ? d.frontZ - 1.15 : d.rearZ + d.L * .44, yy = this.camMode === 1 ? d.H * .72 : d.H * .74, xx = this.camMode === 1 ? 0 : .36;
      const lp = new THREE.Vector3(xx, yy, zz).applyQuaternion(car.chassis.quaternion).add(car.chassis.position);
      const sy = Math.sin(S.yaw), cy = Math.cos(S.yaw);
      cam.position.set(S.x + sy * lp.z + cy * lp.x, lp.y, S.z + cy * lp.z - sy * lp.x);
      cam.rotation.order = 'YXZ'; cam.rotation.set(-S.pitch * .6 + (Math.random() - .5) * shk * .1, S.yaw + Math.PI + this.camYawOff, -S.roll * .6);
      fov = 66 + spn * 10;
    }
    if (Math.abs(cam.fov - fov) > .01) { cam.fov = damp(cam.fov, fov, 4, dt); cam.updateProjectionMatrix(); }
  }
}
