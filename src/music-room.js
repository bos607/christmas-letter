import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { gsap } from 'gsap'

const colors = {
  wall: '#eee4ba',
  panel: '#f6edcf',
  trim: '#fff2d6',
  floor: '#c7a982',
  wood: '#96694e',
  woodLight: '#b88a65',
  gold: '#d3b06d',
  shade: '#f1dba8',
}

const mat = (color, roughness = 0.78, options = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...options })

export function createMusicRoom(canvas) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#eee4ba')
  scene.fog = new THREE.Fog('#eee4ba', 22, 46)

  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 70)
  camera.position.set(0, 5.2, 14)

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8))
  renderer.shadowMap.enabled = true
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08

  const room = new THREE.Group()
  scene.add(room)
  const addMesh = (geometry, material, parent, position, options = {}) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(...position)
    if (options.rotation) mesh.rotation.set(...options.rotation)
    mesh.castShadow = options.castShadow ?? true
    mesh.receiveShadow = options.receiveShadow ?? true
    parent.add(mesh)
    return mesh
  }
  const box = (parent, size, position, color, radius = 0) => {
    const geometry = radius
      ? new RoundedBoxGeometry(...size, 4, radius)
      : new THREE.BoxGeometry(...size)
    return addMesh(geometry, mat(color), parent, position)
  }
  const cylinder = (parent, radiusTop, radiusBottom, height, position, color, segments = 24) =>
    addMesh(
      new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
      mat(color),
      parent,
      position,
    )

  const hemisphereLight = new THREE.HemisphereLight('#fff8dd', '#aa855b', 1.7)
  scene.add(hemisphereLight)
  const keyLight = new THREE.DirectionalLight('#fff1ce', 2.5)
  keyLight.position.set(-5, 9, 6)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  keyLight.shadow.camera.left = -9
  keyLight.shadow.camera.right = 9
  keyLight.shadow.camera.top = 9
  keyLight.shadow.camera.bottom = -6
  scene.add(keyLight)

  // Warm paneled walls, picture rail, and a matte wood floor echo the pink room's proportions.
  box(room, [14, 8, 0.36], [0, 4, -3.1], colors.wall)
  box(room, [14, 2.05, 0.1], [0, 1.05, -2.88], colors.panel)
  box(room, [14, 0.12, 0.14], [0, 2.12, -2.78], '#e0cf9f', 0.035)
  box(room, [14, 0.08, 0.13], [0, 2.27, -2.8], colors.trim, 0.025)
  box(room, [14, 0.18, 0.13], [0, 0.1, -2.91], '#d8c08f', 0.035)
  for (let x = -6.2; x <= 6.21; x += 0.9) {
    box(room, [0.04, 1.66, 0.035], [x, 1.15, -2.81], '#e4d4a9', 0.012)
  }
  addMesh(
    new THREE.PlaneGeometry(14, 9.5),
    mat(colors.floor, 0.95),
    room,
    [0, -0.04, 1.1],
    { rotation: [-Math.PI / 2, 0, 0], castShadow: false },
  )

  // The antique writing table is the shared stage for the lamp and record player.
  const tableTopY = 2.02
  const tableX = 0.15
  const tableZ = 0.58
  box(room, [5.1, 0.22, 1.8], [tableX, tableTopY, tableZ], colors.wood, 0.12)
  box(room, [4.85, 0.07, 1.58], [tableX, tableTopY - 0.14, tableZ], colors.woodLight, 0.04)
  box(room, [4.2, 0.08, 0.1], [tableX, 1.68, tableZ + 0.8], '#875e49', 0.025)
  for (const x of [-1.95, 2.25]) {
    for (const z of [-0.08, 1.24]) {
      cylinder(room, 0.095, 0.135, 1.65, [x, 0.84, z], '#855d47', 16)
      cylinder(room, 0.17, 0.19, 0.09, [x, 0.13, z], '#855d47', 16)
    }
  }
  for (const x of [-0.8, 0.15, 1.1]) {
    const pull = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), mat(colors.gold))
    pull.position.set(x, 1.72, 1.43)
    room.add(pull)
  }

  // The table lamp stays lit until the song ends, then dims slowly with the room.
  const lampX = -1.72
  const lampZ = 0.34
  cylinder(room, 0.27, 0.32, 0.11, [lampX, tableTopY + 0.08, lampZ], colors.gold)
  cylinder(room, 0.105, 0.15, 0.78, [lampX, tableTopY + 0.51, lampZ], colors.woodLight)
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 16, 12),
    mat('#fff0c4', 0.55, { emissive: '#ffcf77', emissiveIntensity: 0.7 }),
  )
  lampBulb.position.set(lampX, tableTopY + 0.92, lampZ)
  room.add(lampBulb)
  const lampShade = addMesh(
    new THREE.CylinderGeometry(0.48, 0.22, 0.54, 24),
    mat(colors.shade, 0.8, { side: THREE.DoubleSide }),
    room,
    [lampX, tableTopY + 1.06, lampZ],
  )
  const lampLight = new THREE.PointLight('#ffd994', 24, 8, 2)
  lampLight.position.set(lampX, tableTopY + 1.02, lampZ)
  room.add(lampLight)

  // A small framed botanical print and a low stack of books keep the room gently dressed.
  box(room, [1.35, 1.52, 0.1], [4.35, 5.16, -2.85], '#b88d61', 0.06)
  box(room, [1.15, 1.32, 0.045], [4.35, 5.16, -2.78], '#f7edcf', 0.03)
  const printStem = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.026, 8, 28, Math.PI),
    mat('#76826a'),
  )
  printStem.position.set(4.35, 5.25, -2.73)
  printStem.rotation.z = Math.PI
  room.add(printStem)
  for (let index = 0; index < 4; index += 1) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), mat('#929678'))
    leaf.scale.set(0.55, 1.2, 0.3)
    leaf.position.set(4.35 + (index % 2 ? 0.16 : -0.16), 5.03 + index * 0.1, -2.72)
    leaf.rotation.z = (index - 1.5) * 0.42
    room.add(leaf)
  }
  box(room, [0.62, 0.13, 0.42], [-2.5, 2.17, 0.43], '#977051', 0.035)
  box(room, [0.56, 0.12, 0.38], [-2.54, 2.3, 0.43], '#e8d8ae', 0.03)

  // The turntable is hidden until the listener acknowledges the earphones prompt.
  const player = new THREE.Group()
  player.position.set(0.96, tableTopY + 0.12, 0.62)
  player.visible = false
  room.add(player)
  box(player, [2.05, 0.3, 1.52], [0, 0, 0], '#8f6048', 0.1)
  box(player, [1.88, 0.1, 1.36], [0, 0.17, 0], '#bd9167', 0.055)
  box(player, [1.72, 0.04, 0.1], [0, 0.16, -0.69], '#765345', 0.02)
  cylinder(player, 0.6, 0.6, 0.045, [-0.12, 0.245, -0.06], '#4a3e3a', 64)

  const record = new THREE.Group()
  record.position.set(-0.12, 0.275, -0.06)
  player.add(record)
  const disc = cylinder(record, 0.57, 0.57, 0.035, [0, 0, 0], '#332f30', 64)
  disc.material.roughness = 0.38
  for (const radius of [0.27, 0.34, 0.42, 0.49]) {
    const groove = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.006, 5, 72),
      new THREE.MeshStandardMaterial({ color: '#75645d', roughness: 0.44 }),
    )
    groove.rotation.x = Math.PI / 2
    groove.position.y = 0.022
    record.add(groove)
  }
  cylinder(record, 0.17, 0.17, 0.013, [0, 0.026, 0], '#d4a36f', 32)
  cylinder(record, 0.035, 0.035, 0.018, [0, 0.038, 0], '#f2dfb6', 20)

  const tonearmBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.08, 20), mat(colors.gold))
  tonearmBase.position.set(0.72, 0.26, -0.39)
  player.add(tonearmBase)
  const tonearm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.78, 12), mat('#e0c58f'))
  tonearm.position.set(0.48, 0.29, -0.22)
  tonearm.rotation.z = -Math.PI / 2
  player.add(tonearm)
  const stylus = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), mat('#b58559'))
  stylus.position.set(0.1, 0.25, -0.22)
  player.add(stylus)
  const playerKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.045, 18), mat(colors.gold))
  playerKnob.position.set(0.75, 0.25, 0.46)
  player.add(playerKnob)

  let resizeFrame
  let recordTween
  let endingTimeline
  let disposed = false
  let compactLayout = false
  const resize = () => {
    const width = canvas.clientWidth || window.innerWidth
    const height = canvas.clientHeight || window.innerHeight
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    compactLayout = width / height < 0.78
    camera.position.set(compactLayout ? 0.55 : 0, compactLayout ? 5.4 : 5.2, compactLayout ? 16.3 : 14)
    camera.lookAt(compactLayout ? 0.45 : 0, 3.05, -0.45)
    camera.updateProjectionMatrix()
  }
  const render = () => {
    if (disposed) return
    renderer.render(scene, camera)
    resizeFrame = requestAnimationFrame(render)
  }
  window.addEventListener('resize', resize)
  resize()
  render()

  return {
    showPlayer() {
      player.visible = true
      gsap.fromTo(
        player.scale,
        { x: 0.82, y: 0.82, z: 0.82 },
        { x: 1, y: 1, z: 1, duration: 0.85, ease: 'back.out(1.5)' },
      )
      gsap.fromTo(player.position, { y: tableTopY + 0.55 }, { y: tableTopY + 0.12, duration: 0.85, ease: 'power2.out' })
    },
    setPlaying(playing) {
      if (playing && !recordTween) {
        recordTween = gsap.to(record.rotation, {
          y: record.rotation.y + Math.PI * 2,
          duration: 3.4,
          repeat: -1,
          ease: 'none',
        })
      } else if (playing) {
        recordTween?.resume()
      } else {
        recordTween?.pause()
      }
    },
    finishSong() {
      recordTween?.kill()
      recordTween = undefined
      gsap.to(record.rotation, {
        y: record.rotation.y + Math.PI * 1.5,
        duration: 2.8,
        ease: 'power2.out',
      })
      endingTimeline = gsap.timeline()
        .to(lampLight, { intensity: 0, duration: 8, ease: 'sine.inOut' }, 0)
        .to(lampBulb.material, { emissiveIntensity: 0, duration: 7, ease: 'sine.inOut' }, 0)
        .to(hemisphereLight, { intensity: 0, duration: 3, ease: 'sine.inOut' }, 8)
        .to(keyLight, { intensity: 0, duration: 3, ease: 'sine.inOut' }, 8)
        .to(scene.background, { r: 0, g: 0, b: 0, duration: 3, ease: 'sine.inOut' }, 8)
        .to(scene.fog.color, { r: 0, g: 0, b: 0, duration: 3, ease: 'sine.inOut' }, 8)
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(resizeFrame)
      window.removeEventListener('resize', resize)
      endingTimeline?.kill()
      gsap.killTweensOf(player.scale)
      gsap.killTweensOf(player.position)
      gsap.killTweensOf(record.rotation)
      gsap.killTweensOf([hemisphereLight, keyLight, lampLight, lampBulb.material, scene.background, scene.fog.color])
      recordTween?.kill()
      renderer.dispose()
    },
  }
}
