import * as THREE from 'three';
import { getBatikTexture, getNpcFaceTexture, getShirtWeaveTexture } from './textures';
import type { NpcAppearance } from './types';

export interface NpcRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  forearmL: THREE.Group;
  forearmR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  shinL: THREE.Group;
  shinR: THREE.Group;
  docProp: THREE.Mesh;
  phoneProp: THREE.Mesh;
  mugProp: THREE.Mesh;
  eyeGazeGroup: THREE.Group;
  eyelidsGroup: THREE.Group;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  detailObjects: THREE.Object3D[];
  shadowCasters: THREE.Mesh[];
}

// Shared low-poly smooth geometries to keep VRAM & draw overhead tiny on 8GB laptops
interface SharedNpcGeos {
  headSphere: THREE.SphereGeometry;
  facePlane: THREE.SphereGeometry;
  neckCyl: THREE.CylinderGeometry;
  maleTorso: THREE.CylinderGeometry;
  femaleTorso: THREE.CylinderGeometry;
  pelvisMale: THREE.CylinderGeometry;
  pelvisFemale: THREE.CylinderGeometry;
  skirtCone: THREE.CylinderGeometry;
  upperArm: THREE.CylinderGeometry;
  forearm: THREE.CylinderGeometry;
  handSphere: THREE.SphereGeometry;
  thigh: THREE.CylinderGeometry;
  shin: THREE.CylinderGeometry;
  shoe: THREE.BoxGeometry;
  collar: THREE.TorusGeometry;
  badge: THREE.BoxGeometry;
  lanyard: THREE.TorusGeometry;
  tie: THREE.BoxGeometry;
  glassesLens: THREE.TorusGeometry;
  glassesBridge: THREE.BoxGeometry;
  docProp: THREE.BoxGeometry;
  phoneProp: THREE.BoxGeometry;
  mugProp: THREE.CylinderGeometry;
  pupilDot: THREE.SphereGeometry;
  eyelidBar: THREE.BoxGeometry;
  browBar: THREE.BoxGeometry;
}

let sharedGeos: SharedNpcGeos | null = null;
const matCache = new Map<string, THREE.MeshStandardMaterial>();

function getSharedGeos(): SharedNpcGeos {
  if (sharedGeos) return sharedGeos;
  sharedGeos = {
    headSphere: new THREE.SphereGeometry(0.112, 16, 14),
    facePlane: new THREE.SphereGeometry(
      0.1145,
      14,
      12,
      Math.PI * 0.5 - 0.68,
      1.36,
      Math.PI * 0.24,
      Math.PI * 0.52,
    ),
    neckCyl: new THREE.CylinderGeometry(0.044, 0.05, 0.08, 10),
    maleTorso: new THREE.CylinderGeometry(0.195, 0.165, 0.44, 12),
    femaleTorso: new THREE.CylinderGeometry(0.162, 0.145, 0.42, 12),
    pelvisMale: new THREE.CylinderGeometry(0.162, 0.156, 0.14, 12),
    pelvisFemale: new THREE.CylinderGeometry(0.155, 0.175, 0.15, 12),
    skirtCone: new THREE.CylinderGeometry(0.155, 0.195, 0.44, 14),
    upperArm: new THREE.CylinderGeometry(0.046, 0.040, 0.27, 9),
    forearm: new THREE.CylinderGeometry(0.038, 0.032, 0.25, 9),
    handSphere: new THREE.SphereGeometry(0.038, 8, 8),
    thigh: new THREE.CylinderGeometry(0.068, 0.056, 0.40, 10),
    shin: new THREE.CylinderGeometry(0.052, 0.042, 0.40, 10),
    shoe: new THREE.BoxGeometry(0.088, 0.068, 0.205),
    collar: new THREE.TorusGeometry(0.068, 0.016, 6, 12),
    badge: new THREE.BoxGeometry(0.062, 0.088, 0.008),
    lanyard: new THREE.TorusGeometry(0.095, 0.008, 5, 14, Math.PI),
    tie: new THREE.BoxGeometry(0.036, 0.26, 0.012),
    glassesLens: new THREE.TorusGeometry(0.025, 0.0045, 6, 12),
    glassesBridge: new THREE.BoxGeometry(0.024, 0.006, 0.006),
    docProp: new THREE.BoxGeometry(0.21, 0.012, 0.27),
    phoneProp: new THREE.BoxGeometry(0.068, 0.132, 0.012),
    mugProp: new THREE.CylinderGeometry(0.038, 0.033, 0.095, 10),
    pupilDot: new THREE.SphereGeometry(0.0058, 6, 6),
    eyelidBar: new THREE.BoxGeometry(0.024, 0.014, 0.006),
    browBar: new THREE.BoxGeometry(0.028, 0.0055, 0.006),
  };
  return sharedGeos;
}

function getCachedMat(
  key: string,
  factory: () => THREE.MeshStandardMaterial,
): THREE.MeshStandardMaterial {
  let m = matCache.get(key);
  if (!m) {
    m = factory();
    matCache.set(key, m);
  }
  return m;
}

export function buildDetailedNpc(app: NpcAppearance): NpcRig {
  const g = getSharedGeos();
  const isFemale = app.gender === 'female';

  const root = new THREE.Group();
  root.scale.set(app.buildScale, app.heightScale, app.buildScale);

  // Materials (cached across NPCs with matching properties)
  const skinMat = getCachedMat(`skin_${app.skinTone}`, () =>
    new THREE.MeshStandardMaterial({
      color: app.skinTone,
      roughness: 0.62,
      metalness: 0.02,
    }),
  );

  const faceTex = getNpcFaceTexture(app);
  const faceMat = getCachedMat(
    `face_${app.gender}_${app.ageGroup}_${app.skinTone}_${app.expression ?? 'friendly'}_${app.hairColor}`,
    () =>
      new THREE.MeshStandardMaterial({
        map: faceTex,
        roughness: 0.58,
        metalness: 0.02,
      }),
  );

  const topMat =
    app.outfitType === 'batik' && app.batikVariant
      ? getCachedMat(`batik_${app.batikVariant}`, () =>
          new THREE.MeshStandardMaterial({
            map: getBatikTexture(app.batikVariant!),
            roughness: 0.72,
          }),
        )
      : getCachedMat(`shirt_${app.topColor}`, () =>
          new THREE.MeshStandardMaterial({
            map: getShirtWeaveTexture(app.topColor),
            roughness: 0.72,
          }),
        );

  const accentMat = getCachedMat(`acc_${app.accentColor}`, () =>
    new THREE.MeshStandardMaterial({ color: app.accentColor, roughness: 0.65 }),
  );
  const bottomMat = getCachedMat(`bot_${app.bottomColor}`, () =>
    new THREE.MeshStandardMaterial({ color: app.bottomColor, roughness: 0.78 }),
  );
  const shoeMat = getCachedMat(`shoe_${app.shoeColor}`, () =>
    new THREE.MeshStandardMaterial({ color: app.shoeColor, roughness: 0.36, metalness: 0.12 }),
  );
  const hairMat = getCachedMat(`hair_${app.hairColor}`, () =>
    new THREE.MeshStandardMaterial({ color: app.hairColor, roughness: 0.58 }),
  );
  const lanyardMat = getCachedMat(`lan_${app.lanyardColor}`, () =>
    new THREE.MeshStandardMaterial({ color: app.lanyardColor, roughness: 0.45 }),
  );
  const badgeMat = getCachedMat('id_badge_white', () =>
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }),
  );
  const glassesMat = getCachedMat('glasses_dark', () =>
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.65 }),
  );
  const docMat = getCachedMat('npc_doc_prop', () =>
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 }),
  );

  const detailObjects: THREE.Object3D[] = [];
  const shadowCasters: THREE.Mesh[] = [];

  // === HIPS PIVOT (y = 0.88m standing) ===
  const hips = new THREE.Group();
  hips.position.y = 0.88;
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(isFemale ? g.pelvisFemale : g.pelvisMale, bottomMat);
  pelvisMesh.scale.set(1, 1, 0.72);
  pelvisMesh.position.y = 0.02;
  hips.add(pelvisMesh);

  // Formal skirt overlay for female skirt outfits
  if (isFemale && app.bottomType === 'skirt') {
    const skirt = new THREE.Mesh(g.skirtCone, bottomMat);
    skirt.scale.set(1.04, 1, 0.78);
    skirt.position.y = -0.22;
    hips.add(skirt);
  }

  // === LEGS (Hip + Knee pivots for natural walking & sitting) ===
  const legSpread = isFemale ? 0.082 : 0.095;
  const makeLeg = (side: -1 | 1): { leg: THREE.Group; shin: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(side * legSpread, -0.02, 0);
    hips.add(leg);

    const thighMat = isFemale && app.bottomType === 'skirt' ? skinMat : bottomMat;
    const thighMesh = new THREE.Mesh(g.thigh, thighMat);
    thighMesh.position.y = -0.20;
    leg.add(thighMesh);

    const shin = new THREE.Group();
    shin.position.y = -0.40;
    leg.add(shin);

    const shinMesh = new THREE.Mesh(g.shin, thighMat);
    shinMesh.position.y = -0.20;
    shin.add(shinMesh);

    const shoeMesh = new THREE.Mesh(g.shoe, shoeMat);
    shoeMesh.position.set(0, -0.42, 0.042);
    shin.add(shoeMesh);

    return { leg, shin };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // === TORSO PIVOT ===
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const torsoMesh = new THREE.Mesh(isFemale ? g.femaleTorso : g.maleTorso, topMat);
  torsoMesh.scale.set(1.05, 1, 0.68);
  torsoMesh.position.y = 0.22;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  shadowCasters.push(torsoMesh);
  torso.add(torsoMesh);

  // Blazer lapels / uniform shoulder stripe
  if (app.outfitType === 'blazer') {
    for (const sx of [-0.075, 0.075]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.34, 0.025), accentMat);
      lapel.position.set(sx, 0.24, 0.115);
      lapel.rotation.z = sx > 0 ? -0.14 : 0.14;
      torso.add(lapel);
    }
  } else if (app.outfitType === 'uniform') {
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.194, 0.190, 0.045, 12),
      accentMat,
    );
    stripe.scale.set(1.06, 1, 0.69);
    stripe.position.set(0, 0.35, 0);
    torso.add(stripe);
  }

  // Collar
  const collar = new THREE.Mesh(g.collar, app.outfitType === 'uniform' ? accentMat : topMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.44, 0.005);
  torso.add(collar);
  detailObjects.push(collar);

  // Optional necktie (formal male staff)
  if (app.hasTie) {
    const tieMat = getCachedMat(`tie_${app.tieColor ?? 0x1e3a8a}`, () =>
      new THREE.MeshStandardMaterial({ color: app.tieColor ?? 0x1e3a8a, roughness: 0.45 }),
    );
    const tie = new THREE.Mesh(g.tie, tieMat);
    tie.position.set(0, 0.29, 0.128);
    torso.add(tie);
    detailObjects.push(tie);
  }

  // Corporate ID Card Lanyard + Badge on chest
  const lanyard = new THREE.Mesh(g.lanyard, lanyardMat);
  lanyard.rotation.z = Math.PI;
  lanyard.position.set(0, 0.42, 0.115);
  torso.add(lanyard);
  detailObjects.push(lanyard);

  const badge = new THREE.Mesh(g.badge, badgeMat);
  badge.position.set(0, 0.26, 0.132);
  torso.add(badge);
  detailObjects.push(badge);

  // === ARMS (Shoulder + Elbow pivots) ===
  const shoulderX = isFemale ? 0.195 : 0.23;
  const makeArm = (side: -1 | 1): { arm: THREE.Group; forearm: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(side * shoulderX, 0.40, 0);
    torso.add(arm);

    const upperMesh = new THREE.Mesh(g.upperArm, topMat);
    upperMesh.position.y = -0.13;
    arm.add(upperMesh);

    const forearm = new THREE.Group();
    forearm.position.y = -0.26;
    arm.add(forearm);

    // Short sleeves for uniform/smart_casual show forearms in skin tone; formal/batik/blazer keep sleeves
    const forearmMat =
      app.outfitType === 'uniform' || app.outfitType === 'smart_casual' ? skinMat : topMat;
    const lowerMesh = new THREE.Mesh(g.forearm, forearmMat);
    lowerMesh.position.y = -0.12;
    forearm.add(lowerMesh);

    const hand = new THREE.Mesh(g.handSphere, skinMat);
    hand.position.y = -0.255;
    forearm.add(hand);

    return { arm, forearm };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Handheld document/folder prop (hidden by default, shown when reading documents)
  const docProp = new THREE.Mesh(g.docProp, docMat);
  docProp.position.set(-0.04, -0.24, 0.10);
  docProp.rotation.x = 0.45;
  docProp.visible = false;
  rightArm.forearm.add(docProp);

  // Handheld office smartphone prop (shown during phone call animation)
  const phoneMat = getCachedMat('npc_phone_prop', () =>
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.55 }),
  );
  const phoneProp = new THREE.Mesh(g.phoneProp, phoneMat);
  phoneProp.position.set(-0.02, -0.25, 0.045);
  phoneProp.rotation.set(0.15, 0.2, 0.08);
  phoneProp.visible = false;
  rightArm.forearm.add(phoneProp);

  // Handheld coffee mug prop (shown during pantry coffee break)
  const mugMat = getCachedMat('npc_mug_prop', () =>
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.08 }),
  );
  const mugProp = new THREE.Mesh(g.mugProp, mugMat);
  mugProp.position.set(0.0, -0.255, 0.055);
  mugProp.rotation.x = Math.PI * 0.5;
  mugProp.visible = false;
  rightArm.forearm.add(mugProp);

  // === NECK & HEAD PIVOT ===
  const head = new THREE.Group();
  head.position.set(0, 0.46, 0);
  torso.add(head);

  const neck = new THREE.Mesh(g.neckCyl, skinMat);
  neck.position.y = 0.03;
  head.add(neck);

  const headMesh = new THREE.Mesh(g.headSphere, skinMat);
  headMesh.scale.set(0.96, 1.08, 0.98);
  headMesh.position.y = 0.16;
  head.add(headMesh);

  // Crisp procedural face patch wrapped smoothly onto the front of the head sphere
  const faceMesh = new THREE.Mesh(g.facePlane, faceMat);
  faceMesh.scale.set(0.96, 1.08, 0.98);
  faceMesh.position.set(0, 0.16, 0);
  head.add(faceMesh);

  // Dynamic eye pupils (subtle gaze shifts toward monitor, player, or coworker)
  const pupilMat = getCachedMat('npc_pupil_dark', () =>
    new THREE.MeshStandardMaterial({ color: 0x0b0b0f, roughness: 0.15 }),
  );
  const eyeGazeGroup = new THREE.Group();
  eyeGazeGroup.position.set(0, 0.168, 0.106);
  for (const ex of [-0.034, 0.034]) {
    const pupil = new THREE.Mesh(g.pupilDot, pupilMat);
    pupil.position.set(ex, 0, 0);
    eyeGazeGroup.add(pupil);
  }
  head.add(eyeGazeGroup);
  detailObjects.push(eyeGazeGroup);

  // Dynamic eyelids for natural staggered blinking (scaled on Y during blink)
  const eyelidsGroup = new THREE.Group();
  eyelidsGroup.position.set(0, 0.171, 0.1085);
  eyelidsGroup.visible = false;
  for (const ex of [-0.034, 0.034]) {
    const lid = new THREE.Mesh(g.eyelidBar, skinMat);
    lid.position.set(ex, 0, 0);
    eyelidsGroup.add(lid);
  }
  head.add(eyelidsGroup);

  // Dynamic eyebrows for subtle facial expression (friendly, focused, stressed, relieved)
  const browL = new THREE.Mesh(g.browBar, hairMat);
  browL.position.set(-0.035, 0.194, 0.103);
  head.add(browL);
  detailObjects.push(browL);

  const browR = new THREE.Mesh(g.browBar, hairMat);
  browR.position.set(0.035, 0.194, 0.103);
  head.add(browR);
  detailObjects.push(browR);

  // Subtle sculpted nose & ears for silhouette depth
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.032, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.148, 0.114);
  head.add(nose);
  detailObjects.push(nose);

  for (const sx of [-0.106, 0.106]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), skinMat);
    ear.scale.set(0.55, 1.1, 0.75);
    ear.position.set(sx, 0.158, 0.0);
    head.add(ear);
    detailObjects.push(ear);
  }

  // === HAIRSTYLES & HIJAB ===
  if (app.hairStyle === 'hijab') {
    const hijabMat = getCachedMat(`hijab_${app.hijabColor ?? 0x334155}`, () =>
      new THREE.MeshStandardMaterial({ color: app.hijabColor ?? 0x334155, roughness: 0.78 }),
    );
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 12), hijabMat);
    hood.scale.set(1.02, 1.08, 1.06);
    hood.position.set(0, 0.172, -0.018);
    head.add(hood);

    // Draped fabric over shoulders/neck
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.175, 0.22, 12), hijabMat);
    drape.position.set(0, 0.01, -0.01);
    head.add(drape);
  } else {
    // Hair cap
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat,
    );
    cap.scale.set(1.01, 1.05, 1.03);
    cap.position.set(0, 0.172, -0.008);
    head.add(cap);

    if (app.hairStyle === 'short_part' || app.hairStyle === 'slick_back') {
      const topSweep = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.15), hairMat);
      topSweep.position.set(0.015, 0.268, 0.015);
      topSweep.rotation.z = -0.1;
      head.add(topSweep);
    } else if (app.hairStyle === 'wavy_short') {
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), hairMat);
      tuft.scale.set(1.35, 0.7, 1.15);
      tuft.position.set(0, 0.27, 0.02);
      head.add(tuft);
    } else if (app.hairStyle === 'bob') {
      const backBob = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.18, 12), hairMat);
      backBob.position.set(0, 0.11, -0.045);
      head.add(backBob);
    } else if (app.hairStyle === 'long_straight') {
      const longBack = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.34, 0.09), hairMat);
      longBack.position.set(0, 0.04, -0.095);
      head.add(longBack);
    } else if (app.hairStyle === 'ponytail') {
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 0.24, 8), hairMat);
      tail.position.set(0, 0.10, -0.135);
      tail.rotation.x = 0.35;
      head.add(tail);
    } else if (app.hairStyle === 'bun') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), hairMat);
      bun.position.set(0, 0.22, -0.125);
      head.add(bun);
    }
  }

  // Optional Glasses
  if (app.hasGlasses) {
    const gGroup = new THREE.Group();
    gGroup.position.set(0, 0.165, 0.112);
    for (const sx of [-0.036, 0.036]) {
      const lens = new THREE.Mesh(g.glassesLens, glassesMat);
      if (app.glassesStyle === 'rect') lens.scale.set(1.2, 0.82, 1);
      lens.position.x = sx;
      gGroup.add(lens);
    }
    const bridge = new THREE.Mesh(g.glassesBridge, glassesMat);
    gGroup.add(bridge);
    head.add(gGroup);
    detailObjects.push(gGroup);
  }

  return {
    root,
    hips,
    torso,
    head,
    armL: leftArm.arm,
    armR: rightArm.arm,
    forearmL: leftArm.forearm,
    forearmR: rightArm.forearm,
    legL: leftLeg.leg,
    legR: rightLeg.leg,
    shinL: leftLeg.shin,
    shinR: rightLeg.shin,
    docProp,
    phoneProp,
    mugProp,
    eyeGazeGroup,
    eyelidsGroup,
    browL,
    browR,
    detailObjects,
    shadowCasters,
  };
}
