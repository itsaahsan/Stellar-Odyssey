import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

class StellarOdyssey {
    constructor() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
        this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('webgl-canvas'), antialias: true, alpha: true });
        this.clock = new THREE.Clock();
        this.mouse = new THREE.Vector2();
        this.raycaster = new THREE.Raycaster();
        this.worlds = {};
        this.currentWorld = 'nebula';
        this.interactiveObjects = [];
        this.fps = 60;
        this.frameCount = 0;
        this.lastTime = performance.now();
        this.worldIndex = 0;
        this.worldNames = ['nebula', 'blackhole', 'crystal', 'aurora'];

        this.init();
        this.createWorlds();
        this.setupPostProcessing();
        this.setupEventListeners();
        this.applyInitialWorld();
        this.animate();
        this.simulateLoading();
    }

    applyInitialWorld() {
        const hash = window.location.hash.replace('#', '');
        const valid = ['nebula', 'blackhole', 'crystal', 'aurora'];
        if (valid.includes(hash)) {
            const btn = document.querySelector(`.nav-btn[data-world="${hash}"]`);
            if (btn) {
                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.switchWorld(hash);
            }
        }
    }

    init() {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.2;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;

        this.camera.position.set(0, 0, 100);
        this.camera.lookAt(0, 0, 0);

        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.enablePan = false;
        this.controls.minDistance = 30;
        this.controls.maxDistance = 300;
        this.controls.autoRotate = true;
        this.controls.autoRotateSpeed = 0.3;

        const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
        this.scene.add(ambientLight);

        const pointLight1 = new THREE.PointLight(0x6366f1, 3, 500);
        pointLight1.position.set(50, 50, 50);
        this.scene.add(pointLight1);

        const pointLight2 = new THREE.PointLight(0x06b6d4, 2, 500);
        pointLight2.position.set(-50, -50, 50);
        this.scene.add(pointLight2);

        window.addEventListener('resize', () => this.onWindowResize());
    }

    createWorlds() {
        this.createNebulaWorld();
        this.createBlackHoleWorld();
        this.createCrystalWorld();
        this.createAuroraWorld();
        this.worlds.nebula.visible = true;
    }

    createNebulaWorld() {
        const world = new THREE.Group();
        world.visible = false;

        const nebulaGeometry = new THREE.BufferGeometry();
        const nebulaCount = 20000;
        const positions = new Float32Array(nebulaCount * 3);
        const colors = new Float32Array(nebulaCount * 3);
        const sizes = new Float32Array(nebulaCount);
        const velocities = new Float32Array(nebulaCount * 3);

        const colorPalette = [
            [0.39, 0.4, 0.94],
            [0.66, 0.33, 0.97],
            [0.02, 0.71, 0.83],
            [0.99, 0.33, 0.53],
            [0.58, 0.2, 0.9]
        ];

        for (let i = 0; i < nebulaCount; i++) {
            const i3 = i * 3;
            const radius = Math.random() * 250;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i3 + 2] = radius * Math.cos(phi);

            const colorChoice = colorPalette[Math.floor(Math.random() * colorPalette.length)];
            colors[i3] = colorChoice[0];
            colors[i3 + 1] = colorChoice[1];
            colors[i3 + 2] = colorChoice[2];

            sizes[i] = Math.random() * 3 + 0.5;

            velocities[i3] = (Math.random() - 0.5) * 0.02;
            velocities[i3 + 1] = (Math.random() - 0.5) * 0.02;
            velocities[i3 + 2] = (Math.random() - 0.5) * 0.02;
        }

        nebulaGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        nebulaGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        nebulaGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        const nebulaMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                pixelRatio: { value: this.renderer.getPixelRatio() }
            },
            vertexShader: `
                attribute float size;
                attribute vec3 color;
                varying vec3 vColor;
                varying float vAlpha;
                uniform float time;
                uniform float pixelRatio;

                void main() {
                    vColor = color;
                    vec3 pos = position;
                    pos.x += sin(time * 0.3 + position.y * 0.008) * 3.0;
                    pos.y += cos(time * 0.2 + position.x * 0.008) * 3.0;
                    pos.z += sin(time * 0.25 + position.z * 0.005) * 2.0;

                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    float dist = length(mvPosition.xyz);
                    vAlpha = smoothstep(300.0, 50.0, dist);
                    gl_PointSize = size * pixelRatio * (300.0 / -mvPosition.z);
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vAlpha;

                void main() {
                    vec2 center = gl_PointCoord - vec2(0.5);
                    float dist = length(center);
                    if (dist > 0.5) discard;

                    float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
                    alpha = pow(alpha, 1.5);
                    vec3 glow = vColor * 1.5;
                    vec3 finalColor = mix(vColor, glow, alpha);
                    gl_FragColor = vec4(finalColor, alpha * vAlpha * 0.9);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const nebulaParticles = new THREE.Points(nebulaGeometry, nebulaMaterial);
        world.add(nebulaParticles);

        for (let i = 0; i < 30; i++) {
            const starSize = 0.5 + Math.random() * 2;
            const starGeometry = new THREE.SphereGeometry(starSize, 16, 16);
            const starColor = new THREE.Color().setHSL(Math.random() * 0.2 + 0.55, 0.8, 0.8);
            const starMaterial = new THREE.MeshBasicMaterial({ color: starColor });
            const star = new THREE.Mesh(starGeometry, starMaterial);

            const distance = 50 + Math.random() * 200;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            star.position.set(
                distance * Math.sin(phi) * Math.cos(theta),
                distance * Math.sin(phi) * Math.sin(theta),
                distance * Math.cos(phi)
            );

            star.userData = {
                type: 'star',
                title: this.getStarName(),
                description: this.getStarDescription(),
                pulseSpeed: 1 + Math.random() * 2,
                baseScale: 1
            };
            world.add(star);
            this.interactiveObjects.push(star);
        }

        const coreGeometry = new THREE.IcosahedronGeometry(8, 2);
        const coreMaterial = new THREE.MeshBasicMaterial({
            color: 0x6366f1,
            wireframe: true,
            transparent: true,
            opacity: 0.4
        });
        const core = new THREE.Mesh(coreGeometry, coreMaterial);
        core.userData = {
            type: 'core',
            title: 'Nebula Core',
            description: 'The heart of the nebula where gravity compresses gas and dust, igniting the birth of new stars. This cosmic nursery has been creating stellar bodies for millions of years.',
            rotationSpeed: 0.005
        };
        world.add(core);
        this.interactiveObjects.push(core);

        this.scene.add(world);
        this.worlds.nebula = world;
    }

    createBlackHoleWorld() {
        const world = new THREE.Group();
        world.visible = false;

        const blackHoleGeometry = new THREE.SphereGeometry(10, 64, 64);
        const blackHoleMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 }
            },
            vertexShader: `
                varying vec3 vNormal;
                varying vec3 vPosition;
                void main() {
                    vNormal = normalize(normalMatrix * normal);
                    vPosition = position;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec3 vNormal;
                varying vec3 vPosition;
                uniform float time;

                void main() {
                    float intensity = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
                    vec3 darkColor = vec3(0.02, 0.0, 0.05);
                    vec3 edgeColor = vec3(0.1, 0.0, 0.2);
                    vec3 color = mix(darkColor, edgeColor, intensity);
                    float distortion = sin(vPosition.y * 10.0 + time) * 0.05;
                    color += vec3(0.05, 0.0, 0.1) * distortion;
                    gl_FragColor = vec4(color, 1.0);
                }
            `
        });

        const blackHole = new THREE.Mesh(blackHoleGeometry, blackHoleMaterial);
        world.add(blackHole);

        for (let ring = 0; ring < 3; ring++) {
            const accretionGeometry = new THREE.TorusGeometry(22 + ring * 8, 3 + ring, 64, 200);
            const accretionMaterial = new THREE.ShaderMaterial({
                uniforms: {
                    time: { value: 0 },
                    ringIndex: { value: ring }
                },
                vertexShader: `
                    varying vec2 vUv;
                    varying vec3 vNormal;
                    varying vec3 vPosition;
                    uniform float time;

                    void main() {
                        vUv = uv;
                        vNormal = normalize(normalMatrix * normal);
                        vPosition = position;
                        vec3 pos = position;
                        pos += normal * sin(uv.x * 20.0 + time * 2.0) * 0.3;
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                    }
                `,
                fragmentShader: `
                    varying vec2 vUv;
                    varying vec3 vNormal;
                    varying vec3 vPosition;
                    uniform float time;
                    uniform float ringIndex;

                    void main() {
                        float intensity = pow(0.6 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
                        vec3 innerColor = vec3(1.0, 0.4, 0.0);
                        vec3 midColor = vec3(1.0, 0.7, 0.2);
                        vec3 outerColor = vec3(0.8, 0.2, 0.0);
                        vec3 color = mix(innerColor, midColor, vUv.x);
                        color = mix(color, outerColor, vUv.y);
                        float pulse = sin(vUv.x * 15.0 + time * 3.0 + ringIndex) * 0.3 + 0.7;
                        color *= pulse;
                        float edgeFade = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
                        float alpha = intensity * edgeFade * 0.85;
                        gl_FragColor = vec4(color * intensity * 2.0, alpha);
                    }
                `,
                transparent: true,
                side: THREE.DoubleSide,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });

            const accretionDisk = new THREE.Mesh(accretionGeometry, accretionMaterial);
            accretionDisk.rotation.x = Math.PI / 2.2 + ring * 0.1;
            accretionDisk.rotation.z = ring * 0.2;
            world.add(accretionDisk);
        }

        for (let i = 0; i < 8000; i++) {
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(3);
            const angle = Math.random() * Math.PI * 2;
            const radius = 25 + Math.random() * 100;
            const height = (Math.random() - 0.5) * 30;

            positions[0] = Math.cos(angle) * radius;
            positions[1] = height;
            positions[2] = Math.sin(angle) * radius;

            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

            const hue = 0.05 + Math.random() * 0.1;
            const material = new THREE.PointsMaterial({
                color: new THREE.Color().setHSL(hue, 0.9, 0.6),
                size: 0.4 + Math.random() * 0.4,
                transparent: true,
                opacity: 0.7
            });

            const particle = new THREE.Points(geometry, material);
            particle.userData = { angle, radius, speed: 0.1 + Math.random() * 0.2, height };
            world.add(particle);
        }

        const portalGeometry = new THREE.TorusKnotGeometry(6, 2, 128, 32);
        const portalMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 }
            },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vNormal;
                uniform float time;

                void main() {
                    vUv = uv;
                    vNormal = normalize(normalMatrix * normal);
                    vec3 pos = position;
                    pos += normal * sin(pos.x * 5.0 + time * 2.0) * 0.2;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                varying vec3 vNormal;
                uniform float time;

                void main() {
                    float fresnel = pow(1.0 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
                    vec3 color1 = vec3(1.0, 0.3, 0.0);
                    vec3 color2 = vec3(0.5, 0.0, 1.0);
                    vec3 color = mix(color1, color2, sin(vUv.x * 10.0 + time) * 0.5 + 0.5);
                    color += fresnel * vec3(0.5, 0.2, 1.0);
                    gl_FragColor = vec4(color, fresnel * 0.9);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        const portal = new THREE.Mesh(portalGeometry, portalMaterial);
        portal.position.set(0, 0, -60);
        portal.userData = {
            type: 'portal',
            title: 'Wormhole Gateway',
            description: 'A theoretical tunnel through spacetime, connecting distant regions of the universe. This Einstein-Rosen bridge弯曲 light and matter across impossible distances.',
            rotationSpeed: 0.008
        };
        world.add(portal);
        this.interactiveObjects.push(portal);

        this.scene.add(world);
        this.worlds.blackhole = world;
    }

    createCrystalWorld() {
        const world = new THREE.Group();
        world.visible = false;

        const crystalCount = 120;
        for (let i = 0; i < crystalCount; i++) {
            const height = 4 + Math.random() * 18;
            const radius = 1 + Math.random() * 4;
            const segments = 5 + Math.floor(Math.random() * 3);
            const geometry = new THREE.ConeGeometry(radius, height, segments);

            const hue = 0.65 + Math.random() * 0.35;
            const saturation = 0.6 + Math.random() * 0.3;
            const lightness = 0.4 + Math.random() * 0.2;
            const color = new THREE.Color().setHSL(hue % 1, saturation, lightness);

            const material = new THREE.MeshPhongMaterial({
                color: color,
                emissive: color.clone().multiplyScalar(0.2),
                transparent: true,
                opacity: 0.85,
                shininess: 150,
                specular: new THREE.Color(0xffffff),
                side: THREE.DoubleSide
            });

            const crystal = new THREE.Mesh(geometry, material);

            const angle = Math.random() * Math.PI * 2;
            const dist = 10 + Math.random() * 100;
            crystal.position.set(
                Math.cos(angle) * dist,
                -15 + Math.random() * 8,
                Math.sin(angle) * dist
            );

            crystal.rotation.x = (Math.random() - 0.5) * 0.4;
            crystal.rotation.z = (Math.random() - 0.5) * 0.4;

            crystal.userData = {
                type: 'crystal',
                title: this.getCrystalName(),
                description: this.getCrystalDescription(),
                baseY: crystal.position.y,
                pulsePhase: Math.random() * Math.PI * 2,
                baseColor: color.clone()
            };

            world.add(crystal);
            this.interactiveObjects.push(crystal);
        }

        const floorGeometry = new THREE.CircleGeometry(180, 128);
        const floorMaterial = new THREE.MeshPhongMaterial({
            color: 0x0a0a15,
            transparent: true,
            opacity: 0.6,
            shininess: 100,
            specular: 0x222244
        });
        const floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -15;
        world.add(floor);

        for (let i = 0; i < 5000; i++) {
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(3);

            positions[0] = (Math.random() - 0.5) * 350;
            positions[1] = Math.random() * 120 - 15;
            positions[2] = (Math.random() - 0.5) * 350;

            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

            const hue = 0.7 + Math.random() * 0.2;
            const material = new THREE.PointsMaterial({
                color: new THREE.Color().setHSL(hue, 0.8, 0.7),
                size: 0.3 + Math.random() * 0.6,
                transparent: true,
                opacity: 0.5,
                blending: THREE.AdditiveBlending
            });

            const dust = new THREE.Points(geometry, material);
            world.add(dust);
        }

        const orbGeometry = new THREE.OctahedronGeometry(5, 0);
        const orbMaterial = new THREE.MeshPhongMaterial({
            color: 0xa855f7,
            emissive: 0x581c87,
            transparent: true,
            opacity: 0.9,
            shininess: 200,
            specular: 0xffffff
        });
        const orb = new THREE.Mesh(orbGeometry, orbMaterial);
        orb.position.set(0, 20, 0);
        orb.userData = {
            type: 'orb',
            title: 'Crystal Resonance Orb',
            description: 'A perfectly formed octahedral crystal that amplifies and harmonizes the energy of all nearby crystals. Legends say it can grant wishes to those pure of heart.',
            pulsePhase: 0
        };
        world.add(orb);
        this.interactiveObjects.push(orb);

        this.scene.add(world);
        this.worlds.crystal = world;
    }

    createAuroraWorld() {
        const world = new THREE.Group();
        world.visible = false;

        const auroraGeometry = new THREE.PlaneGeometry(500, 150, 150, 80);
        const auroraMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                color1: { value: new THREE.Color(0x00ff87) },
                color2: { value: new THREE.Color(0x60efff) },
                color3: { value: new THREE.Color(0xff00ff) },
                color4: { value: new THREE.Color(0x00ffff) }
            },
            vertexShader: `
                varying vec2 vUv;
                varying float vElevation;
                uniform float time;

                void main() {
                    vUv = uv;
                    vec3 pos = position;
                    float wave1 = sin(pos.x * 0.015 + time * 0.8) * 20.0;
                    float wave2 = cos(pos.x * 0.02 + time * 0.6) * 15.0;
                    float wave3 = sin(pos.y * 0.03 + time * 0.4) * 10.0;
                    pos.z += wave1 + wave2 + wave3;
                    pos.y += sin(pos.x * 0.01 + time * 0.3) * 8.0;
                    vElevation = pos.z;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                varying float vElevation;
                uniform float time;
                uniform vec3 color1;
                uniform vec3 color2;
                uniform vec3 color3;
                uniform vec3 color4;

                void main() {
                    float t1 = sin(vUv.x * 6.28 + time) * 0.5 + 0.5;
                    float t2 = cos(vUv.x * 4.0 + time * 0.7) * 0.5 + 0.5;
                    vec3 color = mix(color1, color2, t1);
                    color = mix(color, color3, t2);
                    color = mix(color, color4, sin(vUv.y * 3.14) * 0.5 + 0.5);
                    float alpha = sin(vUv.y * 3.14159) * 0.8;
                    alpha *= (1.0 - abs(vUv.x - 0.5) * 2.0);
                    float elevationBoost = smoothstep(0.0, 30.0, vElevation) * 0.3;
                    alpha += elevationBoost;
                    gl_FragColor = vec4(color, alpha * 0.7);
                }
            `,
            transparent: true,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const aurora = new THREE.Mesh(auroraGeometry, auroraMaterial);
        aurora.position.y = 40;
        aurora.rotation.x = Math.PI / 5;
        world.add(aurora);

        const secondAurora = aurora.clone();
        secondAurora.material = auroraMaterial.clone();
        secondAurora.position.y = 35;
        secondAurora.position.z = -50;
        secondAurora.rotation.x = Math.PI / 4;
        world.add(secondAurora);

        const starsGeometry = new THREE.BufferGeometry();
        const starsCount = 10000;
        const starsPositions = new Float32Array(starsCount * 3);
        const starsColors = new Float32Array(starsCount * 3);
        const starSizes = new Float32Array(starsCount);

        for (let i = 0; i < starsCount; i++) {
            const i3 = i * 3;
            starsPositions[i3] = (Math.random() - 0.5) * 600;
            starsPositions[i3 + 1] = (Math.random() - 0.5) * 600;
            starsPositions[i3 + 2] = (Math.random() - 0.5) * 600;

            const brightness = 0.7 + Math.random() * 0.3;
            starsColors[i3] = brightness;
            starsColors[i3 + 1] = brightness;
            starsColors[i3 + 2] = brightness;

            starSizes[i] = Math.random() * 1.5 + 0.3;
        }

        starsGeometry.setAttribute('position', new THREE.BufferAttribute(starsPositions, 3));
        starsGeometry.setAttribute('color', new THREE.BufferAttribute(starsColors, 3));
        starsGeometry.setAttribute('size', new THREE.BufferAttribute(starSizes, 1));

        const starsMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                pixelRatio: { value: this.renderer.getPixelRatio() }
            },
            vertexShader: `
                attribute float size;
                attribute vec3 color;
                varying vec3 vColor;
                varying float vSize;
                uniform float time;
                uniform float pixelRatio;

                void main() {
                    vColor = color;
                    vSize = size;
                    vec3 pos = position;
                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    float twinkle = sin(time * 2.0 + position.x * 0.1 + position.y * 0.1) * 0.3 + 0.7;
                    gl_PointSize = size * twinkle * pixelRatio * (300.0 / -mvPosition.z);
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vSize;

                void main() {
                    vec2 center = gl_PointCoord - vec2(0.5);
                    float dist = length(center);
                    if (dist > 0.5) discard;
                    float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
                    vec3 glow = vColor * (1.0 + (1.0 - dist * 2.0));
                    gl_FragColor = vec4(glow, alpha * 0.9);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const stars = new THREE.Points(starsGeometry, starsMaterial);
        world.add(stars);

        const moonGeometry = new THREE.SphereGeometry(18, 64, 64);
        const moonMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 }
            },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vNormal;
                varying vec3 vPosition;

                void main() {
                    vUv = uv;
                    vNormal = normalize(normalMatrix * normal);
                    vPosition = position;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                varying vec3 vNormal;
                varying vec3 vPosition;
                uniform float time;

                void main() {
                    float fresnel = pow(1.0 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
                    vec3 baseColor = vec3(0.85, 0.85, 0.9);
                    vec3 glowColor = vec3(0.4, 0.6, 1.0);
                    vec3 color = mix(baseColor, glowColor, fresnel);
                    float crater = sin(vPosition.x * 5.0) * cos(vPosition.y * 5.0) * 0.05;
                    color += crater;
                    float pulse = sin(time * 0.5) * 0.05 + 0.95;
                    gl_FragColor = vec4(color * pulse, 1.0);
                }
            `
        });

        const moon = new THREE.Mesh(moonGeometry, moonMaterial);
        moon.position.set(90, 60, -120);
        moon.userData = {
            type: 'moon',
            title: 'Phantom Moon',
            description: 'A celestial body that exists between dimensions, its luminous surface reflecting light from realities that never came to be. Ancient civilizations believed it held the key to immortality.',
            pulsePhase: 0
        };
        world.add(moon);
        this.interactiveObjects.push(moon);

        this.scene.add(world);
        this.worlds.aurora = world;
    }

    setupPostProcessing() {
        this.composer = new EffectComposer(this.renderer);

        const renderPass = new RenderPass(this.scene, this.camera);
        this.composer.addPass(renderPass);

        const bloomPass = new UnrealBloomPass(
            new THREE.Vector2(window.innerWidth, window.innerHeight),
            1.5,
            0.5,
            0.8
        );
        bloomPass.threshold = 0.1;
        bloomPass.strength = 1.8;
        bloomPass.radius = 0.5;
        this.composer.addPass(bloomPass);
        this.bloomPass = bloomPass;

        const vignetteShader = {
            uniforms: {
                tDiffuse: { value: null },
                offset: { value: 1.0 },
                darkness: { value: 1.2 }
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform sampler2D tDiffuse;
                uniform float offset;
                uniform float darkness;
                varying vec2 vUv;

                void main() {
                    vec4 texel = texture2D(tDiffuse, vUv);
                    vec2 uv = (vUv - vec2(0.5)) * vec2(offset);
                    float vignette = 1.0 - dot(uv, uv);
                    texel.rgb *= mix(1.0 - darkness, 1.0, vignette);
                    gl_FragColor = texel;
                }
            `
        };

        const vignettePass = new ShaderPass(vignetteShader);
        this.composer.addPass(vignettePass);
    }

    setupEventListeners() {
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
        });

        window.addEventListener('click', (e) => {
            if (e.target.closest('#ui-overlay')) return;
            this.raycaster.setFromCamera(this.mouse, this.camera);
            const intersects = this.raycaster.intersectObjects(this.interactiveObjects);
            if (intersects.length > 0) {
                const object = intersects[0].object;
                this.showModal(object.userData);
            }
        });

        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.switchWorld(btn.dataset.world);
            });
        });

        document.querySelector('#portal-modal .close-btn').addEventListener('click', () => {
            document.getElementById('portal-modal').classList.add('hidden');
        });

        document.getElementById('portal-modal').addEventListener('click', (e) => {
            if (e.target.id === 'portal-modal') {
                document.getElementById('portal-modal').classList.add('hidden');
            }
        });

        document.getElementById('info-btn').addEventListener('click', () => {
            document.getElementById('about-modal').classList.remove('hidden');
        });

        document.querySelector('#about-modal .close-btn').addEventListener('click', () => {
            document.getElementById('about-modal').classList.add('hidden');
        });

        document.getElementById('about-modal').addEventListener('click', (e) => {
            if (e.target.id === 'about-modal') {
                document.getElementById('about-modal').classList.add('hidden');
            }
        });

        document.getElementById('fullscreen-btn').addEventListener('click', () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen();
            } else {
                document.exitFullscreen();
            }
        });

        for (let i = 0; i < 6; i++) {
            const particle = document.createElement('div');
            particle.className = 'modal-particle';
            document.getElementById('modal-particles').appendChild(particle);
        }
    }

    switchWorld(worldName) {
        Object.values(this.worlds).forEach(world => world.visible = false);
        this.worlds[worldName].visible = true;
        this.currentWorld = worldName;
        this.worldIndex = this.worldNames.indexOf(worldName);

        const titles = {
            nebula: 'Cosmic Nebula',
            blackhole: 'Event Horizon',
            crystal: 'Crystal Cavern',
            aurora: 'Aurora Borealis'
        };

        const descriptions = {
            nebula: 'Drift through swirling clouds of interstellar gas and newborn stars',
            blackhole: 'Witness the raw power of a gravitational singularity warping spacetime',
            crystal: 'Explore a cavern of ancient crystals pulsing with cosmic energy',
            aurora: 'Dance beneath the cosmic lights of a distant world\'s magnetic field'
        };

        const particles = {
            nebula: '20,000',
            blackhole: '8,000',
            crystal: '5,000',
            aurora: '10,000'
        };

        const objects = {
            nebula: '31',
            blackhole: '1',
            crystal: '121',
            aurora: '1'
        };

        document.getElementById('world-title').textContent = titles[worldName];
        document.getElementById('world-desc').textContent = descriptions[worldName];
        document.getElementById('world-badge').textContent = `World ${this.worldIndex + 1}/4`;
        document.getElementById('world-particles').textContent = particles[worldName];
        document.getElementById('world-objects').textContent = objects[worldName];

        const worldInfo = document.getElementById('world-info');
        worldInfo.style.animation = 'none';
        worldInfo.offsetHeight;
        worldInfo.style.animation = 'slideUp 0.8s ease forwards';

        const cameraPositions = {
            nebula: new THREE.Vector3(0, 0, 100),
            blackhole: new THREE.Vector3(50, 30, 80),
            crystal: new THREE.Vector3(30, 20, 70),
            aurora: new THREE.Vector3(0, 40, 90)
        };

        this.animateCamera(cameraPositions[worldName]);
    }

    animateCamera(targetPosition) {
        const startPosition = this.camera.position.clone();
        const duration = 1500;
        const startTime = Date.now();

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);

            this.camera.position.lerpVectors(startPosition, targetPosition, eased);

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        animate();
    }

    showModal(data) {
        const icons = {
            star: '✦',
            core: '◆',
            portal: '◈',
            crystal: '◇',
            orb: '◉',
            moon: '○'
        };

        document.getElementById('modal-icon').textContent = icons[data.type] || '✦';
        document.getElementById('modal-title').textContent = data.title;
        document.getElementById('modal-desc').textContent = data.description;
        document.getElementById('portal-modal').classList.remove('hidden');
    }

    updateParticles(time) {
        const world = this.worlds[this.currentWorld];
        if (!world) return;

        world.traverse(child => {
            if (child.material && child.material.uniforms && child.material.uniforms.time) {
                child.material.uniforms.time.value = time;
            }

            if (child.userData.type === 'crystal') {
                child.position.y = child.userData.baseY + Math.sin(time * 1.5 + child.userData.pulsePhase) * 0.8;
                child.rotation.y += 0.003;
                const pulse = 0.9 + Math.sin(time * 2 + child.userData.pulsePhase) * 0.1;
                child.scale.set(pulse, 1, pulse);
            }

            if (child.userData.type === 'star') {
                const scale = child.userData.baseScale + Math.sin(time * child.userData.pulseSpeed) * 0.15;
                child.scale.set(scale, scale, scale);
            }

            if (child.userData.type === 'portal' || child.userData.type === 'core') {
                child.rotation.y += child.userData.rotationSpeed;
                child.rotation.x += child.userData.rotationSpeed * 0.3;
            }

            if (child.userData.type === 'orb') {
                child.rotation.y += 0.01;
                child.rotation.x += 0.005;
                const scale = 1 + Math.sin(time * 1.5) * 0.1;
                child.scale.set(scale, scale, scale);
            }

            if (child.userData.type === 'moon') {
                child.rotation.y += 0.001;
            }

            if (child.isPoints && child.userData.angle !== undefined) {
                child.userData.angle += child.userData.speed * 0.01;
                const pos = child.geometry.attributes.position.array;
                pos[0] = Math.cos(child.userData.angle) * child.userData.radius;
                pos[2] = Math.sin(child.userData.angle) * child.userData.radius;
                child.geometry.attributes.position.needsUpdate = true;
            }
        });
    }

    updateFPS() {
        this.frameCount++;
        const currentTime = performance.now();
        if (currentTime - this.lastTime >= 1000) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.lastTime = currentTime;
            document.getElementById('fps-counter').textContent = this.fps;
        }
    }

    updateParticleCount() {
        const world = this.worlds[this.currentWorld];
        if (!world) return;
        let count = 0;
        world.traverse(child => {
            if (child.isPoints) {
                count += child.geometry.attributes.position.count;
            }
        });
        document.getElementById('particle-count').textContent = count.toLocaleString();
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.composer.setSize(window.innerWidth, window.innerHeight);
    }

    simulateLoading() {
        const progressBar = document.getElementById('loading-progress');
        const loadingText = document.querySelector('.loading-text');
        const messages = [
            'Initializing cosmic parameters...',
            'Loading stellar configurations...',
            'Generating nebula particles...',
            'Calibrating black hole dynamics...',
            'Rendering crystal formations...',
            'Activating aurora generators...',
            'Preparing your journey...'
        ];

        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 15 + 5;
            if (progress >= 100) {
                progress = 100;
                clearInterval(interval);
                setTimeout(() => {
                    document.getElementById('loading-screen').classList.add('hidden');
                }, 500);
            }
            progressBar.style.width = progress + '%';
            const msgIndex = Math.min(Math.floor(progress / 15), messages.length - 1);
            loadingText.textContent = messages[msgIndex];
        }, 300);
    }

    getStarName() {
        const names = ['Polaris', 'Sirius', 'Vega', 'Arcturus', 'Rigel', 'Betelgeuse', 'Aldebaran', 'Antares', 'Deneb', 'Canopus'];
        return names[Math.floor(Math.random() * names.length)];
    }

    getStarDescription() {
        const descriptions = [
            'This ancient star has burned for billions of years, witnessing the birth and death of countless worlds.',
            'A beacon in the darkness, guiding lost travelers through the cosmic void.',
            'Born from the remnants of a supernova, this star carries the memory of its magnificent death.',
            'Its light has traveled for millions of years just to reach this moment.',
            'A binary companion whispers secrets of gravitational dance across the eons.'
        ];
        return descriptions[Math.floor(Math.random() * descriptions.length)];
    }

    getCrystalName() {
        const names = ['Amethyst Resonator', 'Celestial Quartz', 'Void Diamond', 'Prismatic Core', 'Nebula Fragment', 'Star Shard', 'Void Pearl', 'Cosmic Opal'];
        return names[Math.floor(Math.random() * names.length)];
    }

    getCrystalDescription() {
        const descriptions = [
            'This ancient crystal resonates with cosmic energy, amplifying the thoughts of those who touch it.',
            'Formed under extreme pressure in the heart of a dying star, it pulses with captured starlight.',
            'Legends say this crystal can open portals to parallel dimensions when struck by moonlight.',
            'The crystal\'s surface shifts through colors that don\'t exist in our visible spectrum.',
            'It hums with a frequency that matches the cosmic microwave background radiation.'
        ];
        return descriptions[Math.floor(Math.random() * descriptions.length)];
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const time = this.clock.getElapsedTime();

        this.updateParticles(time);
        this.updateFPS();

        if (Math.floor(time * 10) % 10 === 0) {
            this.updateParticleCount();
        }

        this.controls.update();
        this.composer.render();
    }
}

new StellarOdyssey();
