import * as THREE from 'three';
import { CONFIG, LAYOUT_CAMERA } from './config.js';

export function getTransform(layout, index, type) {
    const t = { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, rotZ: 0 };
    const total = CONFIG.totalItems;

    switch (layout) {
        case 'spiral':
            computeSpiral(t, index, type, total);
            break;
        case 'cylinder':
            computeCylinder(t, index, type, total);
            break;
        case 'circle':
            computeCircle(t, index, type, total);
            break;
        case 'cascade':
            computeCascade(t, index, type, total);
            break;
        case 'sphere':
            computeSphere(t, index, type, total);
            break;
    }

    return t;
}

function computeSpiral(t, index, type, total) {
    const isImage = type === 'image';
    const cfg = isImage ? CONFIG.inner : CONFIG.outer;
    const angle = isImage
        ? cfg.angleStep * index
        : -cfg.angleStep * index + Math.PI;
    const y = cfg.verticalStep * index - (total * cfg.verticalStep) / 2;
    const radius = cfg.radius;

    t.x = Math.cos(angle) * radius;
    t.y = y;
    t.z = Math.sin(angle) * radius;
    t.useLookAt = true;
    t.lookAtTarget = new THREE.Vector3(0, y, 0);
}

function computeCylinder(t, index, type, total) {
    const columns = 16;
    const rows = Math.ceil(total / columns);
    const colIndex = index % columns;
    const rowIndex = Math.floor(index / columns);
    const radius = 40;
    const angle = (colIndex / columns) * Math.PI * 2;
    const verticalStep = 6.0;
    const y = rowIndex * verticalStep - (rows * verticalStep) / 2 + verticalStep / 2;

    t.x = Math.cos(angle) * radius;
    t.y = type === 'image' ? y : y - 3.5;
    t.z = Math.sin(angle) * radius;
    t.useLookAt = true;
    t.lookAtTarget = new THREE.Vector3(0, y, 0);
}

function computeCircle(t, index, type, total) {
    const tiers = 3;
    const itemsPerTier = Math.ceil(total / tiers);
    const tierIndex = Math.floor(index / itemsPerTier);
    const radius = 25 + tierIndex * 15;
    const indexInTier = index % itemsPerTier;
    const angle = (indexInTier / itemsPerTier) * Math.PI * 2;
    const offsetAngle = tierIndex * (Math.PI / 4);

    t.x = Math.cos(angle + offsetAngle) * radius;
    t.z = Math.sin(angle + offsetAngle) * radius;
    t.y = type === 'image' ? 0 : -4;
    t.useLookAt = true;
    t.lookAtTarget = new THREE.Vector3(0, type === 'image' ? 0 : -4, 0);
}

function computeCascade(t, index, type, total) {
    const columns = 8;
    const spacingX = 4.5;
    const spacingY = 3.5;
    const colIndex = index % columns;
    const rowIndex = Math.floor(index / columns);
    const rows = Math.ceil(total / columns);

    t.x = colIndex * spacingX - ((columns - 1) * spacingX) / 2;
    t.y = ((rows - 1) * spacingY) / 2 - rowIndex * spacingY;
    t.z = 0;

    if (type !== 'image') {
        t.y -= 1.4;
        t.z += 0.2;
    }

    t.useLookAt = false;
    t.rotY = 0;
}

function computeSphere(t, index, type, total) {
    const phi = Math.acos(-1 + (2 * index) / total);
    const theta = Math.sqrt(total * Math.PI) * phi;
    const r = 25;

    t.x = r * Math.cos(theta) * Math.sin(phi);
    t.y = r * Math.sin(theta) * Math.sin(phi);
    t.z = r * Math.cos(phi);

    if (type !== 'image') {
        const scale = 0.9;
        t.x *= scale;
        t.y *= scale;
        t.z *= scale;
    }

    t.useLookAt = true;
    t.lookAtTarget = new THREE.Vector3(0, 0, 0);
}

export function updateLayout(layout, duration, { allMeshes, camera, controls, mainGroup, state }) {
    state.currentLayout = layout;

    // ボタンのアクティブ状態を更新
    document.querySelectorAll('.layout-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.layout === layout);
    });

    // グループの傾き
    const tiltTarget = layout === 'cascade'
        ? { x: 0, z: 0 }
        : { x: CONFIG.tiltX, z: CONFIG.tiltZ };
    gsap.to(mainGroup.rotation, { ...tiltTarget, duration, ease: 'power2.inOut' });

    // OrbitControls 設定
    controls.enabled = true;
    controls.enableZoom = true;

    if (layout === 'cascade') {
        controls.autoRotate = false;
        controls.screenSpacePanning = true;
        controls.mouseButtons = {
            LEFT: THREE.MOUSE.PAN,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.ROTATE,
        };
        controls.touches = {
            ONE: THREE.TOUCH.PAN,
            TWO: THREE.TOUCH.DOLLY_ROTATE,
        };
    } else {
        controls.autoRotate = true;
        controls.screenSpacePanning = false;
        controls.mouseButtons = {
            LEFT: THREE.MOUSE.ROTATE,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.PAN,
        };
        controls.touches = {
            ONE: THREE.TOUCH.ROTATE,
            TWO: THREE.TOUCH.DOLLY_PAN,
        };
    }

    // メッシュのアニメーション
    allMeshes.forEach(item => {
        const target = getTransform(layout, item.index, item.type);
        const mesh = item.mesh;

        let delay = 0;
        let easeStr = 'power2.inOut';

        if (layout === 'cascade') {
            delay = Math.random() * 0.8;
            easeStr = 'back.out(1.2)';

            if (!state.currentSelectedMesh) {
                const startZ = Math.random() > 0.5 ? 50 : -100;
                const startY = target.y + (Math.random() - 0.5) * 50;
                gsap.set(mesh.position, { x: target.x, y: startY, z: startZ });
            }
        }

        gsap.to(mesh.position, {
            x: target.x, y: target.y, z: target.z,
            duration, delay, ease: easeStr,
        });

        const dummy = new THREE.Object3D();
        dummy.position.set(target.x, target.y, target.z);

        if (target.useLookAt) {
            dummy.lookAt(target.lookAtTarget);
            if (layout !== 'cascade') {
                dummy.rotateY(Math.PI);
            }
        } else {
            dummy.rotation.set(target.rotX || 0, target.rotY || 0, target.rotZ || 0);
        }

        gsap.to(mesh.quaternion, {
            x: dummy.quaternion.x, y: dummy.quaternion.y,
            z: dummy.quaternion.z, w: dummy.quaternion.w,
            duration, delay, ease: easeStr,
        });
    });

    // カメラ移動（選択メッシュがない場合）
    if (!state.currentSelectedMesh) {
        const camSetting = LAYOUT_CAMERA[layout];
        if (camSetting) {
            gsap.to(camera.position, {
                x: camSetting.pos.x, y: camSetting.pos.y, z: camSetting.pos.z,
                duration, ease: 'power2.inOut',
            });
            gsap.to(controls.target, {
                x: camSetting.target.x, y: camSetting.target.y, z: camSetting.target.z,
                duration, ease: 'power2.inOut',
            });
        }
    }
}
