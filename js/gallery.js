import * as THREE from 'three';
import { CONFIG } from './config.js';

export function createCurvedPlane(width, height, radius, segments = 20) {
    const geometry = new THREE.PlaneGeometry(width, height, segments, 1);
    const pos = geometry.attributes.position;

    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const angle = x / radius;
        pos.setXYZ(i, Math.sin(angle) * radius, y, -(radius - Math.cos(angle) * radius));
    }

    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
}

export function createLabelTexture(index) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 背景パネル
    ctx.fillStyle = 'rgba(0, 20, 40, 0.8)';
    ctx.strokeStyle = '#00f3ff';
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(canvas.width - 10, 0);
    ctx.lineTo(canvas.width, 20);
    ctx.lineTo(canvas.width, canvas.height);
    ctx.lineTo(10, canvas.height);
    ctx.lineTo(0, canvas.height - 20);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // テキスト
    ctx.font = 'bold 48px "Courier New", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#00f3ff';
    ctx.shadowBlur = 10;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`DATA_${String(index).padStart(3, '0')}`, 30, canvas.height / 2);
    ctx.shadowBlur = 0;

    // バーコード装飾
    ctx.fillStyle = 'rgba(255, 0, 85, 0.8)';
    for (let k = 0; k < 15; k++) {
        ctx.fillRect(380 + k * 8, 30, Math.random() * 5 + 2, 68);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

function createFallbackTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#333';
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, 64, 64);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(64, 64);
    ctx.moveTo(64, 0); ctx.lineTo(0, 64);
    ctx.stroke();
    return new THREE.CanvasTexture(canvas);
}

export function createGalleryMeshes(artworksData, mainGroup) {
    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('anonymous');
    const fallbackTexture = createFallbackTexture();

    const labelTextures = [];
    for (let i = 1; i <= CONFIG.loopRange; i++) {
        labelTextures.push(createLabelTexture(i));
    }

    const innerGeometry = createCurvedPlane(
        CONFIG.inner.width, CONFIG.inner.height, CONFIG.inner.radius
    );
    const outerGeometry = createCurvedPlane(
        CONFIG.outer.width, CONFIG.outer.height, CONFIG.outer.radius * 1.5, 30
    );

    const interactableObjects = [];
    const allMeshes = [];

    for (let i = 0; i < CONFIG.totalItems; i++) {
        const dataIndex = i % CONFIG.loopRange;
        const data = artworksData[dataIndex];

        // --- 画像メッシュ ---
        const meshImg = createImageMesh(
            data, innerGeometry, textureLoader, fallbackTexture
        );
        mainGroup.add(meshImg);
        interactableObjects.push(meshImg);
        allMeshes.push({ mesh: meshImg, index: i, type: 'image' });

        // --- ラベルメッシュ ---
        const meshLabel = createLabelMesh(
            i, dataIndex, outerGeometry, labelTextures
        );
        mainGroup.add(meshLabel);
        allMeshes.push({ mesh: meshLabel, index: i, type: 'label' });
    }

    return { interactableObjects, allMeshes };
}

function createImageMesh(data, geometry, textureLoader, fallbackTexture) {
    const tex = textureLoader.load(
        data.imageUrl,
        undefined,
        undefined,
        () => {
            if (mesh.material) {
                mesh.material.map = fallbackTexture;
                mesh.material.emissiveMap = null;
                mesh.material.needsUpdate = true;
            }
        }
    );
    tex.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshStandardMaterial({
        map: tex,
        side: THREE.DoubleSide,
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 1.0,
        roughness: 0.4,
        metalness: 0.1,
    });

    const mesh = new THREE.Mesh(geometry, material);

    mesh.userData = {
        id: data.id,
        dataIndex: data.id - 1,
        type: 'image',
        isSelected: false,
        originalEmissive: 0xffffff,
        originalIntensity: 1.0,
        imageUrl: data.imageUrl,
        title: data.title,
        desc: data.desc,
        youtubeUrl: data.youtubeUrl,
    };

    // ワイヤーフレームエッジ
    const edges = new THREE.EdgesGeometry(geometry, 30);
    const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({
            color: 0x00ffff,
            transparent: false,
            opacity: 1.0,
            blending: THREE.AdditiveBlending,
        })
    );
    mesh.add(line);

    return mesh;
}

function createLabelMesh(index, dataIndex, geometry, labelTextures) {
    const loopIndex = index % labelTextures.length;
    const material = new THREE.MeshBasicMaterial({
        map: labelTextures[loopIndex],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData = { index, type: 'label' };

    // ガイドライン
    const guidePoints = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -4)];
    const guideGeo = new THREE.BufferGeometry().setFromPoints(guidePoints);
    const guideLine = new THREE.Line(
        guideGeo,
        new THREE.LineBasicMaterial({ color: 0xff0055, transparent: true, opacity: 0.5 })
    );
    mesh.add(guideLine);

    return mesh;
}
