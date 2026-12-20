import * as kokomi from "kokomi.js";
import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import ky from "kyouka";

import type Experience from "../Experience";

import { meshList } from "../Data/column";
import { getToonMaterialColumn } from "../utils";
import config from "../config";

export default class Column extends kokomi.Component {
  declare base: Experience;
  meshInfos: MeshInfo[];
  instanceInfos: InstanceInfo[];
  private matrix = new THREE.Matrix4();
  constructor(base: Experience) {
    super(base);

    // 转化所有物体的属性格式
    const meshInfos = meshList.map((item) => {
      return {
        object: item.object,
        position: new THREE.Vector3(
          item.position[0],
          item.position[2],
          -item.position[1]
        ).multiplyScalar(0.1),
        rotation: new THREE.Quaternion().setFromEuler(
          new THREE.Euler(item.rotation[0], item.rotation[2], item.rotation[1])
        ),
        scale: new THREE.Vector3(
          item.scale[0],
          item.scale[2],
          item.scale[1]
        ).multiplyScalar(0.1),
      };
    });
    this.meshInfos = meshInfos;

    // 按模型和 Z 轴区间分组，让视锥检测可以跳过不可见的柱子。
    const meshGroup = ky.groupBy(
      meshInfos,
      (item: MeshInfo) => `${item.object}:${Math.floor(item.position.z / 3000)}`
    ) as Record<string, MeshInfo[]>;
    this.instanceInfos = Object.values(meshGroup).map((v) => ({
      object: v[0].object,
      instanceList: v,
      meshList: [],
    }));

    this.instanceInfos.forEach((item) => {
      const model = this.base.am.items[item.object] as GLTF;
      // @ts-ignore
      model.scene.traverse((obj: THREE.Mesh) => {
        if (obj.isMesh) {
          const material = obj.material as THREE.MeshStandardMaterial;
          const toonMaterial = getToonMaterialColumn(material);
          const im = new THREE.InstancedMesh(
            obj.geometry,
            toonMaterial,
            item.instanceList.length
          );
          im.castShadow = true;
          im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          item.meshList.push(im);
        }
      });
    });
  }
  addExisting(): void {
    this.instanceInfos.forEach((item) => {
      item.meshList.forEach((mesh) => {
        item.instanceList.forEach((instance, index) => {
          this.matrix.compose(instance.position, instance.rotation, instance.scale);
          mesh.setMatrixAt(index, this.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
        this.container.add(mesh);
      });
    });
  }
  update(): void {
    const recycleZ = this.base.camera.position.z + 2000;
    for (const group of this.instanceInfos) {
      let changed = false;
      group.instanceList.forEach((instance, index) => {
        if (instance.position.z > recycleZ) {
          instance.position.z -= config.totalZ * 0.1;
          this.matrix.compose(instance.position, instance.rotation, instance.scale);
          for (const mesh of group.meshList) mesh.setMatrixAt(index, this.matrix);
          changed = true;
        }
      });
      if (changed) {
        for (const mesh of group.meshList) {
          mesh.instanceMatrix.needsUpdate = true;
          // Recycled instances have moved, so their group bounds must be refreshed.
          mesh.computeBoundingSphere();
        }
      }
    }
  }
}
