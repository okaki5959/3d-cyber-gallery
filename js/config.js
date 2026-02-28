import * as THREE from 'three';

export const CONFIG = {
    totalItems: 80,
    loopRange: 40,

    inner: {
        radius: 10,
        verticalStep: 1.5,
        angleStep: 0.6,
        width: 4,
        height: 2.5,
    },

    outer: {
        radius: 18,
        verticalStep: 1.5,
        angleStep: 0.2,
        width: 6,
        height: 0.8,
    },

    tiltX: 0.2,
    tiltZ: 0.3,

    idleThreshold: 15000,
    transitionDuration: 2000,
    displayDuration: 5000,
};

export const LAYOUT_CAMERA = {
    spiral: {
        pos: new THREE.Vector3(30, 15, 40),
        target: new THREE.Vector3(0, 0, 0),
    },
    cylinder: {
        pos: new THREE.Vector3(0, 0, 80),
        target: new THREE.Vector3(0, 0, 0),
    },
    circle: {
        pos: new THREE.Vector3(0, 80, 60),
        target: new THREE.Vector3(0, 0, 0),
    },
    cascade: {
        pos: new THREE.Vector3(0, 0, 30),
        target: new THREE.Vector3(0, 0, 0),
    },
    sphere: {
        pos: new THREE.Vector3(0, 0, 80),
        target: new THREE.Vector3(0, 0, 0),
    },
};
