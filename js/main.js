import { parseArtworksData } from './data.js';
import { initScene } from './scene.js';
import { createGalleryMeshes } from './gallery.js';
import { updateLayout } from './layout.js';
import { setupInteraction } from './interaction.js';
import { setupUI } from './ui.js';
import { setupIdleMode } from './idle.js';

// --- 共有ステート ---
const state = {
    currentSelectedMesh: null,
    currentLayout: 'spiral',
    isIdleMode: false,
    isAnimating: false,
    lastInteractionTime: Date.now(),
    recordInteraction: () => {},  // idle.js で上書きされる
};

// --- 初期化 ---
const artworksData = parseArtworksData();
const { scene, camera, renderer, controls, mainGroup, wireframeGroup } = initScene();
const { interactableObjects, allMeshes } = createGalleryMeshes(artworksData, mainGroup);

// レイアウト更新のラッパー関数
function doUpdateLayout(layout, duration) {
    updateLayout(layout, duration, {
        allMeshes, camera, controls, mainGroup, state,
    });
}

// インタラクション設定
const { handleObjectClick } = setupInteraction({
    renderer, camera, controls, interactableObjects, state,
});

// UI設定
setupUI({
    interactableObjects, artworksData, state,
    updateLayoutFn: doUpdateLayout,
    handleObjectClick,
});

// アイドルモード設定
setupIdleMode({
    state,
    updateLayoutFn: doUpdateLayout,
});

// 初期レイアウト適用
doUpdateLayout('spiral', 0);

// --- アニメーションループ ---
function animate() {
    requestAnimationFrame(animate);

    if (controls.enabled) {
        controls.update();
    }

    // ワイヤーフレーム回転・浮遊
    if (wireframeGroup) {
        wireframeGroup.rotation.y += 0.0005;
        wireframeGroup.children.forEach(mesh => {
            if (mesh.userData.rotSpeed) {
                mesh.rotation.x += mesh.userData.rotSpeed.x;
                mesh.rotation.y += mesh.userData.rotSpeed.y;
                if (mesh.userData.rotSpeed.z) {
                    mesh.rotation.z += mesh.userData.rotSpeed.z;
                }
            }
            if (mesh.userData.floatSpeed) {
                mesh.position.y =
                    mesh.userData.initialY +
                    Math.sin(Date.now() * 0.001 * mesh.userData.floatSpeed + mesh.userData.floatOffset) * 5;
            }
        });
    }

    // 選択中メッシュの発光パルス
    if (state.currentSelectedMesh?.material?.emissive) {
        state.currentSelectedMesh.material.emissiveIntensity =
            1.2 + Math.sin(Date.now() * 0.005) * 0.5;
    }

    renderer.render(scene, camera);
}

animate();
