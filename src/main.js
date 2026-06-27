import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';

// ==========================================================================
// 1. Initial State & Configuration
// ==========================================================================
let isOpen = false;
let autoRotate = true;
const mouse = new THREE.Vector2();
const targetRotation = new THREE.Vector2();

// DOM Elements
const loader = document.getElementById('loader');
const progressBar = document.querySelector('.loading-progress');
const scissorBtn = document.getElementById('scissor-btn');
const rotateBtn = document.getElementById('rotate-btn');
const btnText = scissorBtn.querySelector('.btn-text');
const btnIcon = scissorBtn.querySelector('.btn-icon i');

// ==========================================================================
// 2. Three.js Core Setup
// ==========================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 7.5);

// Adjust camera distance dynamically for mobile portrait aspect ratios
const adjustForMobile = () => {
  const aspect = window.innerWidth / window.innerHeight;
  if (aspect < 1) {
    camera.position.z = Math.min(13, Math.max(7.5, 6.2 / aspect));
  } else {
    camera.position.z = 7.5;
  }
};
// Initial call
adjustForMobile();

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
container.appendChild(renderer.domElement);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxDistance = 15;
controls.minDistance = 3;
controls.enablePan = false;

// Dynamic Loading Manager
const loadingManager = new THREE.LoadingManager();
loadingManager.onProgress = (url, itemsLoaded, itemsTotal) => {
  if (progressBar) {
    progressBar.style.width = `${(itemsLoaded / itemsTotal) * 100}%`;
  }
};
loadingManager.onLoad = () => {
  // Fade out loading screen
  if (loader) {
    loader.style.opacity = 0;
    setTimeout(() => {
      loader.style.visibility = 'hidden';
    }, 1000);
  }
  // Trigger initial subtle entrance animation
  gsap.from(mainGroup.scale, {
    x: 0,
    y: 0,
    z: 0,
    duration: 1.5,
    ease: 'back.out(1.5)',
    delay: 0.5
  });
};

// Texture Loader
const textureLoader = new THREE.TextureLoader(loadingManager);
const photoTexture = textureLoader.load('/photo1.jpeg');
photoTexture.colorSpace = THREE.SRGBColorSpace;
// Ensure texture orientation is upright (no rotation)
photoTexture.center.set(0.5, 0.5);
photoTexture.rotation = 0;

// ==========================================================================
// 3. Lighting System
// ==========================================================================
// Ambient Light for dark areas
const ambientLight = new THREE.AmbientLight(0x351e30, 1.2);
scene.add(ambientLight);

// Key Directional Light (creates highlights/shadows)
const dirLight = new THREE.DirectionalLight(0xffe5cc, 2.5);
dirLight.position.set(5, 5, 4);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.bias = -0.001;
scene.add(dirLight);

// Fill Light (colored highlight from left)
const fillLight = new THREE.DirectionalLight(0xff3366, 1.5);
fillLight.position.set(-5, 2, 2);
scene.add(fillLight);

// Subtle Rim Light from behind
const rimLight = new THREE.DirectionalLight(0x9933ff, 2.0);
rimLight.position.set(0, -3, -5);
scene.add(rimLight);

// Inner Core Glow Light (illuminates the photo when heart splits)
const innerGlowLight = new THREE.PointLight(0xffaa00, 0, 8);
innerGlowLight.position.set(0, 0, 0);
scene.add(innerGlowLight);

// ==========================================================================
// 4. Object Groups
// ==========================================================================
// mainGroup contains everything and floats gently
const mainGroup = new THREE.Group();
scene.add(mainGroup);

// heartGroup contains the left and right halves
const heartGroup = new THREE.Group();
mainGroup.add(heartGroup);

// ==========================================================================
// 5. 3D Heart Geometry Creation
// ==========================================================================
const drawHeartHalf = (isLeft) => {
  const shape = new THREE.Shape();
  const sign = isLeft ? -1 : 1;

  // Start at the top center cleft
  shape.moveTo(0, 1.2);

  // Upper lobe curve
  shape.bezierCurveTo(
    sign * 0.55, 1.95,
    sign * 1.75, 1.65,
    sign * 1.75, 0.55
  );

  // Lower boundary curve leading to bottom tip
  shape.bezierCurveTo(
    sign * 1.75, -0.45,
    sign * 1.05, -1.35,
    0, -2.0
  );

  // Close shape with a straight line back to top cleft along X = 0 (split plane)
  shape.lineTo(0, 1.2);

  return shape;
};

// Extrude Settings
const extrudeSettings = {
  depth: 0.25,
  bevelEnabled: true,
  bevelSegments: 8,
  steps: 1,
  bevelSize: 0.05,
  bevelThickness: 0.05,
  curveSegments: 64
};

// Create Halves
const leftHalfGeo = new THREE.ExtrudeGeometry(drawHeartHalf(true), extrudeSettings);
const rightHalfGeo = new THREE.ExtrudeGeometry(drawHeartHalf(false), extrudeSettings);

// Shift geometries so they are centered along the Z axis (extruded face is balanced)
// and slightly centered vertically (Y axis offset)
const zOffset = -extrudeSettings.depth / 2;
const yOffset = 0.4;
leftHalfGeo.translate(0, yOffset, zOffset);
rightHalfGeo.translate(0, yOffset, zOffset);

// Premium Ruby Glass Material
const heartMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xff204e,
  roughness: 0.06,
  metalness: 0.05,
  clearcoat: 1.0,
  clearcoatRoughness: 0.03,
  transmission: 0.5,
  thickness: 1.2,
  ior: 1.52, // Index of refraction for glass/ruby
  sheen: 1.0,
  sheenColor: 0xff8080,
  specularIntensity: 1.0,
  side: THREE.DoubleSide
});

const leftHeartMesh = new THREE.Mesh(leftHalfGeo, heartMaterial);
const rightHeartMesh = new THREE.Mesh(rightHalfGeo, heartMaterial);

leftHeartMesh.castShadow = true;
leftHeartMesh.receiveShadow = true;
rightHeartMesh.castShadow = true;
rightHeartMesh.receiveShadow = true;

heartGroup.add(leftHeartMesh);
heartGroup.add(rightHeartMesh);

// ==========================================================================
// 6. Photo & Locket Frame Creation
// ==========================================================================
const photoGroup = new THREE.Group();
// Start hidden inside the heart
photoGroup.scale.set(0, 0, 0);
photoGroup.position.set(0, -1.0, 0);
mainGroup.add(photoGroup);

// 6a. Polaroid/Locket Gold Backing
const frameWidth = 2.1;
const frameHeight = 1.25;
const frameDepth = 0.06;
const frameGeo = new THREE.BoxGeometry(frameWidth, frameHeight, frameDepth);
const frameMat = new THREE.MeshStandardMaterial({
  color: 0xe5c158, // Luxurious Gold
  metalness: 0.85,
  roughness: 0.18,
  bumpScale: 0.05
});
const frameMesh = new THREE.Mesh(frameGeo, frameMat);
frameMesh.castShadow = true;
frameMesh.receiveShadow = true;
photoGroup.add(frameMesh);

// 6b. Inner Photo Plane (offset slightly in front of the gold backing)
// Set aspect ratio matching the 9:16 portrait photo rotated 90 degrees (now 16:9 aspect ratio)
const photoWidth = 1.95;
const photoHeight = 1.10;
const photoGeo = new THREE.PlaneGeometry(photoWidth, photoHeight);
const photoMat = new THREE.MeshStandardMaterial({
  map: photoTexture,
  roughness: 0.3,
  metalness: 0.1,
  side: THREE.DoubleSide
});
const photoMesh = new THREE.Mesh(photoGeo, photoMat);
photoMesh.position.z = frameDepth / 2 + 0.002;
photoMesh.castShadow = true;
photoGroup.add(photoMesh);

// 6c. Reflective Glass Cover for the Photo (highly premium detail)
const glassCoverGeo = new THREE.PlaneGeometry(photoWidth, photoHeight);
const glassCoverMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.3,
  transmission: 0.95,
  roughness: 0.02,
  ior: 1.5,
  thickness: 0.02,
  side: THREE.DoubleSide
});
const glassCoverMesh = new THREE.Mesh(glassCoverGeo, glassCoverMat);
glassCoverMesh.position.z = photoMesh.position.z + 0.002;
photoGroup.add(glassCoverMesh);

// ==========================================================================
// 7. Particle Systems
// ==========================================================================
// 7a. Ambient Starfield Background
const ambientCount = 350;
const ambientGeo = new THREE.BufferGeometry();
const ambientPositions = new Float32Array(ambientCount * 3);

for (let i = 0; i < ambientCount * 3; i += 3) {
  ambientPositions[i] = (Math.random() - 0.5) * 20;     // X
  ambientPositions[i + 1] = (Math.random() - 0.5) * 20; // Y
  ambientPositions[i + 2] = (Math.random() - 0.5) * 20; // Z
}

ambientGeo.setAttribute('position', new THREE.BufferAttribute(ambientPositions, 3));

// Star texture generator (Canvas dynamic draw)
const createStarTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.2, 'rgba(255, 210, 100, 0.8)');
  gradient.addColorStop(0.5, 'rgba(255, 32, 78, 0.3)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 16);
  return new THREE.CanvasTexture(canvas);
};

const starTexture = createStarTexture();

const ambientMat = new THREE.PointsMaterial({
  size: 0.12,
  map: starTexture,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const ambientParticles = new THREE.Points(ambientGeo, ambientMat);
scene.add(ambientParticles);

// 7b. Split Explosion Particles (Bursts outwards when heart cuts)
const burstCount = 100;
const burstGeo = new THREE.BufferGeometry();
const burstPositions = new Float32Array(burstCount * 3);
const burstVelocities = [];
const burstColors = new Float32Array(burstCount * 3);

// Initial positions (all at center)
for (let i = 0; i < burstCount; i++) {
  burstPositions[i * 3] = 0;
  burstPositions[i * 3 + 1] = 0.4; // near center of heart
  burstPositions[i * 3 + 2] = 0;
  
  // High outward velocity
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos((Math.random() * 2) - 1);
  const speed = 0.05 + Math.random() * 0.12;
  
  burstVelocities.push(new THREE.Vector3(
    Math.sin(phi) * Math.cos(theta) * speed,
    Math.sin(phi) * Math.sin(theta) * speed + 0.02, // slightly biased upwards
    Math.cos(phi) * speed
  ));

  // Color mix: Red to Gold
  const isGold = Math.random() > 0.4;
  burstColors[i * 3] = 1.0; // R
  burstColors[i * 3 + 1] = isGold ? 0.85 : 0.15; // G
  burstColors[i * 3 + 2] = isGold ? 0.2 : 0.3; // B
}

burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
burstGeo.setAttribute('color', new THREE.BufferAttribute(burstColors, 3));

const burstMat = new THREE.PointsMaterial({
  size: 0.18,
  map: starTexture,
  transparent: true,
  vertexColors: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  opacity: 0
});
const burstParticles = new THREE.Points(burstGeo, burstMat);
scene.add(burstParticles);

// Function to trigger particle burst
const triggerParticleBurst = () => {
  const positions = burstGeo.attributes.position.array;
  
  // Reset positions to heart center
  for (let i = 0; i < burstCount; i++) {
    positions[i * 3] = 0;
    positions[i * 3 + 1] = 0.4;
    positions[i * 3 + 2] = 0;
    
    // Recalculate velocities for fresh burst
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos((Math.random() * 2) - 1);
    const speed = 0.08 + Math.random() * 0.14;
    
    burstVelocities[i].set(
      Math.sin(phi) * Math.cos(theta) * speed,
      Math.sin(phi) * Math.sin(theta) * speed + 0.03,
      Math.cos(phi) * speed
    );
  }
  burstGeo.attributes.position.needsUpdate = true;
  
  // Fade in, then fade out opacity
  burstMat.opacity = 1.0;
  gsap.to(burstMat, {
    opacity: 0,
    duration: 1.8,
    ease: 'power2.out'
  });
};

// Update burst particles physics in loop
const updateBurstParticles = () => {
  if (burstMat.opacity <= 0.01) return;
  
  const positions = burstGeo.attributes.position.array;
  for (let i = 0; i < burstCount; i++) {
    const idx = i * 3;
    // Apply velocity
    positions[idx] += burstVelocities[i].x;
    positions[idx + 1] += burstVelocities[i].y;
    positions[idx + 2] += burstVelocities[i].z;
    
    // Apply gravity
    burstVelocities[i].y -= 0.0025;
    
    // Apply air drag
    burstVelocities[i].multiplyScalar(0.96);
  }
  burstGeo.attributes.position.needsUpdate = true;
};

// ==========================================================================
// 8. Animation Sequences (GSAP Timelines)
// ==========================================================================
let activeTimeline = null;

const animateHeart = (open) => {
  if (activeTimeline) activeTimeline.kill();
  activeTimeline = gsap.timeline();
  
  if (open) {
    // -------------------------------------------------------------
    // OPEN TIMELINE
    // -------------------------------------------------------------
    // Phase 1: Anticipation (Squeeze)
    activeTimeline.to(mainGroup.scale, {
      x: 0.9,
      y: 1.1,
      z: 0.9,
      duration: 0.25,
      ease: 'power2.out'
    });
    
    // Phase 2: Explosive Split
    activeTimeline.to(mainGroup.scale, {
      x: 1.0,
      y: 1.0,
      z: 1.0,
      duration: 0.4,
      ease: 'elastic.out(1.2, 0.4)'
    }, 'split');
    
    // Move left half
    activeTimeline.to(leftHeartMesh.position, {
      x: -1.75,
      y: -0.15,
      z: -0.3,
      duration: 0.9,
      ease: 'power3.out'
    }, 'split');
    
    activeTimeline.to(leftHeartMesh.rotation, {
      y: -Math.PI / 3.8,
      z: -Math.PI / 24,
      duration: 0.9,
      ease: 'power3.out'
    }, 'split');

    // Move right half
    activeTimeline.to(rightHeartMesh.position, {
      x: 1.75,
      y: -0.15,
      z: -0.3,
      duration: 0.9,
      ease: 'power3.out'
    }, 'split');
    
    activeTimeline.to(rightHeartMesh.rotation, {
      y: Math.PI / 3.8,
      z: Math.PI / 24,
      duration: 0.9,
      ease: 'power3.out'
    }, 'split');
    
    // Fade in Inner Gold Glow
    activeTimeline.to(innerGlowLight, {
      intensity: 18.0,
      duration: 0.6,
      ease: 'power2.out'
    }, 'split');
    
    // Phase 3: Photo Pop-Out
    // Trigger particle burst at the moment of splitting
    activeTimeline.add(() => {
      triggerParticleBurst();
    }, 'split+=0.1');
    
    // Rise and scale up the photo group
    activeTimeline.to(photoGroup.scale, {
      x: 1.0,
      y: 1.0,
      z: 1.0,
      duration: 1.1,
      ease: 'elastic.out(1.0, 0.6)'
    }, 'split+=0.15');
    
    activeTimeline.to(photoGroup.position, {
      y: 0.4,
      z: 0.25,
      duration: 1.0,
      ease: 'power3.out'
    }, 'split+=0.15');

    activeTimeline.to(photoGroup.rotation, {
      y: 0.08, // slight organic rotation to face camera nicely
      x: -0.04,
      duration: 1.1,
      ease: 'power2.out'
    }, 'split+=0.15');
    
  } else {
    // -------------------------------------------------------------
    // CLOSE TIMELINE
    // -------------------------------------------------------------
    // Step 1: Hide Photo
    activeTimeline.to(photoGroup.scale, {
      x: 0,
      y: 0,
      z: 0,
      duration: 0.5,
      ease: 'power3.in'
    }, 'close');
    
    activeTimeline.to(photoGroup.position, {
      y: -1.0,
      z: 0,
      duration: 0.5,
      ease: 'power3.in'
    }, 'close');

    activeTimeline.to(photoGroup.rotation, {
      y: 0,
      x: 0,
      duration: 0.5,
      ease: 'power3.in'
    }, 'close');
    
    // Fade out inner glow
    activeTimeline.to(innerGlowLight, {
      intensity: 0,
      duration: 0.4,
      ease: 'power2.in'
    }, 'close');
    
    // Step 2: Merge Heart Halves
    activeTimeline.to(leftHeartMesh.position, {
      x: 0,
      y: 0,
      z: 0,
      duration: 0.7,
      ease: 'back.out(1.1)'
    }, 'close+=0.2');
    
    activeTimeline.to(leftHeartMesh.rotation, {
      y: 0,
      z: 0,
      duration: 0.7,
      ease: 'power2.out'
    }, 'close+=0.2');

    activeTimeline.to(rightHeartMesh.position, {
      x: 0,
      y: 0,
      z: 0,
      duration: 0.7,
      ease: 'back.out(1.1)'
    }, 'close+=0.2');
    
    activeTimeline.to(rightHeartMesh.rotation, {
      y: 0,
      z: 0,
      duration: 0.7,
      ease: 'power2.out'
    }, 'close+=0.2');
  }
};

// ==========================================================================
// 9. Interactive Functions & Handlers
// ==========================================================================
const toggleHeartSplit = () => {
  isOpen = !isOpen;
  
  if (isOpen) {
    scissorBtn.classList.add('active');
    btnText.innerText = 'Heal Heart';
    btnIcon.className = 'fa-solid fa-heart';
  } else {
    scissorBtn.classList.remove('active');
    btnText.innerText = 'Slice Heart';
    btnIcon.className = 'fa-solid fa-scissors';
  }
  
  animateHeart(isOpen);
};

// UI Button Click Listeners
scissorBtn.addEventListener('click', toggleHeartSplit);

rotateBtn.addEventListener('click', () => {
  autoRotate = !autoRotate;
  if (autoRotate) {
    rotateBtn.classList.add('active');
  } else {
    rotateBtn.classList.remove('active');
  }
});

// Set auto-rotate active by default
rotateBtn.classList.add('active');

// Raycaster (clicking directly on the 3D heart)
const raycaster = new THREE.Raycaster();
const clickTarget = new THREE.Vector2();

const onMeshClick = (event) => {
  // Only register clicks if not dragging OrbitControls
  // A simple heuristic: check distance on mouseup vs mousedown
  clickTarget.x = (event.clientX / window.innerWidth) * 2 - 1;
  clickTarget.y = -(event.clientY / window.innerHeight) * 2 + 1;
  
  raycaster.setFromCamera(clickTarget, camera);
  
  // Check intersection with heart halves
  const intersects = raycaster.intersectObjects([leftHeartMesh, rightHeartMesh]);
  if (intersects.length > 0) {
    toggleHeartSplit();
  }
};

window.addEventListener('click', onMeshClick);

// Mouse Move Tracking for subtle organic tilting towards cursor
window.addEventListener('mousemove', (event) => {
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  
  // Set target rotation based on cursor
  targetRotation.x = mouse.y * 0.15; // pitch
  targetRotation.y = mouse.x * 0.2;  // yaw
});

// ==========================================================================
// 10. Animation Render Loop
// ==========================================================================
const clock = new THREE.Clock();

const animate = () => {
  requestAnimationFrame(animate);
  
  const elapsedTime = clock.getElapsedTime();
  
  // 1. Idle Floating Animation (sine wave)
  // Apply to mainGroup so the entire setup (heart + photo) floats together
  if (isOpen) {
    // Slower, smaller float when open
    mainGroup.position.y = Math.sin(elapsedTime * 1.0) * 0.08;
    mainGroup.position.x = Math.sin(elapsedTime * 0.5) * 0.04;
  } else {
    // Standard float when closed
    mainGroup.position.y = Math.sin(elapsedTime * 1.5) * 0.12;
    mainGroup.position.x = 0;
  }

  // 2. Base Organic Rotation (Cursor follow vs Auto-Rotation)
  if (autoRotate) {
    // Combine auto-rotation on Y with cursor hover reaction
    mainGroup.rotation.y = (elapsedTime * 0.15) + (targetRotation.y - mainGroup.rotation.y) * 0.05;
    mainGroup.rotation.x += (targetRotation.x - mainGroup.rotation.x) * 0.05;
  } else {
    // Pure cursor follow rotation
    mainGroup.rotation.y += (targetRotation.y - mainGroup.rotation.y) * 0.05;
    mainGroup.rotation.x += (targetRotation.x - mainGroup.rotation.x) * 0.05;
  }
  
  // 3. Ambient Starfield drift
  ambientParticles.rotation.y = elapsedTime * 0.012;
  ambientParticles.rotation.x = elapsedTime * 0.005;
  
  // 4. Update dynamic physics particles
  updateBurstParticles();
  
  // 5. Update controls
  controls.update();
  
  // 6. Render Scene
  renderer.render(scene, camera);
};

// Start loop
animate();

// ==========================================================================
// 11. Window Resize Handler
// ==========================================================================
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  adjustForMobile();
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});
