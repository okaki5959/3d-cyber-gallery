import * as THREE from 'three';
import { LAYOUT_CAMERA } from './config.js';
import { SoundManager } from './sound.js';

export function setupInteraction({ renderer, camera, controls, interactableObjects, state }) {
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    const canvas = renderer.domElement;

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let dragStartTime = 0;

    const hintEl = document.getElementById('interaction-hint');
    const focusedBg = document.getElementById('focused-bg');

    canvas.addEventListener('pointerdown', (e) => {
        SoundManager.init();
        isDragging = false;
        startX = e.clientX;
        startY = e.clientY;
        dragStartTime = Date.now();
        state.recordInteraction();
    });

    canvas.addEventListener('pointermove', (e) => {
        const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
        if (dist > 10) isDragging = true;
        state.recordInteraction();
    });

    canvas.addEventListener('wheel', () => state.recordInteraction());

    canvas.addEventListener('pointerup', (e) => {
        if (Date.now() - dragStartTime < 300) isDragging = false;
        if (!isDragging) onClick(e);
    });

    function onClick(event) {
        if (event.target !== canvas) return;

        const rect = canvas.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(interactableObjects, true);

        if (intersects.length > 0) {
            handleObjectClick(intersects[0].object);
        } else {
            deselectCurrent();
        }
    }

    function handleObjectClick(object) {
        let targetMesh = object;
        if (!targetMesh.userData?.id) {
            if (targetMesh.parent?.userData?.id) {
                targetMesh = targetMesh.parent;
            } else {
                return;
            }
        }

        if (state.currentSelectedMesh === targetMesh) {
            showPopup(targetMesh.userData);
            SoundManager.playSelect();
        } else {
            deselectCurrent();
            selectMesh(targetMesh);
            moveCameraToMesh(targetMesh);
            SoundManager.playSelect();
        }
    }

    function selectMesh(mesh) {
        state.currentSelectedMesh = mesh;
        mesh.userData.isSelected = true;

        if (mesh.material?.emissive) {
            mesh.material.emissive.setHex(0xff0000);
            mesh.material.emissiveIntensity = 1.2;
        }

        if (hintEl) hintEl.classList.add('active');

        if (focusedBg && mesh.userData.imageUrl) {
            focusedBg.style.backgroundImage = `url(${mesh.userData.imageUrl})`;
            focusedBg.classList.add('active');
        }
    }

    function deselectCurrent() {
        if (state.currentSelectedMesh) {
            SoundManager.playCancel();

            const mesh = state.currentSelectedMesh;
            if (mesh.material?.emissive) {
                mesh.material.emissive.setHex(mesh.userData.originalEmissive);
                mesh.material.emissiveIntensity = mesh.userData.originalIntensity;
            }
            mesh.userData.isSelected = false;
            state.currentSelectedMesh = null;

            if (state.currentLayout !== 'cascade') {
                controls.autoRotate = true;
            }

            const camSetting = LAYOUT_CAMERA[state.currentLayout];
            if (camSetting) {
                gsap.to(camera.position, {
                    x: camSetting.pos.x, y: camSetting.pos.y, z: camSetting.pos.z,
                    duration: 1.5, ease: 'power2.inOut',
                });
                gsap.to(controls.target, {
                    x: camSetting.target.x, y: camSetting.target.y, z: camSetting.target.z,
                    duration: 1.5, ease: 'power2.inOut',
                });
            }
        }

        if (hintEl) hintEl.classList.remove('active');
        if (focusedBg) focusedBg.classList.remove('active');
    }

    function showPopup(userData) {
        const modalImage = document.getElementById('modal-image');
        const modalTitle = document.getElementById('modal-title');
        const modalDesc = document.getElementById('modal-desc');
        const modalYoutubeLink = document.getElementById('modal-youtube-link');
        const modal = document.getElementById('modal');

        modalImage.src = userData.imageUrl;
        modalTitle.textContent = userData.title;
        modalDesc.textContent = userData.desc;

        if (userData.youtubeUrl) {
            modalYoutubeLink.href = userData.youtubeUrl;
            modalYoutubeLink.style.display = 'inline-block';
        } else {
            modalYoutubeLink.style.display = 'none';
        }

        const textContainer = document.getElementById('modal-text-container');
        if (textContainer) textContainer.scrollTop = 0;

        modal.classList.add('active');
        if (hintEl) hintEl.classList.remove('active');
    }

    function moveCameraToMesh(mesh) {
        if (state.isAnimating) return;
        state.isAnimating = true;

        controls.autoRotate = false;
        controls.enabled = false;

        const targetPos = new THREE.Vector3();
        mesh.getWorldPosition(targetPos);

        const quaternion = new THREE.Quaternion();
        mesh.getWorldQuaternion(quaternion);
        const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(quaternion);

        const cameraPos = targetPos.clone().add(normal.multiplyScalar(6.0));

        gsap.to(camera.position, {
            duration: 1.5,
            x: cameraPos.x, y: cameraPos.y, z: cameraPos.z,
            ease: 'power2.inOut',
        });

        gsap.to(controls.target, {
            duration: 1.5,
            x: targetPos.x, y: targetPos.y, z: targetPos.z,
            ease: 'power2.inOut',
            onComplete: () => {
                state.isAnimating = false;
                controls.enabled = true;
            },
        });
    }

    return { handleObjectClick, deselectCurrent };
}
