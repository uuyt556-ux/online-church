/* ============================================================
   모두의메타교회 — 아바타 빌더 & 3D 포즈 애니메이션
   SD 스타일 캐릭터: 걷기 · 기도(무릎) · 찬양 · 아멘 · 앉기 ·
   헌금 · 촛불 · 종 울리기 · 말씀 뽑기 · 설교(목사 NPC)
   ============================================================ */
import * as THREE from '../vendor/three.module.min.js';

const SKIN = 0xf7d0b4;
const PANTS = 0x2f3850;
const SHOES = 0x3a2a1e;

function std(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02, ...extra });
}

export function buildAvatar(lookIn = {}, opts = {}) {
  const look = { hair: 'short', hairColor: 0x2b2118, outfit: 0x2e4a7d, accessory: 'none', ...lookIn };
  const scale = opts.scale || 1;

  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const matSkin = std(SKIN, { roughness: 0.65 });
  const matHair = std(look.hairColor, { roughness: 0.6 });
  const matOutfit = std(look.outfit, { roughness: 0.72 });
  const matPants = std(PANTS);
  const matShoes = std(SHOES);

  /* ── 다리 ── */
  const legGeo = new THREE.CapsuleGeometry(0.105, 0.56, 4, 10);
  const shoeGeo = new THREE.BoxGeometry(0.2, 0.13, 0.34);
  function makeLeg(side) {
    const g = new THREE.Group();
    g.position.set(side * 0.17, 0.88, 0);
    const leg = new THREE.Mesh(legGeo, matPants);
    leg.position.y = -0.39;
    leg.castShadow = true;
    g.add(leg);
    const shoe = new THREE.Mesh(shoeGeo, matShoes);
    shoe.position.set(0, -0.79, 0.06);
    shoe.castShadow = true;
    g.add(shoe);
    return g;
  }
  const legL = makeLeg(-1), legR = makeLeg(1);
  rig.add(legL, legR);

  /* ── 몸통 ── */
  const torso = new THREE.Group();
  torso.position.y = 0.88;
  rig.add(torso);

  const bodyGeo = new THREE.CapsuleGeometry(0.30, 0.28, 6, 16);
  const body = new THREE.Mesh(bodyGeo, matOutfit);
  body.position.y = 0.36;
  body.scale.set(1.1, 0.92, 0.86);
  body.castShadow = true;
  torso.add(body);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.185, 0.07, 16), std(0xfff6e8));
  collar.position.y = 0.735;
  if (!opts.lowDetail) torso.add(collar);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.34, 0.07, 18), std(0x1e2536));
  belt.position.y = 0.05;
  belt.scale.set(1.08, 1, 0.86);
  if (!opts.lowDetail) torso.add(belt);

  /* ── 머리 ── */
  const head = new THREE.Group();
  head.position.y = 0.80;
  torso.add(head);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.30, 26, 20), matSkin);
  headMesh.position.y = 0.24;
  headMesh.scale.set(1, 1.03, 0.97);
  headMesh.castShadow = true;
  head.add(headMesh);

  /* 얼굴 */
  const matEye = std(0x2a2019, { roughness: 0.3 });
  const eyeGeo = new THREE.SphereGeometry(0.047, 12, 10);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, matEye);
    eye.position.set(s * 0.105, 0.26, 0.268);
    eye.scale.set(1, 1.28, 0.55);
    head.add(eye);
    if (opts.lowDetail) continue;
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), std(0xffffff, { roughness: 0.2 }));
    shine.position.set(s * 0.105 + 0.015, 0.29, 0.29);
    head.add(shine);
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), std(0xf3a998));
    blush.position.set(s * 0.185, 0.155, 0.232);
    blush.scale.set(1, 0.55, 0.25);
    head.add(blush);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.012, 6, 14, Math.PI), matEye);
  mouth.position.set(0, 0.145, 0.283);
  mouth.rotation.z = Math.PI;
  head.add(mouth);

  /* ── 머리카락 (스타일별 그룹) ── */
  const hairGroup = new THREE.Group();
  head.add(hairGroup);
  const capGeo = new THREE.SphereGeometry(0.325, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56);

  function buildHair(style) {
    while (hairGroup.children.length) hairGroup.remove(hairGroup.children[0]);
    const cap = new THREE.Mesh(capGeo, matHair);
    cap.position.set(0, 0.255, -0.015);
    cap.rotation.x = -0.16;
    cap.castShadow = true;
    hairGroup.add(cap);
    /* 앞머리 */
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), matHair);
    fringe.position.set(0, 0.42, 0.15);
    fringe.scale.set(1.35, 0.5, 0.72);
    hairGroup.add(fringe);
    if (style === 'long') {
      const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.46, 4, 12), matHair);
      back.position.set(0, -0.1, -0.19);
      back.scale.set(1.35, 1, 0.5);
      back.castShadow = true;
      hairGroup.add(back);
      for (const s of [-1, 1]) {
        const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.36, 4, 10), matHair);
        side.position.set(s * 0.275, 0.02, 0.0);
        side.castShadow = true;
        hairGroup.add(side);
      }
    } else if (style === 'bun') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), matHair);
      bun.position.set(0, 0.5, -0.17);
      bun.castShadow = true;
      hairGroup.add(bun);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.025, 8, 16), std(0xf4c964, { metalness: 0.5, roughness: 0.3 }));
      tie.position.set(0, 0.455, -0.16);
      tie.rotation.x = 1.05;
      hairGroup.add(tie);
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), matHair);
      back.position.set(0, 0.08, -0.16);
      back.scale.set(1.3, 1.05, 0.62);
      hairGroup.add(back);
    } else if (style === 'wave') {
      for (const s of [-1, 1]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), matHair);
        puff.position.set(s * 0.265, 0.14, -0.03);
        puff.castShadow = true;
        hairGroup.add(puff);
        const puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), matHair);
        puff2.position.set(s * 0.24, -0.02, -0.12);
        hairGroup.add(puff2);
      }
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.235, 16, 12), matHair);
      back.position.set(0, 0.07, -0.15);
      back.scale.set(1.3, 1.0, 0.66);
      hairGroup.add(back);
    }
  }
  buildHair(look.hair);

  /* ── 액세서리 ── */
  const accGroup = new THREE.Group();
  head.add(accGroup);
  const accTorso = new THREE.Group();
  torso.add(accTorso);

  function buildAccessory(id) {
    while (accGroup.children.length) accGroup.remove(accGroup.children[0]);
    while (accTorso.children.length) accTorso.remove(accTorso.children[0]);
    if (id === 'glasses') {
      const m = std(0x2c2a28, { metalness: 0.6, roughness: 0.3 });
      const rg = new THREE.TorusGeometry(0.088, 0.014, 8, 20);
      for (const s of [-1, 1]) {
        const lens = new THREE.Mesh(rg, m);
        lens.position.set(s * 0.105, 0.26, 0.305);
        accGroup.add(lens);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.3), m);
        arm.position.set(s * 0.285, 0.275, 0.16);
        accGroup.add(arm);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.016, 0.016), m);
      bridge.position.set(0, 0.275, 0.308);
      accGroup.add(bridge);
    } else if (id === 'beret') {
      const beret = new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 12), std(0xb02a3a, { roughness: 0.8 }));
      beret.scale.set(1.05, 0.42, 1.05);
      beret.position.set(0.04, 0.5, -0.01);
      beret.rotation.z = -0.18;
      beret.castShadow = true;
      accGroup.add(beret);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 8), std(0xb02a3a));
      stem.position.set(0.05, 0.65, -0.01);
      accGroup.add(stem);
    } else if (id === 'scarf') {
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.075, 10, 22), std(0xd9a94e, { roughness: 0.9 }));
      scarf.position.y = 0.66;
      scarf.rotation.x = Math.PI / 2;
      scarf.scale.set(1.12, 1.05, 1);
      accTorso.add(scarf);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.07), std(0xd9a94e, { roughness: 0.9 }));
      tail.position.set(0.17, 0.45, 0.27);
      tail.rotation.z = -0.12;
      accTorso.add(tail);
    } else if (id === 'cross') {
      const gold = std(0xffcf5a, { metalness: 0.7, roughness: 0.25, emissive: 0x6a4a10, emissiveIntensity: 0.35 });
      const chain = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.012, 6, 20), std(0xe8c46a, { metalness: 0.6, roughness: 0.3 }));
      chain.position.set(0, 0.66, 0.05);
      chain.rotation.x = 1.2;
      accTorso.add(chain);
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.15, 0.02), gold);
      v.position.set(0, 0.5, 0.27);
      accTorso.add(v);
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.035, 0.02), gold);
      h.position.set(0, 0.53, 0.27);
      accTorso.add(h);
    } else if (id === 'flower') {
      const petal = std(0xff9ec2, { roughness: 0.6, emissive: 0x5a2030, emissiveIntensity: 0.25 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), petal);
        p.position.set(0.24 + Math.cos(a) * 0.05, 0.42 + Math.sin(a) * 0.05, 0.17);
        p.scale.set(1, 1, 0.5);
        accGroup.add(p);
      }
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), std(0xffd45a));
      c.position.set(0.24, 0.42, 0.2);
      accGroup.add(c);
    }
  }
  buildAccessory(look.accessory);

  /* ── 팔 ── */
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.375, 0.60, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.086, 0.24, 4, 10), matOutfit);
    upper.position.y = -0.18;
    upper.castShadow = true;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.38;
    shoulder.add(elbow);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.073, 0.2, 4, 10), matOutfit);
    fore.position.y = -0.14;
    fore.castShadow = true;
    elbow.add(fore);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.078, 0.05, 12), std(0xfff6e8));
    cuff.position.y = -0.28;
    if (!opts.lowDetail) elbow.add(cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), matSkin);
    hand.position.y = -0.35;
    hand.castShadow = true;
    elbow.add(hand);
    return { shoulder, elbow };
  }
  const armL = makeArm(-1), armR = makeArm(1);
  torso.add(armL.shoulder, armR.shoulder);

  /* ── 포즈 채널 ── */
  const cur = {
    rigY: 0, rigZ: 0, torsoX: 0, torsoY: 0, torsoZ: 0, headX: 0, headY: 0,
    aLx: 0.04, aLy: 0, aLz: 0.08, aRx: 0.04, aRy: 0, aRz: -0.08,
    eL: -0.12, eR: -0.12, lL: 0, lLz: 0, lR: 0, lRz: 0
  };
  const tar = { ...cur };

  let state = 'idle';
  let stateT = 0;
  let walkT = 0;
  let rate = 10;
  let seatDrop = -0.30;

  function setState(s, snap = false) {
    if (state === s && !snap) { return; }
    state = s;
    stateT = 0;
    rate = snap ? 26 : 9;
  }

  function computeTarget(t, speed) {
    const o = tar;
    o.rigY = 0; o.rigZ = 0; o.torsoX = 0; o.torsoY = 0; o.torsoZ = 0; o.headX = 0; o.headY = 0;
    o.aLx = 0.04; o.aLy = 0; o.aLz = 0.08; o.aRx = 0.04; o.aRy = 0; o.aRz = -0.08;
    o.eL = -0.12; o.eR = -0.12; o.lL = 0; o.lLz = 0; o.lR = 0; o.lRz = 0;

    if (state === 'walk') {
      walkT += 0.0018 * speed; /* speed: m/s → phase rate */
      const ph = walkT;
      const amp = Math.min(1, speed / 4.4);
      o.lL = Math.sin(ph) * 0.62 * amp;
      o.lR = -Math.sin(ph) * 0.62 * amp;
      o.aLx = -Math.sin(ph) * 0.5 * amp;
      o.aRx = Math.sin(ph) * 0.5 * amp;
      o.eL = -0.3; o.eR = -0.3;
      o.rigY = Math.abs(Math.sin(ph)) * 0.05 * amp;
      o.torsoX = 0.07 * amp;
      o.torsoZ = Math.sin(ph) * 0.04 * amp;
    } else if (state === 'pray') {
      o.rigY = -0.44;
      o.lL = 1.36; o.lR = 1.36; o.lLz = 0.08; o.lRz = -0.08;
      o.torsoX = 0.26 + Math.sin(t * 1.3) * 0.02;
      o.headX = 0.22;
      o.aLx = -1.15; o.aLz = 0.44; o.aRx = -1.15; o.aRz = -0.44;
      o.eL = -1.38; o.eR = -1.38;
    } else if (state === 'praise') {
      const sw = Math.sin(t * 2.3);
      o.aLz = -2.45 + sw * 0.16;
      o.aRz = 2.45 + sw * 0.16;
      o.aLx = -0.18; o.aRx = -0.18;
      o.eL = -0.28; o.eR = -0.28;
      o.torsoZ = sw * 0.07;
      o.headX = -0.2;
      o.rigY = Math.abs(sw) * 0.05;
    } else if (state === 'amen') {
      o.aRz = 2.55; o.aRx = -0.18; o.eR = -0.12;
      o.aLx = -0.55; o.aLz = 0.3; o.eL = -1.2;
      o.headX = -0.06;
    } else if (state === 'sit') {
      o.rigY = seatDrop;
      o.lL = -1.46; o.lR = -1.46; o.lLz = 0.1; o.lRz = -0.1;
      o.aLx = -0.55; o.aRx = -0.55; o.aLz = 0.14; o.aRz = -0.14;
      o.eL = -0.78; o.eR = -0.78;
      o.torsoX = 0.03 + Math.sin(t * 1.4) * 0.012;
      o.headX = 0.03;
    } else if (state === 'offer') {
      o.aLx = -1.35; o.aLz = 0.38; o.aRx = -1.35; o.aRz = -0.38;
      o.eL = -0.36; o.eR = -0.36;
      o.torsoX = 0.14; o.headX = 0.06;
    } else if (state === 'candle') {
      o.aRx = -1.3; o.aRz = -0.18; o.eR = -0.45;
      o.aLx = -0.35; o.aLz = 0.2; o.eL = -0.7;
      o.torsoX = 0.12; o.headX = 0.14;
    } else if (state === 'verse') {
      o.aRx = -1.25; o.aRz = -0.15; o.eR = -0.4;
      o.aLx = -0.3; o.aLz = 0.2; o.eL = -0.65;
      o.torsoX = 0.12; o.headX = 0.12;
    } else if (state === 'ring') {
      const pull = Math.sin(t * 6.2);
      o.aLz = -2.05; o.aRz = 2.05;
      o.aLx = -0.35 - pull * 0.45; o.aRx = -0.35 - pull * 0.45;
      o.eL = -0.4 - pull * 0.3; o.eR = -0.4 - pull * 0.3;
      o.torsoX = 0.08 + pull * 0.08;
      o.headX = -0.28;
    } else if (state === 'preach') {
      const sw = Math.sin(t * 1.6);
      o.aRx = -1.0 + sw * 0.35; o.aRz = -0.22; o.eR = -0.95 - sw * 0.2;
      o.aLx = -0.55; o.aLz = 0.18; o.eL = -1.05;
      o.torsoX = Math.sin(t * 1.1) * 0.035;
      o.torsoY = Math.sin(t * 0.7) * 0.12;
      o.headY = Math.sin(t * 0.55) * 0.22;
      o.rigY = Math.sin(t * 1.6) * 0.015;
    } else {
      /* idle */
      const br = Math.sin(t * 1.7);
      o.rigY = br * 0.012;
      o.torsoX = br * 0.014;
      o.headY = Math.sin(t * 0.5) * 0.08;
      o.aLz = 0.08 + br * 0.015;
      o.aRz = -0.08 - br * 0.015;
    }
  }

  function update(dt, t, speed = 0, extra = {}) {
    stateT += dt;
    if (state === 'walk') walkT += dt * 4.4 * Math.min(1.4, speed / 4.4) * 2.6;
    if (extra.seatDrop !== undefined) seatDrop = extra.seatDrop;
    computeTarget(t, speed);
    const k = 1 - Math.exp(-dt * rate);
    for (const key in cur) {
      cur[key] += (tar[key] - cur[key]) * k;
    }
    rig.position.y = cur.rigY;
    rig.position.z = cur.rigZ;
    torso.rotation.x = cur.torsoX;
    torso.rotation.y = cur.torsoY;
    torso.rotation.z = cur.torsoZ;
    head.rotation.x = cur.headX;
    head.rotation.y = cur.headY;
    armL.shoulder.rotation.set(cur.aLx, cur.aLy, cur.aLz);
    armR.shoulder.rotation.set(cur.aRx, cur.aRy, cur.aRz);
    armL.elbow.rotation.x = cur.eL;
    armR.elbow.rotation.x = cur.eR;
    legL.rotation.set(cur.lL, 0, cur.lLz);
    legR.rotation.set(cur.lR, 0, cur.lRz);
  }

  function setLook(patch) {
    Object.assign(look, patch);
    if (patch.hair) buildHair(look.hair);
    if (patch.hairColor !== undefined) matHair.color.set(look.hairColor);
    if (patch.outfit !== undefined) matOutfit.color.set(look.outfit);
    if (patch.accessory !== undefined) buildAccessory(look.accessory);
  }

  root.scale.setScalar(scale);
  return {
    root, rig, torso, head, parts: { legL, legR, armL, armR, hairGroup, accGroup },
    look, setState, update, setLook,
    getState: () => state,
    getStateT: () => stateT
  };
}

/* 손 위치(월드 좌표) — 소품이 손에 들리도록 */
export function handWorldPos(avatar, side = 1) {
  const arm = side < 0 ? avatar.parts.armL : avatar.parts.armR;
  const v = new THREE.Vector3();
  arm.elbow.getWorldPosition(v);
  v.y -= 0.34;
  return v;
}
