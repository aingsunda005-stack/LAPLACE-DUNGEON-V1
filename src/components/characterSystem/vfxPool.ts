import * as THREE from 'three';

export type VfxBurstKind = 'skill' | 'ultimate' | 'levelup';

interface PooledVfxSlot {
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  pillarMesh: THREE.Mesh;
  pillarMat: THREE.MeshBasicMaterial;
  sparks: THREE.Mesh[];
  sparkDirs: THREE.Vector3[];
  sparkMat: THREE.MeshBasicMaterial;
  active: boolean;
  age: number;
  duration: number;
  maxScale: number;
  kind: VfxBurstKind;
}

/**
 * Allocation-free Three.js VFX Object Pool matching Unity SkillExecutor.cs pooling architecture.
 */
export class VfxPoolManager {
  private readonly slots: PooledVfxSlot[] = [];
  private readonly sharedRingGeo: THREE.TorusGeometry;
  private readonly sharedPillarGeo: THREE.CylinderGeometry;
  private readonly sharedSparkGeo: THREE.OctahedronGeometry;

  constructor(private readonly scene: THREE.Scene, poolSize = 8) {
    this.sharedRingGeo = new THREE.TorusGeometry(0.65, 0.038, 10, 36);
    this.sharedPillarGeo = new THREE.CylinderGeometry(0.42, 0.72, 2.5, 20, 1, true);
    this.sharedSparkGeo = new THREE.OctahedronGeometry(0.075, 0);

    for (let i = 0; i < poolSize; i += 1) {
      const group = new THREE.Group();
      group.visible = false;

      const ringMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(this.sharedRingGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      group.add(ringMesh);

      const pillarMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pillarMesh = new THREE.Mesh(this.sharedPillarGeo, pillarMat);
      pillarMesh.position.y = 1.25;
      group.add(pillarMesh);

      const sparkMat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const sparks: THREE.Mesh[] = [];
      const sparkDirs: THREE.Vector3[] = [];
      const sparkCount = 8;
      for (let s = 0; s < sparkCount; s += 1) {
        const angle = (s / sparkCount) * Math.PI * 2;
        const spark = new THREE.Mesh(this.sharedSparkGeo, sparkMat);
        group.add(spark);
        sparks.push(spark);
        sparkDirs.push(new THREE.Vector3(Math.cos(angle), 0.7 + (s % 3) * 0.28, Math.sin(angle)));
      }

      this.scene.add(group);
      this.slots.push({
        group,
        ringMesh,
        ringMat,
        pillarMesh,
        pillarMat,
        sparks,
        sparkDirs,
        sparkMat,
        active: false,
        age: 0,
        duration: 0.9,
        maxScale: 2.2,
        kind: 'skill',
      });
    }
  }

  public acquireEffect(
    origin: { x: number; y: number; z: number },
    colorHex: string,
    kind: VfxBurstKind = 'skill'
  ): void {
    let slot = this.slots.find((s) => !s.active);
    if (!slot) {
      slot = this.slots.reduce((oldest, candidate) =>
        candidate.age > oldest.age ? candidate : oldest
      );
    }

    slot.active = true;
    slot.age = 0;
    slot.kind = kind;
    slot.duration = kind === 'ultimate' ? 1.45 : kind === 'levelup' ? 1.3 : 0.85;
    slot.maxScale = kind === 'ultimate' ? 3.2 : kind === 'levelup' ? 2.5 : 1.95;

    slot.group.position.set(origin.x, origin.y, origin.z);
    slot.group.visible = true;
    slot.ringMat.color.set(colorHex);
    slot.pillarMat.color.set(colorHex);
    slot.sparkMat.color.set(colorHex);
    slot.pillarMesh.visible = kind !== 'skill';
  }

  public update(dt: number): void {
    for (let i = 0; i < this.slots.length; i += 1) {
      const slot = this.slots[i];
      if (!slot.active) continue;

      slot.age += dt;
      if (slot.age >= slot.duration) {
        slot.active = false;
        slot.group.visible = false;
        continue;
      }

      const t = slot.age / slot.duration;
      const easeOut = 1 - Math.pow(1 - t, 3);
      const fade = 1 - t;

      const ringScale = 0.45 + easeOut * slot.maxScale;
      slot.ringMesh.scale.set(ringScale, ringScale, 1);
      slot.ringMesh.position.y = slot.kind === 'levelup' ? 0.1 + easeOut * 1.4 : 0.18;
      slot.ringMat.opacity = fade * 0.92;

      if (slot.pillarMesh.visible) {
        const pillarRadius = 0.65 + easeOut * (slot.kind === 'ultimate' ? 1.35 : 0.55);
        slot.pillarMesh.scale.set(pillarRadius, 1 + t * 0.4, pillarRadius);
        slot.pillarMat.opacity = fade * 0.42;
      }

      slot.sparkMat.opacity = fade;
      for (let s = 0; s < slot.sparks.length; s += 1) {
        const spark = slot.sparks[s];
        const dir = slot.sparkDirs[s];
        const dist = easeOut * slot.maxScale * 0.72;
        spark.position.set(dir.x * dist, 0.35 + dir.y * dist, dir.z * dist);
        spark.rotation.x += dt * 7;
        spark.rotation.y += dt * 5;
        const sc = Math.max(0.15, fade * (slot.kind === 'ultimate' ? 1.45 : 1));
        spark.scale.setScalar(sc);
      }
    }
  }

  public dispose(): void {
    for (const slot of this.slots) {
      this.scene.remove(slot.group);
      slot.ringMat.dispose();
      slot.pillarMat.dispose();
      slot.sparkMat.dispose();
    }
    this.slots.length = 0;
    this.sharedRingGeo.dispose();
    this.sharedPillarGeo.dispose();
    this.sharedSparkGeo.dispose();
  }
}
