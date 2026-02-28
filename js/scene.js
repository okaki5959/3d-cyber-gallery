import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CONFIG } from './config.js';

export function initScene() {
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x020408, 0.005);

    const camera = new THREE.PerspectiveCamera(
        55, window.innerWidth / window.innerHeight, 0.1, 1000
    );
    camera.position.set(30, 15, 40);

    const headLight = new THREE.DirectionalLight(0xffffff, 1.0);
    headLight.position.set(0, 0, 1);
    camera.add(headLight);
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    document.body.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.8;
    controls.minDistance = 2;
    controls.maxDistance = 300;

    const mainGroup = new THREE.Group();
    mainGroup.rotation.z = CONFIG.tiltZ;
    mainGroup.rotation.x = CONFIG.tiltX;
    scene.add(mainGroup);

    setupGrid(scene);
    const wireframeGroup = setupWireframe(scene);
    setupLights(scene);

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    return { scene, camera, renderer, controls, mainGroup, wireframeGroup };
}

function setupGrid(scene) {
    const grid = new THREE.GridHelper(200, 50, 0x00f3ff, 0x0a1020);
    grid.position.y = -30;
    scene.add(grid);
}

function setupWireframe(scene) {
    const group = new THREE.Group();
    scene.add(group);

    // ドーム
    const domeGeo = new THREE.IcosahedronGeometry(150, 2);
    const domeMat = new THREE.MeshBasicMaterial({
        color: 0x003366,
        wireframe: true,
        transparent: true,
        opacity: 0.08,
    });
    group.add(new THREE.Mesh(domeGeo, domeMat));

    // リング
    const ringGeo = new THREE.TorusGeometry(80, 0.5, 16, 100);
    const ringMat = new THREE.MeshBasicMaterial({
        color: 0xbc13fe,
        transparent: true,
        opacity: 0.3,
        wireframe: true,
    });

    const ring1 = new THREE.Mesh(ringGeo, ringMat);
    ring1.rotation.x = Math.PI / 2;
    ring1.userData = { rotSpeed: { x: 0.002, y: 0.001, z: 0 } };
    group.add(ring1);

    const ring2 = new THREE.Mesh(ringGeo, ringMat);
    ring2.rotation.x = Math.PI / 3;
    ring2.scale.set(0.8, 0.8, 0.8);
    ring2.userData = { rotSpeed: { x: -0.002, y: 0, z: 0.001 } };
    group.add(ring2);

    // 浮遊ジオメトリ
    const geometries = [
        new THREE.OctahedronGeometry(1, 0),
        new THREE.TetrahedronGeometry(1, 0),
        new THREE.IcosahedronGeometry(1, 0),
    ];

    for (let i = 0; i < 40; i++) {
        const geo = geometries[Math.floor(Math.random() * geometries.length)];
        const mat = new THREE.MeshBasicMaterial({
            color: Math.random() > 0.5 ? 0x00f3ff : 0xff0055,
            wireframe: true,
            transparent: true,
            opacity: 0.4,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(
            (Math.random() - 0.5) * 200,
            (Math.random() - 0.5) * 100,
            (Math.random() - 0.5) * 200
        );
        mesh.scale.setScalar(Math.random() * 2 + 1);
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);

        mesh.userData = {
            floatSpeed: Math.random() * 0.05 + 0.01,
            floatOffset: Math.random() * Math.PI * 2,
            rotSpeed: {
                x: (Math.random() - 0.5) * 0.02,
                y: (Math.random() - 0.5) * 0.02,
            },
            initialY: mesh.position.y,
        };
        group.add(mesh);
    }

    return group;
}

function setupLights(scene) {
    scene.add(new THREE.AmbientLight(0xffffff, 2.0));

    const pinkLight = new THREE.PointLight(0xff0055, 1000, 300);
    pinkLight.position.set(30, 30, 30);
    scene.add(pinkLight);

    const cyanLight = new THREE.PointLight(0x00f3ff, 1000, 300);
    cyanLight.position.set(-30, -20, -30);
    scene.add(cyanLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.5);
    dirLight.position.set(50, 50, 50);
    scene.add(dirLight);

    const bottomLight = new THREE.DirectionalLight(0x0033ff, 1.5);
    bottomLight.position.set(0, -50, 0);
    scene.add(bottomLight);
}
