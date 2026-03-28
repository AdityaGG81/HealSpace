/**
 * HealSpace VR — 3D Environments
 * Procedural environment generators for crowd, traffic, and noise scenarios
 */
import * as THREE from 'three';

/* ========================================
   CROWD ENVIRONMENT
   Urban scene with buildings, ground, and animated people
   ======================================== */
export function createCrowdEnvironment(scene, envObjects) {
  // Sky dome
  const skyGeo = new THREE.SphereGeometry(200, 32, 15);
  const skyMat = new THREE.MeshBasicMaterial({
    color: 0x2a1a4e,
    side: THREE.BackSide,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
  envObjects.sky = sky;

  // Ground plane
  const groundGeo = new THREE.PlaneGeometry(100, 100);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x2a2a3e,
    roughness: 0.9,
    metalness: 0.1,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  envObjects.ground = ground;

  // Sidewalk texture via geometry
  const sidewalkGeo = new THREE.PlaneGeometry(8, 60);
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x3a3a4e, roughness: 0.8 });
  const sidewalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
  sidewalk.rotation.x = -Math.PI / 2;
  sidewalk.position.set(0, 0.01, 0);
  scene.add(sidewalk);
  envObjects.entities.push(sidewalk);

  // Buildings
  const buildingColors = [0x1a1a3e, 0x2a1a4e, 0x1e2a4a, 0x2a2440, 0x3a2a4e];
  for (let i = 0; i < 20; i++) {
    const w = 3 + Math.random() * 5;
    const h = 5 + Math.random() * 20;
    const d = 3 + Math.random() * 5;
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({
      color: buildingColors[Math.floor(Math.random() * buildingColors.length)],
      roughness: 0.7,
      metalness: 0.3,
    });
    const building = new THREE.Mesh(geo, mat);
    const side = i % 2 === 0 ? -1 : 1;
    building.position.set(
      side * (8 + Math.random() * 15),
      h / 2,
      -25 + Math.random() * 50
    );
    building.castShadow = true;
    building.receiveShadow = true;
    scene.add(building);
    envObjects.entities.push(building);

    // Windows (emissive planes)
    addBuildingWindows(scene, envObjects, building, w, h, d, side);
  }

  // Pedestrians (simplified humanoid figures)
  for (let i = 0; i < 15; i++) {
    const person = createPerson();
    const startX = -3 + Math.random() * 6;
    const startZ = -20 + Math.random() * 40;
    person.position.set(startX, 0, startZ);
    const speed = 0.3 + Math.random() * 0.8;
    const direction = Math.random() > 0.5 ? 1 : -1;

    person.userData.update = (delta, elapsed) => {
      person.position.z += speed * direction * delta;
      // Bob animation
      person.position.y = Math.abs(Math.sin(elapsed * speed * 3)) * 0.05;
      // Loop
      if (person.position.z > 25) person.position.z = -25;
      if (person.position.z < -25) person.position.z = 25;
    };

    scene.add(person);
    envObjects.entities.push(person);
  }

  // Street lamps
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    const lamp = createStreetLamp();
    lamp.position.set(i > 0 ? 4.5 : -4.5, 0, i * 7);
    scene.add(lamp);
    envObjects.entities.push(lamp);

    const pointLight = new THREE.PointLight(0xFFD580, 0.5, 12);
    pointLight.position.set(lamp.position.x, 4, lamp.position.z);
    scene.add(pointLight);
    envObjects.lights.push(pointLight);
  }
}

function addBuildingWindows(scene, envObjects, building, w, h, d, side) {
  const windowMat = new THREE.MeshBasicMaterial({
    color: 0xFFD580,
    transparent: true,
    opacity: 0.6,
  });

  const rows = Math.floor(h / 2);
  const cols = Math.floor(w / 1.5);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (Math.random() > 0.6) continue; // some windows off
      const windowGeo = new THREE.PlaneGeometry(0.6, 0.8);
      const win = new THREE.Mesh(windowGeo, windowMat.clone());

      const wx = building.position.x + (side * (-w / 2 - 0.01));
      const wy = 1.5 + r * 2;
      const wz = building.position.z + (-w / 2 + 1 + c * 1.5);

      win.position.set(wx, wy, wz);
      win.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;

      // Flicker effect
      win.userData.update = (delta, elapsed) => {
        win.material.opacity = 0.3 + Math.sin(elapsed * (0.5 + Math.random())) * 0.2;
      };

      scene.add(win);
      envObjects.entities.push(win);
    }
  }
}

function createPerson() {
  const group = new THREE.Group();

  // Body
  const bodyGeo = new THREE.CapsuleGeometry(0.2, 0.7, 4, 8);
  const colors = [0x5C6BC0, 0x42A5F5, 0xAB47BC, 0x26A69A, 0xEF5350, 0xFF7043];
  const bodyMat = new THREE.MeshStandardMaterial({
    color: colors[Math.floor(Math.random() * colors.length)],
    roughness: 0.6,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.9;
  body.castShadow = true;
  group.add(body);

  // Head
  const headGeo = new THREE.SphereGeometry(0.15, 8, 6);
  const headMat = new THREE.MeshStandardMaterial({ color: 0xD7A98C, roughness: 0.5 });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 1.5;
  head.castShadow = true;
  group.add(head);

  return group;
}

function createStreetLamp() {
  const group = new THREE.Group();

  // Pole
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 4, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.8 });
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.y = 2;
  group.add(pole);

  // Lamp head
  const lampGeo = new THREE.ConeGeometry(0.3, 0.2, 6);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.9 });
  const lamp = new THREE.Mesh(lampGeo, lampMat);
  lamp.position.y = 4;
  lamp.rotation.x = Math.PI;
  group.add(lamp);

  // Glow
  const glowGeo = new THREE.SphereGeometry(0.15, 8, 6);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xFFD580, transparent: true, opacity: 0.8 });
  const glow = new THREE.Mesh(glowGeo, glowMat);
  glow.position.y = 3.85;
  group.add(glow);

  return group;
}

/* ========================================
   TRAFFIC ENVIRONMENT
   Road scene with vehicles and traffic elements
   ======================================== */
export function createTrafficEnvironment(scene, envObjects) {
  // Sky
  const skyGeo = new THREE.SphereGeometry(200, 32, 15);
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x1a2a4e, side: THREE.BackSide });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
  envObjects.sky = sky;

  // Ground
  const groundGeo = new THREE.PlaneGeometry(100, 100);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x1a3a1a, roughness: 0.9 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  envObjects.ground = ground;

  // Road
  const roadGeo = new THREE.PlaneGeometry(12, 80);
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.85 });
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.01;
  scene.add(road);
  envObjects.entities.push(road);

  // Lane markings
  for (let i = -8; i <= 8; i++) {
    const markGeo = new THREE.PlaneGeometry(0.15, 2);
    const markMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
    const mark = new THREE.Mesh(markGeo, markMat);
    mark.rotation.x = -Math.PI / 2;
    mark.position.set(0, 0.02, i * 5);
    scene.add(mark);
    envObjects.entities.push(mark);
  }

  // Edge lines
  [-6, 6].forEach(x => {
    const lineGeo = new THREE.PlaneGeometry(0.1, 80);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
    const line = new THREE.Mesh(lineGeo, lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.02, 0);
    scene.add(line);
    envObjects.entities.push(line);
  });

  // Vehicles
  const vehicleColors = [0xE53935, 0x1E88E5, 0x43A047, 0xFDD835, 0x8E24AA, 0xFF6F00, 0x546E7A];

  for (let i = 0; i < 10; i++) {
    const vehicle = createVehicle(vehicleColors[Math.floor(Math.random() * vehicleColors.length)]);
    const lane = (i % 2 === 0) ? -2.5 : 2.5;
    const direction = lane < 0 ? 1 : -1;
    const speed = 2 + Math.random() * 4;

    vehicle.position.set(lane, 0, -30 + Math.random() * 60);
    vehicle.rotation.y = direction > 0 ? 0 : Math.PI;

    vehicle.userData.update = (delta, elapsed) => {
      const stress = vehicle.userData.globalStress || 0;
      const speedBoost = 1 + stress * 2;

      vehicle.position.z += speed * speedBoost * direction * delta;

      // Subtle lane wobble — anxiety effect under high stress
      vehicle.position.x += Math.sin(elapsed * 2 + speed) * 0.01 * stress;

      // Reset loop
      if (vehicle.position.z > 40) vehicle.position.z = -40;
      if (vehicle.position.z < -40) vehicle.position.z = 40;
    };

    scene.add(vehicle);
    envObjects.entities.push(vehicle);
  }

  // Traffic lights
  [-1, 1].forEach((side, idx) => {
    const trafficLight = createTrafficLight();
    trafficLight.position.set(side * 7, 0, idx * 15);
    scene.add(trafficLight);
    envObjects.entities.push(trafficLight);
  });

  // Sidewalk buildings (simpler)
  for (let i = 0; i < 10; i++) {
    const h = 4 + Math.random() * 12;
    const w = 3 + Math.random() * 4;
    const geo = new THREE.BoxGeometry(w, h, w);
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHSL(0.6 + Math.random() * 0.15, 0.2, 0.15 + Math.random() * 0.1),
      roughness: 0.7,
    });
    const bldg = new THREE.Mesh(geo, mat);
    const sx = (i % 2 === 0 ? -1 : 1) * (10 + Math.random() * 10);
    bldg.position.set(sx, h / 2, -20 + i * 5);
    bldg.castShadow = true;
    scene.add(bldg);
    envObjects.entities.push(bldg);
  }
}

function createVehicle(color) {
  const group = new THREE.Group();

  // Body
  const bodyGeo = new THREE.BoxGeometry(1.8, 0.8, 3.5);
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.6 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.6;
  body.castShadow = true;
  group.add(body);

  // Cabin
  const cabinGeo = new THREE.BoxGeometry(1.4, 0.6, 1.5);
  const cabinMat = new THREE.MeshStandardMaterial({
    color: 0x87CEEB,
    roughness: 0.1,
    metalness: 0.9,
    transparent: true,
    opacity: 0.7,
  });
  const cabin = new THREE.Mesh(cabinGeo, cabinMat);
  cabin.position.set(0, 1.1, -0.3);
  group.add(cabin);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.15, 8);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
  [[-0.8, 0.25, 1.1], [0.8, 0.25, 1.1], [-0.8, 0.25, -1.1], [0.8, 0.25, -1.1]].forEach(pos => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.position.set(...pos);
    wheel.rotation.z = Math.PI / 2;
    group.add(wheel);
  });

  // Headlights
  const lightGeo = new THREE.SphereGeometry(0.08, 4, 4);
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xFFFFAA });
  [[-0.6, 0.5, 1.76], [0.6, 0.5, 1.76]].forEach(pos => {
    const hl = new THREE.Mesh(lightGeo, lightMat);
    hl.position.set(...pos);
    group.add(hl);
  });

  // Taillights
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xFF0000 });
  [[-0.6, 0.5, -1.76], [0.6, 0.5, -1.76]].forEach(pos => {
    const tl = new THREE.Mesh(lightGeo, tailMat);
    tl.position.set(...pos);
    group.add(tl);
  });

  return group;
}

function createTrafficLight() {
  const group = new THREE.Group();

  // Pole
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 4, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.8 });
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.y = 2;
  group.add(pole);

  // Box
  const boxGeo = new THREE.BoxGeometry(0.4, 1.0, 0.3);
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
  const box = new THREE.Mesh(boxGeo, boxMat);
  box.position.y = 4.2;
  group.add(box);

  // Lights
  const lightColors = [0xFF0000, 0xFFAA00, 0x00FF00];
  lightColors.forEach((color, i) => {
    const lGeo = new THREE.SphereGeometry(0.1, 6, 6);
    const lMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3 });
    const light = new THREE.Mesh(lGeo, lMat);
    light.position.set(0, 4.5 - i * 0.35, 0.16);
    light.userData.update = (delta, elapsed) => {
      const cycle = Math.floor(elapsed / 3) % 3;
      light.material.opacity = (cycle === i) ? 1 : 0.2;
    };
    group.add(light);
  });

  return group;
}

/* ========================================
   NOISE ENVIRONMENT
   Indoor/outdoor scene with ambient elements
   ======================================== */
export function createNoiseEnvironment(scene, envObjects) {
  // Sky
  const skyGeo = new THREE.SphereGeometry(200, 32, 15);
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x1a1a30, side: THREE.BackSide });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
  envObjects.sky = sky;

  // Ground (indoor floor feeling)
  const groundGeo = new THREE.PlaneGeometry(40, 40);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x2a2a3a, roughness: 0.5, metalness: 0.2 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  envObjects.ground = ground;

  // Walls
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e1e35, roughness: 0.8, side: THREE.DoubleSide });
  const wallPositions = [
    { pos: [0, 4, -15], rot: [0, 0, 0], size: [30, 8, 0.3] },
    { pos: [0, 4, 15], rot: [0, 0, 0], size: [30, 8, 0.3] },
    { pos: [-15, 4, 0], rot: [0, Math.PI / 2, 0], size: [30, 8, 0.3] },
    { pos: [15, 4, 0], rot: [0, Math.PI / 2, 0], size: [30, 8, 0.3] },
  ];

  wallPositions.forEach(w => {
    const geo = new THREE.BoxGeometry(...w.size);
    const wall = new THREE.Mesh(geo, wallMat);
    wall.position.set(...w.pos);
    if (w.rot) wall.rotation.set(...w.rot);
    wall.receiveShadow = true;
    scene.add(wall);
    envObjects.entities.push(wall);
  });

  // Ceiling
  const ceilGeo = new THREE.PlaneGeometry(30, 30);
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.9, side: THREE.DoubleSide });
  const ceil = new THREE.Mesh(ceilGeo, ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 8;
  scene.add(ceil);
  envObjects.entities.push(ceil);

  // Audio visualizer-like objects (sound source proxies)
  for (let i = 0; i < 8; i++) {
    const geo = new THREE.TorusGeometry(0.5 + Math.random() * 0.5, 0.08, 8, 24);
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHSL(Math.random() * 0.3 + 0.5, 0.8, 0.5),
      emissive: new THREE.Color().setHSL(Math.random() * 0.3 + 0.5, 0.5, 0.2),
      roughness: 0.3,
      metalness: 0.7,
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.position.set(
      -8 + Math.random() * 16,
      1 + Math.random() * 5,
      -8 + Math.random() * 16
    );

    const baseScale = 0.8 + Math.random() * 0.4;
    const speed = 1 + Math.random() * 2;
    const phase = Math.random() * Math.PI * 2;
    const rotSpeed = 0.5 + Math.random();

    ring.userData.update = (delta, elapsed) => {
      ring.rotation.x += rotSpeed * delta;
      ring.rotation.z += rotSpeed * 0.7 * delta;

      const pulse = 1 + Math.sin(elapsed * speed + phase) * 0.3;
      ring.scale.setScalar(baseScale * pulse);

      ring.material.emissiveIntensity = 0.2 + Math.sin(elapsed * speed * 2 + phase) * 0.3;
    };

    scene.add(ring);
    envObjects.entities.push(ring);
  }

  // Floating particles (sound representation)
  const particleCount = 200;
  const particleGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const velocities = [];

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 28;
    positions[i * 3 + 1] = Math.random() * 7 + 0.5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 28;
    velocities.push({
      x: (Math.random() - 0.5) * 0.5,
      y: (Math.random() - 0.5) * 0.3,
      z: (Math.random() - 0.5) * 0.5,
    });
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const particleMat = new THREE.PointsMaterial({
    color: 0x8B85FF,
    size: 0.08,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  particles.userData.update = (delta) => {
    const pos = particles.geometry.attributes.position.array;
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] += velocities[i].x * delta;
      pos[i * 3 + 1] += velocities[i].y * delta;
      pos[i * 3 + 2] += velocities[i].z * delta;

      // Bounce
      if (Math.abs(pos[i * 3]) > 14) velocities[i].x *= -1;
      if (pos[i * 3 + 1] < 0.2 || pos[i * 3 + 1] > 7.5) velocities[i].y *= -1;
      if (Math.abs(pos[i * 3 + 2]) > 14) velocities[i].z *= -1;
    }
    particles.geometry.attributes.position.needsUpdate = true;
  };
  scene.add(particles);
  envObjects.entities.push(particles);

  // Point lights for ambiance
  const colors = [0x6C63FF, 0x00D9FF, 0xFF6E40, 0x00E676];
  colors.forEach((color, i) => {
    const light = new THREE.PointLight(color, 0.8, 15);
    light.position.set(
      Math.cos(i * Math.PI / 2) * 8,
      3,
      Math.sin(i * Math.PI / 2) * 8
    );

    light.userData.update = (delta, elapsed) => {
      light.intensity = 0.5 + Math.sin(elapsed * (1 + i * 0.3)) * 0.3;
    };

    scene.add(light);
    envObjects.lights.push(light);
    envObjects.entities.push(light);
  });
}

/* ========================================
   FOREST ENVIRONMENT
   Calm, natural scene with trees, soft fog, and floating pollen
   ======================================== */
export function createForestEnvironment(scene, envObjects) {
  // 🌌 Soft daytime sky
  const skyGeo = new THREE.SphereGeometry(200, 32, 15);
  const skyMat = new THREE.MeshBasicMaterial({
    color: 0x87cfff,
    side: THREE.BackSide,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
  envObjects.sky = sky;

  // 🌿 Grass ground
  const groundGeo = new THREE.PlaneGeometry(100, 100);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x2f5d2f,
    roughness: 1,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  envObjects.ground = ground;

  // 🌲 Trees
  for (let i = 0; i < 80; i++) {
    const tree = createTree();
    tree.position.set(
      (Math.random() - 0.5) * 80,
      0,
      (Math.random() - 0.5) * 80
    );
    scene.add(tree);
    envObjects.entities.push(tree);
  }

  // 🌫️ Calm exponential fog
  scene.fog = new THREE.FogExp2(0xaad3ff, 0.015);

  // 💡 Soft sunlight
  const ambient = new THREE.AmbientLight(0xffffff, 0.6);
  const sun = new THREE.DirectionalLight(0xffffff, 0.8);
  sun.position.set(10, 20, 10);
  sun.castShadow = true;
  scene.add(ambient);
  scene.add(sun);
  envObjects.lights.push(ambient, sun);

  // ✨ Floating pollen / dust particles
  const particleGeo = new THREE.BufferGeometry();
  const count = 300;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3]     = (Math.random() - 0.5) * 60;
    pos[i * 3 + 1] = Math.random() * 10;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 60;
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

  const particleMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.08,
    transparent: true,
    opacity: 0.5,
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  particles.userData.update = (delta) => {
    particles.rotation.y += delta * 0.02;
  };
  scene.add(particles);
  envObjects.entities.push(particles);
}

function createTree() {
  const group = new THREE.Group();

  // Trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.3, 2),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21 })
  );
  trunk.position.y = 1;
  trunk.castShadow = true;
  group.add(trunk);

  // Leaves — slight random scale gives variety
  const leafScale = 0.8 + Math.random() * 0.6;
  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x2e7d32 })
  );
  leaves.position.y = 2.5;
  leaves.scale.setScalar(leafScale);
  leaves.castShadow = true;
  group.add(leaves);

  return group;
}
