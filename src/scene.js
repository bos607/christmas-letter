import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { gsap } from 'gsap'

// Scene units use x for left/right, y for height, and z for depth; +z faces the camera.
// Edit these shared colors to recolor the room without hunting through each object.
const palette = {
  wall: '#f5dcd7',
  wallLight: '#f9e9e3',
  blush: '#e9b9b5',
  rose: '#ce8588',
  cream: '#fff3df',
  ivory: '#fffaf0',
  wood: '#a86e55',
  woodLight: '#c48b6e',
  pine: '#81927b',
  pineDark: '#647a68',
  gold: '#d8ad67',
  red: '#bd6b70',
  sky: '#b8cbd0',
}

// Reuse soft, matte materials so the handmade objects feel like painted miniatures.
const material = (color, roughness = 0.78, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra })

export function createChristmasRoom(canvas) {
  // The scene and camera are framed around the room's center; resize() adapts that framing.
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#efd2ce')
  scene.fog = new THREE.Fog('#efd2ce', 20, 42)

  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 70)
  camera.position.set(0.28, 5.2, 14)
  camera.lookAt(0, 3.15, -0.55)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
  // Cap pixel density to keep the detailed scene smooth on high-resolution displays.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8))
  renderer.shadowMap.enabled = true
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const room = new THREE.Group()
  scene.add(room)
  const animated = []
  const twinkleLights = []
  const snowPositions = []

  // Shared mesh helpers keep object placement, shadows, and materials consistent.
  // addMesh accepts optional rotation, scale, and shadow settings for special shapes.
  const addMesh = (geometry, mat, parent, position, options = {}) => {
    const mesh = new THREE.Mesh(geometry, mat)
    mesh.position.set(...position)
    if (options.rotation) mesh.rotation.set(...options.rotation)
    if (options.scale) mesh.scale.set(...options.scale)
    mesh.castShadow = options.castShadow ?? true
    mesh.receiveShadow = options.receiveShadow ?? true
    parent.add(mesh)
    return mesh
  }
  // A non-zero radius gives boxes the rounded, toy-like edges used on furniture and gifts.
  const box = (parent, size, position, color, radius = 0, options = {}) => {
    const geometry = radius
      ? new RoundedBoxGeometry(...size, 4, radius)
      : new THREE.BoxGeometry(...size)
    return addMesh(geometry, material(color, options.roughness ?? 0.8), parent, position, options)
  }
  const sphere = (parent, radius, position, color, options = {}) =>
    addMesh(
      new THREE.SphereGeometry(radius, 18, 14),
      material(color, options.roughness ?? 0.58, options.material ?? {}),
      parent,
      position,
      options,
    )
  const cylinder = (parent, top, bottom, height, position, color, segments = 20) =>
    addMesh(
      new THREE.CylinderGeometry(top, bottom, height, segments, 1),
      material(color),
      parent,
      position,
    )

  // Warm ambient fill plus a soft key light create depth without realistic hard contrast.
  // The window and desk lamp add localized pools of warm light to the room.
  scene.add(new THREE.HemisphereLight('#fff8ed', '#b98987', 1.55))
  const keyLight = new THREE.DirectionalLight('#fff1dd', 3.2)
  keyLight.position.set(-5, 10, 7)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.left = -10
  keyLight.shadow.camera.right = 10
  keyLight.shadow.camera.top = 10
  keyLight.shadow.camera.bottom = -6
  keyLight.shadow.bias = -0.0004
  scene.add(keyLight)
  const windowGlow = new THREE.PointLight('#ffe3c3', 34, 10, 2)
  windowGlow.position.set(-2.2, 4.4, -1.7)
  scene.add(windowGlow)

  // ROOM SHELL
  // The back wall is at z=-3.15; the camera looks in from positive z.
  // The rails and evenly spaced strips form the painted wainscoting.
  box(room, [14, 8, 0.38], [0, 4, -3.15], palette.wall, 0)
  box(room, [14, 2.05, 0.11], [0, 1.05, -2.91], palette.wallLight, 0)
  box(room, [14, 0.12, 0.16], [0, 2.16, -2.79], '#f2d1ca', 0.035)
  box(room, [14, 0.09, 0.13], [0, 2.3, -2.82], palette.cream, 0.03)
  for (let x = -6.2; x <= 6.21; x += 0.82) {
    box(room, [0.045, 1.66, 0.035], [x, 1.18, -2.825], '#e7c1bc', 0.015, {
      castShadow: false,
    })
  }
  for (let x = -6.2; x <= 6.21; x += 2.46) {
    box(room, [0.085, 1.78, 0.055], [x, 1.18, -2.78], '#efd0ca', 0.025)
  }
  box(room, [14, 0.22, 0.15], [0, 0.1, -2.93], '#d9aaa5', 0.04)
  box(room, [14, 0.18, 0.12], [0, 7.72, -3.0], '#f8e6dc', 0.04)
  // The floor plane is rotated flat and receives shadows from the furniture.
  addMesh(
    new THREE.PlaneGeometry(14, 9.5),
    material('#d9b4a3', 0.93),
    room,
    [0, -0.045, 1.1],
    { rotation: [-Math.PI / 2, 0, 0], receiveShadow: true, castShadow: false },
  )

  // WINDOW
  // These three coordinates anchor the frame, glass, curtains, snow, and outdoor scenery.
  const wx = -2.45
  const wy = 4.45
  const wz = -2.91
  box(room, [4.08, 3.2, 0.15], [wx, wy, wz], '#d39e98', 0.1)
  box(room, [3.76, 2.89, 0.11], [wx, wy, wz + 0.09], palette.cream, 0.055)
  box(room, [3.48, 2.61, 0.06], [wx, wy, wz + 0.16], palette.sky, 0.025, {
    castShadow: false,
  })

  const moon = sphere(room, 0.32, [wx - 0.86, wy + 0.72, wz + 0.205], '#fff0d6', {
    material: { emissive: '#e8d4a9', emissiveIntensity: 0.35 },
  })
  moon.castShadow = false
  // Layer two simple curved snowbanks and tiny fir silhouettes behind the glass.
  const hillShape = new THREE.Shape()
  hillShape.moveTo(-1.72, -1.3)
  hillShape.bezierCurveTo(-1.05, -0.48, -0.35, -0.72, 0.2, -1.18)
  hillShape.bezierCurveTo(0.82, -0.48, 1.25, -0.55, 1.72, -1.08)
  hillShape.lineTo(1.72, -1.32)
  hillShape.closePath()
  addMesh(
    new THREE.ShapeGeometry(hillShape, 24),
    material('#eef1e8', 0.96),
    room,
    [wx, wy, wz + 0.2],
    { castShadow: false },
  )
  const farHillShape = new THREE.Shape()
  farHillShape.moveTo(-1.72, -1.28)
  farHillShape.bezierCurveTo(-1.3, -0.9, -0.8, -0.93, -0.42, -1.25)
  farHillShape.bezierCurveTo(0.0, -0.84, 0.6, -0.96, 1.72, -1.3)
  farHillShape.closePath()
  addMesh(
    new THREE.ShapeGeometry(farHillShape, 24),
    material('#dce5df', 0.92),
    room,
    [wx, wy, wz + 0.19],
    { castShadow: false },
  )
  for (const [tx, ty, scale] of [
    [-1.34, -0.36, 0.42],
    [-0.95, -0.55, 0.3],
    [0.95, -0.42, 0.38],
    [1.32, -0.56, 0.28],
  ]) {
    const tree = new THREE.Group()
    tree.position.set(wx + tx, wy + ty, wz + 0.21)
    room.add(tree)
    for (let layer = 0; layer < 3; layer += 1) {
      addMesh(
        new THREE.ConeGeometry(scale * (0.72 - layer * 0.12), scale * 0.9, 7),
        material('#9eafa3'),
        tree,
        [0, layer * 0.27, 0],
        { castShadow: false, receiveShadow: false },
      )
    }
  }

  // Frame entries are [x, y, width, height]; a second pair divides the panes.
  const frameZ = wz + 0.28
  for (const [x, y, w, h] of [
    [wx - 1.79, wy, 0.14, 2.72],
    [wx + 1.79, wy, 0.14, 2.72],
    [wx, wy + 1.36, 3.7, 0.14],
    [wx, wy - 1.36, 3.7, 0.14],
    [wx, wy, 0.105, 2.62],
    [wx, wy, 3.57, 0.105],
  ]) {
    box(room, [w, h, 0.12], [x, y, frameZ], '#fff3e4', 0.035)
  }
  box(room, [4.38, 0.16, 0.28], [wx, wy - 1.62, frameZ - 0.04], '#efd0c7', 0.055)
  box(room, [4.1, 0.07, 0.3], [wx, wy - 1.72, frameZ - 0.04], palette.cream, 0.035)

  for (const side of [-1, 1]) {
    const curtainShape = new THREE.Shape()
    curtainShape.moveTo(0, 0)
    curtainShape.lineTo(0.58, 0)
    curtainShape.bezierCurveTo(0.48, 0.72, 0.78, 1.75, 0.65, 2.72)
    curtainShape.lineTo(0, 2.72)
    curtainShape.bezierCurveTo(0.2, 1.72, -0.16, 0.8, 0, 0)
    addMesh(
      new THREE.ShapeGeometry(curtainShape, 20),
      material('#e6b9b6', 0.98, { side: THREE.DoubleSide }),
      room,
      [wx + side * 1.86 - (side < 0 ? 0.58 : 0), wy - 1.35, frameZ + 0.12],
      { castShadow: false, receiveShadow: false },
    )
    for (let fold = 0; fold < 3; fold += 1) {
      const x = wx + side * (1.92 + fold * 0.12)
      sphere(room, 0.055, [x, wy + 1.45, frameZ + 0.16], palette.gold, {
        castShadow: false,
      })
    }
  }
  const curtainRod = cylinder(
    room,
    0.045,
    0.045,
    4.3,
    [wx, wy + 1.51, frameZ + 0.12],
    palette.woodLight,
  )
  curtainRod.rotation.z = Math.PI / 2
  const curtainFinial = sphere(room, 0.11, [wx - 2.2, wy + 1.51, frameZ + 0.12], palette.gold)
  curtainFinial.castShadow = false
  const curtainFinialRight = sphere(
    room,
    0.11,
    [wx + 2.2, wy + 1.51, frameZ + 0.12],
    palette.gold,
  )
  curtainFinialRight.castShadow = false

  // SNOW
  // Increase snowCount for denser snowfall; flakes wrap to the top when they reach the sill.
  const snowCount = 185
  const snowGeometry = new THREE.BufferGeometry()
  const snowArray = new Float32Array(snowCount * 3)
  for (let i = 0; i < snowCount; i += 1) {
    const x = wx + (Math.random() - 0.5) * 3.35
    const y = wy + (Math.random() - 0.5) * 2.48
    const z = wz + 0.225
    snowArray.set([x, y, z], i * 3)
    snowPositions.push({ x, y, z, speed: 0.22 + Math.random() * 0.42, drift: Math.random() })
  }
  snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowArray, 3))
  const snow = new THREE.Points(
    snowGeometry,
    new THREE.PointsMaterial({
      color: '#fffdf5',
      size: 0.045,
      transparent: true,
      opacity: 0.88,
      sizeAttenuation: true,
      depthWrite: false,
    }),
  )
  snow.renderOrder = 2
  scene.add(snow)

  // RUG
  // The second circle is a subtle wireframe ring that suggests stitched edging.
  addMesh(
    new THREE.CircleGeometry(3.35, 72),
    material('#edcbc3', 0.99),
    room,
    [0.35, 0.015, 1.65],
    { rotation: [-Math.PI / 2, 0, 0], castShadow: false, receiveShadow: true },
  )
  addMesh(
    new THREE.CircleGeometry(3.1, 72),
    new THREE.MeshBasicMaterial({ color: '#e5bcb4', wireframe: true, transparent: true, opacity: 0.23 }),
    room,
    [0.35, 0.025, 1.65],
    { rotation: [-Math.PI / 2, 0, 0], castShadow: false, receiveShadow: false },
  )

  // WRITING DESK
  // dx and dz set the desk's center. Adjust the nearby coordinates together to move its details.
  const dx = 0.25
  const dz = 0.7
  box(room, [4.65, 0.24, 1.28], [dx, 2.05, dz], palette.wood, 0.1)
  box(room, [4.45, 0.08, 1.14], [dx, 1.91, dz], palette.woodLight, 0.035)
  box(room, [3.25, 0.46, 0.12], [dx, 1.62, dz + 0.6], '#a9715b', 0.06)
  box(room, [3.1, 0.09, 0.06], [dx, 1.83, dz + 0.68], '#c99072', 0.025)
  for (const x of [-1.62, 2.12]) {
    for (const z of [0.27, 1.12]) {
      cylinder(room, 0.085, 0.12, 1.55, [x, 0.88, z], '#98634f', 16)
      sphere(room, 0.13, [x, 0.12, z], '#98634f')
    }
  }
  for (const x of [-0.88, 0.25, 1.38]) {
    sphere(room, 0.065, [x, 1.62, 1.39], palette.gold)
  }
  box(room, [0.58, 0.065, 0.38], [dx, 2.2, 0.43], '#b87d61', 0.045)
  box(room, [0.12, 0.34, 0.14], [-1.68, 2.35, 0.35], '#efd9c8', 0.045)
  box(room, [0.12, 0.46, 0.14], [-1.5, 2.41, 0.35], '#d7a29a', 0.045)
  box(room, [0.12, 0.29, 0.14], [-1.32, 2.325, 0.35], '#f4e3d3', 0.045)
  for (const x of [-1.68, -1.5, -1.32]) {
    box(room, [0.1, 0.018, 0.145], [x, 2.35, 0.425], palette.gold, 0.009)
  }

  // DESK LAMP
  // The point light is deliberately subtle, so the shade glows without washing out the scene.
  cylinder(room, 0.25, 0.3, 0.1, [-0.8, 2.28, 0.24], palette.gold)
  cylinder(room, 0.09, 0.13, 0.78, [-0.8, 2.68, 0.24], palette.woodLight)
  sphere(room, 0.12, [-0.8, 3.04, 0.24], '#fff1cb', {
    material: { emissive: '#ffc97c', emissiveIntensity: 0.8 },
  })
  const shadeShape = new THREE.CylinderGeometry(0.38, 0.2, 0.48, 24)
  addMesh(shadeShape, material('#f4d8c6', 0.7, { side: THREE.DoubleSide }), room, [
    -0.8, 3.28, 0.24,
  ])
  const lampLight = new THREE.PointLight('#ffd29a', 14, 5, 2)
  lampLight.position.set(-0.8, 3.15, 0.2)
  room.add(lampLight)

  // DESK KEEPSAKES
  // Small handmade props: stacked books, cocoa, a clock, and a softly animated steam curl.
  box(room, [0.62, 0.12, 0.4], [1.23, 2.31, 0.35], '#ad785f', 0.035)
  box(room, [0.55, 0.13, 0.38], [1.2, 2.43, 0.35], '#eee0cf', 0.03)
  box(room, [0.61, 0.11, 0.42], [1.17, 2.55, 0.35], '#d99d97', 0.03)
  for (let i = 0; i < 6; i += 1) {
    box(room, [0.035, 0.075, 0.012], [0.96 + i * 0.085, 2.55, 0.14], '#f6dfc7', 0.006, {
      castShadow: false,
    })
  }
  cylinder(room, 0.16, 0.17, 0.38, [1.78, 2.43, 0.35], '#f0d7c7')
  cylinder(room, 0.15, 0.15, 0.025, [1.78, 2.63, 0.35], '#634843')
  sphere(room, 0.035, [1.78, 2.65, 0.35], '#fff2de')
  const mugHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.035, 10, 20),
    material('#f0d7c7'),
  )
  mugHandle.position.set(1.96, 2.44, 0.35)
  room.add(mugHandle)
  cylinder(room, 0.24, 0.24, 0.045, [-2.0, 2.26, 0.36], palette.gold)
  cylinder(room, 0.16, 0.21, 0.44, [-2.0, 2.5, 0.36], '#f4e3c9')
  cylinder(room, 0.11, 0.11, 0.025, [-2.0, 2.74, 0.36], '#a8745b')
  for (let i = 0; i < 3; i += 1) {
    const steam = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.013, 6, 18, Math.PI),
      new THREE.MeshBasicMaterial({ color: '#fff4e6', transparent: true, opacity: 0.55 }),
    )
    steam.position.set(-2.07 + i * 0.08, 2.94 + i * 0.1, 0.36)
    steam.rotation.z = Math.PI / 2
    room.add(steam)
    gsap.to(steam.position, {
      y: '+=0.12',
      x: '+=0.07',
      duration: 1.8 + i * 0.35,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      delay: i * 0.25,
    })
  }

  // CHRISTMAS TREE
  // Move tree.position to relocate the complete tree, including its ornaments and lights.
  const tree = new THREE.Group()
  tree.position.set(3.68, 0, -1.35)
  room.add(tree)
  cylinder(tree, 0.18, 0.22, 0.46, [0, 0.42, 0], '#9b6b53')
  cylinder(tree, 0.56, 0.49, 0.55, [0, 0.29, 0], '#d4a08c')
  cylinder(tree, 0.52, 0.57, 0.09, [0, 0.58, 0], '#e5bdad')
  // Each layer is { y: center height, h: cone height, r: cone radius }, from bottom to top.
  const treeLayers = [
    { y: 1.05, h: 1.45, r: 1.12 },
    { y: 1.85, h: 1.47, r: 0.9 },
    { y: 2.57, h: 1.43, r: 0.67 },
    { y: 3.19, h: 1.34, r: 0.45 },
  ]
  for (let i = 0; i < treeLayers.length; i += 1) {
    const layer = treeLayers[i]
    addMesh(
      new THREE.ConeGeometry(layer.r, layer.h, 18, 3),
      material(i % 2 ? '#829781' : '#718a76', 0.95),
      tree,
      [0, layer.y, 0],
    )
  }
  const garlandPoints = []
  for (let i = 0; i <= 105; i += 1) {
    const t = i / 105
    const y = 0.68 + t * 3.55
    const radius = 1.04 * (1 - t) + 0.1
    const angle = t * Math.PI * 9.5
    garlandPoints.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius))
  }
  const garlandCurve = new THREE.CatmullRomCurve3(garlandPoints)
  addMesh(
    new THREE.TubeGeometry(garlandCurve, 120, 0.018, 5, false),
    material('#e6c890', 0.5, { emissive: '#bd9250', emissiveIntensity: 0.13 }),
    tree,
    [0, 0, 0],
    { castShadow: false },
  )
  // Change this small palette or the loop counts below to customize the tree decorations.
  const baubleColors = ['#d58d8d', '#efd8ad', '#f4e7d2', '#b97478']
  for (let i = 0; i < 28; i += 1) {
    const t = 0.12 + ((i * 13) % 27) / 30
    const angle = i * 2.399
    const radius = 0.92 * (1 - t) + 0.08
    const y = 0.82 + t * 3.25
    const ornament = sphere(
      tree,
      i % 4 === 0 ? 0.105 : 0.075,
      [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
      baubleColors[i % baubleColors.length],
      { roughness: 0.38, material: { metalness: 0.08 } },
    )
    ornament.castShadow = true
  }
  for (let i = 0; i < 24; i += 1) {
    const t = i / 24
    const angle = t * Math.PI * 9.5
    const y = 0.68 + t * 3.55
    const radius = 1.04 * (1 - t) + 0.1
    const light = sphere(
      tree,
      0.045,
      [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
      i % 3 === 0 ? '#fff1cf' : '#f8d7b4',
      {
        material: { emissive: '#ffd294', emissiveIntensity: 0.95 },
        castShadow: false,
      },
    )
    twinkleLights.push(light)
  }
  const starShape = new THREE.Shape()
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2
    const radius = i % 2 === 0 ? 0.32 : 0.14
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (i === 0) starShape.moveTo(x, y)
    else starShape.lineTo(x, y)
  }
  starShape.closePath()
  const treeStar = addMesh(
    new THREE.ExtrudeGeometry(starShape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.02, bevelSegments: 2 }),
    material('#e9c578', 0.35, { emissive: '#d29d49', emissiveIntensity: 0.28, metalness: 0.12 }),
    tree,
    [0, 3.98, 0],
  )
  treeStar.rotation.y = Math.PI / 2

  // PRESENTS
  // addGift takes floor position, box width/height, wrapping color, and ribbon color.
  const addGift = (x, z, width, height, color, ribbon) => {
    const gift = new THREE.Group()
    gift.position.set(x, 0, z)
    room.add(gift)
    box(gift, [width, height, width * 0.82], [0, height / 2, 0], color, 0.1)
    box(gift, [width + 0.055, 0.12, width * 0.87], [0, height - 0.035, 0], ribbon, 0.04)
    box(gift, [0.12, height + 0.03, width * 0.85], [0, height / 2, 0], ribbon, 0.035)
    box(gift, [width + 0.04, height + 0.03, 0.11], [0, height / 2, 0], ribbon, 0.035)
    const bow = sphere(gift, 0.105, [0, height + 0.08, 0], ribbon)
    bow.scale.set(1, 0.7, 0.85)
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 18, Math.PI * 1.55), material(ribbon))
      loop.position.set(side * 0.12, height + 0.12, 0)
      loop.rotation.z = side * 0.55
      gift.add(loop)
    }
    return gift
  }
  addGift(2.55, 0.0, 1.0, 0.9, '#e8c1b6', '#f8e8d8')
  addGift(3.48, 0.12, 0.84, 1.28, '#f3e4cf', '#ce8c86')
  addGift(4.23, -0.12, 0.9, 0.72, '#c98783', '#f4dfc9')
  addGift(3.08, -0.45, 0.63, 0.58, '#e6b4ad', '#dfc487')

  // WALL KEEPSAKE
  // A tiny framed ornament balances the larger window on the opposite side.
  box(room, [1.25, 1.45, 0.09], [4.82, 5.22, -2.88], '#d6a49a', 0.055)
  box(room, [1.08, 1.28, 0.045], [4.82, 5.22, -2.81], '#f4e6d6', 0.025)
  const ornamentCircle = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.035, 8, 32),
    material('#d1a96c'),
  )
  ornamentCircle.position.set(4.82, 5.32, -2.76)
  room.add(ornamentCircle)
  sphere(room, 0.16, [4.82, 5.3, -2.75], '#d28a86')
  for (let i = 0; i < 5; i += 1) {
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      material('#83917c'),
    )
    leaf.scale.set(0.46, 1.1, 0.3)
    leaf.position.set(4.82 + (i % 2 ? 0.13 : -0.13), 4.94 + i * 0.035, -2.73)
    leaf.rotation.z = (i - 2) * 0.42
    room.add(leaf)
  }

  // FLOATING HEARTS
  // These are outlined Three.js curves in front of the room; change the loop count or
  // duration below to adjust how many hearts appear and how slowly they drift.
  const heartMaterial = new THREE.LineBasicMaterial({
    color: '#bd7078',
    transparent: true,
    opacity: 0.77,
    depthTest: false,
  })
  const hearts = []
  for (let i = 0; i < 8; i += 1) {
    const points = []
    for (let step = 0; step < 72; step += 1) {
      const t = (step / 72) * Math.PI * 2
      const x = (16 * Math.sin(t) ** 3) / 34
      const y =
        (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 34
      points.push(new THREE.Vector3(x, y, 0))
    }
    const heart = new THREE.Group()
    const baseScale = 0.27 + (i % 3) * 0.075
    heart.userData.baseScale = baseScale
    const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), heartMaterial)
    heart.add(line)
    heart.scale.setScalar(baseScale)
    heart.position.set(-5.3 + ((i * 37) % 105) / 10, 1.15 + ((i * 29) % 47) / 10, 2.9)
    heart.rotation.z = ((i % 3) - 1) * 0.12
    heart.renderOrder = 5
    scene.add(heart)
    hearts.push(heart)
    const duration = 4.7 + (i % 4) * 1.1
    gsap.to(heart.position, {
      y: '+=0.72',
      x: `+=${i % 2 ? 0.22 : -0.22}`,
      duration,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      delay: i * 0.34,
    })
    gsap.to(heart.rotation, {
      z: heart.rotation.z + (i % 2 ? 0.14 : -0.14),
      duration: duration * 0.72,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      delay: i * 0.2,
    })
  }

  // Slow, looping GSAP motions keep the room and camera feeling gently alive.
  gsap.to(room.position, {
    x: 0.12,
    y: 0.035,
    duration: 5.8,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
  })
  const cameraDrift = { x: 0 }
  gsap.to(cameraDrift, {
    x: 0.4,
    duration: 7.4,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
  })

  // Offset each light's pulse so the tree twinkles rather than blinking all at once.
  for (const light of twinkleLights) {
    gsap.to(light.material, {
      emissiveIntensity: 0.28,
      duration: 0.9 + Math.random() * 1.2,
      repeat: -1,
      yoyo: true,
      delay: Math.random() * 1.6,
      ease: 'sine.inOut',
    })
  }

  // Keep the drawing buffer in sync with the canvas and reframe tall, narrow screens.
  let frame
  let disposed = false
  let compactLayout = false
  const resize = () => {
    const width = canvas.clientWidth || window.innerWidth
    const height = canvas.clientHeight || window.innerHeight
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // On portrait screens, favor the tree and desk instead of shrinking the whole room.
    compactLayout = width / height < 0.78
    if (compactLayout) {
      camera.position.z = 16.4
      camera.position.y = 5.5
      camera.fov = 47
    } else {
      camera.position.z = 14
      camera.position.y = 5.2
      camera.fov = 39
    }
    camera.lookAt(0, 3.15, -0.55)
    camera.updateProjectionMatrix()
  }
  // Update snow positions and draw one frame. requestAnimationFrame pauses on disposal.
  const render = () => {
    if (disposed) return
    for (const [index, flake] of snowPositions.entries()) {
      flake.y -= flake.speed * 0.012
      flake.x += Math.sin(performance.now() * 0.0004 + flake.drift * 12) * 0.0014
      if (flake.y < wy - 1.26) {
        flake.y = wy + 1.26
        flake.x = wx + (Math.random() - 0.5) * 3.35
      }
      snowArray[index * 3] = flake.x
      snowArray[index * 3 + 1] = flake.y
    }
    snowGeometry.attributes.position.needsUpdate = true
    camera.position.x = (compactLayout ? 1 : 0.28) + cameraDrift.x * 0.35
    camera.lookAt(compactLayout ? 1 : 0, 3.15, -0.55)
    renderer.render(scene, camera)
    frame = requestAnimationFrame(render)
  }
  window.addEventListener('resize', resize)
  resize()
  render()

  return {
    playHeartFlutter() {
      // NO uses this small staggered bounce as visual feedback without leaving the scene.
      hearts.forEach((heart, index) => {
        const scale = heart.userData.baseScale
        gsap.fromTo(
          heart.scale,
          { x: scale * 0.72, y: scale * 0.72, z: scale * 0.72 },
          {
            x: scale,
            y: scale,
            z: scale,
            duration: 0.55,
            delay: index * 0.035,
            ease: 'back.out(2.8)',
          },
        )
      })
    },
    dispose() {
      // Stop the render loop and long-running tweens when the page or HMR module is replaced.
      disposed = true
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      gsap.killTweensOf(room.position)
      gsap.killTweensOf(cameraDrift)
      hearts.forEach((heart) => {
        gsap.killTweensOf(heart.position)
        gsap.killTweensOf(heart.rotation)
        gsap.killTweensOf(heart.scale)
      })
      twinkleLights.forEach((light) => gsap.killTweensOf(light.material))
      renderer.dispose()
    },
  }
}
