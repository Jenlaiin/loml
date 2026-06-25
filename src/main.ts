import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import './style.css'

const app = document.getElementById('app') as HTMLElement

const scene = new THREE.Scene()

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100)
camera.position.set(0, 0, 9)

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.1
app.appendChild(renderer.domElement)

const pmrem = new THREE.PMREMGenerator(renderer)
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.5).texture

const shape = new THREE.Shape()
shape.moveTo(0, -3.1)
shape.bezierCurveTo(1.0, -2.3, 3.05, -0.4, 3.0, 1.3)
shape.bezierCurveTo(3.0, 3.0, 1.35, 3.15, 0, 1.95)
shape.bezierCurveTo(-1.35, 3.15, -3.0, 3.0, -3.0, 1.3)
shape.bezierCurveTo(-3.05, -0.4, -1.0, -2.3, 0, -3.1)

const geometry = new THREE.ExtrudeGeometry(shape, {
  depth: 1.3,
  bevelEnabled: true,
  bevelSegments: 24,
  bevelSize: 0.35,
  bevelThickness: 0.45,
  curveSegments: 160,
})
geometry.center()
geometry.computeVertexNormals()

const material = new THREE.MeshPhysicalMaterial({
  color: 0xe11d48,
  roughness: 0.28,
  metalness: 0.0,
  clearcoat: 1.0,
  clearcoatRoughness: 0.22,
  sheen: 0.6,
  sheenColor: new THREE.Color(0xff7aa8),
  emissive: 0x2a000d,
  emissiveIntensity: 0.35,
  envMapIntensity: 1.0,
  dithering: true,
})

const heart = new THREE.Mesh(geometry, material)
heart.scale.set(0.72, 0.72, 0.72)
scene.add(heart)

function makeLetterTexture(ch: string): THREE.CanvasTexture {
  const size = 512
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d') as CanvasRenderingContext2D
  g.font = 'bold 360px Georgia, "Times New Roman", serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.shadowColor = 'rgba(255,150,185,0.9)'
  g.shadowBlur = 28
  g.fillStyle = '#fff3f7'
  g.fillText(ch, size / 2, size / 2 + 18)
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 4
  return tex
}

function makeLetterMesh(ch: string): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    map: makeLetterTexture(ch),
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.5,
    metalness: 0.0,
    emissive: 0xff789e,
    emissiveIntensity: 0.25,
    depthWrite: false,
  })
  return new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), mat)
}

geometry.computeBoundingBox()
const bb = geometry.boundingBox as THREE.Box3

const letterE = makeLetterMesh('E')
letterE.position.set(0, 0.4, bb.max.z + 0.02)
heart.add(letterE)

const letterJ = makeLetterMesh('J')
letterJ.position.set(0, 0.4, bb.min.z - 0.02)
letterJ.rotation.y = Math.PI
heart.add(letterJ)

function makeGlowTexture(): THREE.CanvasTexture {
  const size = 64
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d') as CanvasRenderingContext2D
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.3, 'rgba(255,180,210,0.9)')
  grd.addColorStop(1, 'rgba(255,120,170,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(c)
}

const PARTICLE_COUNT = 260
const positions = new Float32Array(PARTICLE_COUNT * 3)
for (let i = 0; i < PARTICLE_COUNT; i++) {
  const r = 6 + Math.random() * 9
  const theta = Math.random() * Math.PI * 2
  const phi = Math.acos(2 * Math.random() - 1)
  positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
  positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
  positions[i * 3 + 2] = r * Math.cos(phi)
}
const pGeo = new THREE.BufferGeometry()
pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
const pMat = new THREE.PointsMaterial({
  size: 0.35,
  map: makeGlowTexture(),
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  color: 0xff9bc4,
})
const particles = new THREE.Points(pGeo, pMat)
scene.add(particles)

scene.add(new THREE.AmbientLight(0xffffff, 0.5))

const key = new THREE.DirectionalLight(0xffffff, 2.2)
key.position.set(5, 6, 8)
scene.add(key)

const rim = new THREE.DirectionalLight(0xff6699, 1.6)
rim.position.set(-6, -2, -4)
scene.add(rim)

const fill = new THREE.PointLight(0xff99cc, 1.0, 50)
fill.position.set(0, 0, 6)
scene.add(fill)

const controls = new OrbitControls(camera, renderer.domElement)
controls.enableDamping = true
controls.dampingFactor = 0.08
controls.rotateSpeed = 0.9
controls.enablePan = false
controls.minDistance = 5
controls.maxDistance = 16
controls.autoRotate = true
controls.autoRotateSpeed = 1.2

controls.addEventListener('start', () => {
  controls.autoRotate = false
})

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})

function animate(): void {
  requestAnimationFrame(animate)
  particles.rotation.y += 0.0006
  particles.rotation.x += 0.0003
  controls.update()
  renderer.render(scene, camera)
}
animate()
