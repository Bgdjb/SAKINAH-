// Procedural 3D cartoon scene (three.js, dynamically imported — loaded only when /game opens).
// Emerald island with dome mosque, library, palms, clouds — no external assets required.

const QUALITY = {
  lite: { dpr: 1, shadows: false, clouds: 2, particles: 60 },
  balanced: { dpr: 1.75, shadows: true, clouds: 3, particles: 110 },
  high: { dpr: 2, shadows: true, clouds: 5, particles: 170 },
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

export async function createScene(container, { quality = 'balanced', motion = true } = {}) {
  if (!webglAvailable()) return null
  const THREE = await import('three')
  const q = QUALITY[quality] || QUALITY.balanced

  const renderer = new THREE.WebGLRenderer({ antialias: q.dpr > 1, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.dpr))
  renderer.setSize(container.clientWidth || 600, container.clientHeight || 360)
  if (q.shadows) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
  }
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#0a1f19')
  scene.fog = new THREE.Fog('#0a1f19', 26, 60)

  const camera = new THREE.PerspectiveCamera(42, (container.clientWidth || 600) / (container.clientHeight || 360), 0.1, 120)
  const camTarget = new THREE.Vector3(0, 1.6, 0)
  let camAngle = Math.PI * 0.15
  const camRadius = 20
  camera.position.set(Math.sin(camAngle) * camRadius, 9.5, Math.cos(camAngle) * camRadius)
  camera.lookAt(camTarget)

  // lights
  const hemi = new THREE.HemisphereLight('#cfeee2', '#2a2113', 0.95)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight('#fff3d6', 1.6)
  sun.position.set(9, 16, 6)
  if (q.shadows) {
    sun.castShadow = true
    sun.shadow.mapSize.set(quality === 'high' ? 2048 : 1024, quality === 'high' ? 2048 : 1024)
    sun.shadow.camera.left = -16; sun.shadow.camera.right = 16
    sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16
    sun.shadow.camera.far = 50
  }
  scene.add(sun)
  scene.add(new THREE.AmbientLight('#3d5a50', 0.5))

  const disposables = []
  const mat = (color, opts = {}) => {
    const m = new THREE.MeshToonMaterial({ color, ...opts })
    disposables.push(m)
    return m
  }
  const geo = (g) => { disposables.push(g); return g }
  const add = (mesh, x = 0, y = 0, z = 0) => {
    mesh.position.set(x, y, z)
    if (q.shadows) { mesh.castShadow = true; mesh.receiveShadow = true }
    scene.add(mesh)
    return mesh
  }

  // water disc
  const water = new THREE.Mesh(geo(new THREE.CylinderGeometry(19, 19, 0.6, 48)), mat('#17614f'))
  water.position.y = -1.1
  water.receiveShadow = q.shadows
  scene.add(water)
  const waterRing = new THREE.Mesh(geo(new THREE.TorusGeometry(19, 0.35, 8, 60)), mat('#2b8f78'))
  waterRing.rotation.x = Math.PI / 2
  waterRing.position.y = -0.75
  scene.add(waterRing)

  // island
  const island = add(new THREE.Mesh(geo(new THREE.CylinderGeometry(11.5, 10.4, 1.6, 40)), mat('#c9a06a')), 0, -0.5, 0)
  const grass = add(new THREE.Mesh(geo(new THREE.CylinderGeometry(11.4, 11.4, 0.35, 40)), mat('#4ca58f')), 0, 0.42, 0)

  // central mosque
  const mosqueBase = add(new THREE.Mesh(geo(new THREE.BoxGeometry(4.4, 2.6, 4.4)), mat('#f3ead7')), 0, 1.9, 0)
  const dome = add(new THREE.Mesh(geo(new THREE.SphereGeometry(2.05, 26, 18, 0, Math.PI * 2, 0, Math.PI / 2)), mat('#2f8f76')), 0, 3.2, 0)
  const domeTip = add(new THREE.Mesh(geo(new THREE.SphereGeometry(0.28, 12, 10)), mat('#e8c56b')), 0, 5.4, 0)
  const spike = add(new THREE.Mesh(geo(new THREE.ConeGeometry(0.1, 0.8, 8)), mat('#e8c56b')), 0, 5.9, 0)
  // door
  add(new THREE.Mesh(geo(new THREE.BoxGeometry(1.1, 1.7, 0.2)), mat('#8a5a33')), 0, 1.5, 2.3)
  // minarets
  const minaret = (x, z) => {
    add(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.34, 0.4, 5.4, 12)), mat('#f3ead7')), x, 3.2, z)
    add(new THREE.Mesh(geo(new THREE.ConeGeometry(0.5, 1.3, 12)), mat('#2f8f76')), x, 6.5, z)
    add(new THREE.Mesh(geo(new THREE.SphereGeometry(0.14, 8, 8)), mat('#e8c56b')), x, 7.2, z)
  }
  minaret(-3.1, -3.1); minaret(3.1, -3.1)

  // library building
  const lib = add(new THREE.Mesh(geo(new THREE.BoxGeometry(3.4, 2, 2.6)), mat('#efe3cc')), -5.6, 1.55, 2.4)
  const roof = add(new THREE.Mesh(geo(new THREE.ConeGeometry(2.6, 1.4, 4)), mat('#b07f3c')), -5.6, 3.2, 2.4)
  roof.rotation.y = Math.PI / 4
  add(new THREE.Mesh(geo(new THREE.BoxGeometry(0.8, 1.2, 0.15)), mat('#8a5a33')), -5.6, 1.2, 3.75)

  // arch gate
  add(new THREE.Mesh(geo(new THREE.BoxGeometry(0.5, 2.4, 0.5)), mat('#f3ead7')), 5.4, 1.7, 3.2)
  add(new THREE.Mesh(geo(new THREE.BoxGeometry(0.5, 2.4, 0.5)), mat('#f3ead7')), 7.2, 1.7, 3.2)
  add(new THREE.Mesh(geo(new THREE.BoxGeometry(2.6, 0.5, 0.5)), mat('#e8c56b')), 6.3, 3.1, 3.2)

  // palms & trees
  const palm = (x, z, s = 1) => {
    add(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 2.4 * s, 8)), mat('#8a6a3d')), x, 1.7 * s, z)
    for (let i = 0; i < 5; i++) {
      const leaf = add(new THREE.Mesh(geo(new THREE.SphereGeometry(0.75 * s, 10, 8)), mat(i % 2 ? '#3f9b6a' : '#57b87f')), x, 3 * s, z)
      leaf.scale.set(1, 0.28, 0.55)
      leaf.rotation.y = (i / 5) * Math.PI * 2
      leaf.position.x += Math.cos((i / 5) * Math.PI * 2) * 0.55 * s
      leaf.position.z += Math.sin((i / 5) * Math.PI * 2) * 0.55 * s
    }
  }
  const bush = (x, z, c = '#57b87f') => {
    const b = add(new THREE.Mesh(geo(new THREE.SphereGeometry(0.8, 12, 10)), mat(c)), x, 1.05, z)
    b.scale.y = 0.8
  }
  palm(-7.5, -2.5, 1.1); palm(7.6, -1.4, 0.95); palm(4.6, 6.2, 0.9); palm(-3.6, 6.6, 1)
  bush(2.8, -5.6); bush(-2.4, -5.9, '#3f9b6a'); bush(7.4, 4.6); bush(-8, 4.4, '#3f9b6a')
  bush(0.4, 6.9)

  // path stones
  for (let i = 0; i < 6; i++) {
    const s = add(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 10)), mat('#e6d7b8')), 0, 0.66, 3.4 + i * 1.15)
    s.receiveShadow = q.shadows
  }

  // clouds
  const cloudMat = mat('#f7fbff')
  const clouds = []
  for (let i = 0; i < q.clouds; i++) {
    const g = new THREE.Group()
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(geo(new THREE.SphereGeometry(0.9 + Math.random() * 0.7, 10, 8)), cloudMat)
      puff.position.set(j * 1.1 - 1.6, Math.random() * 0.4, Math.random() * 0.5)
      puff.scale.y = 0.7
      g.add(puff)
    }
    g.position.set((Math.random() - 0.5) * 34, 9 + Math.random() * 4, (Math.random() - 0.5) * 30)
    scene.add(g)
    clouds.push(g)
  }

  // gold particles
  const pGeo = new THREE.BufferGeometry()
  const pCount = q.particles
  const positions = new Float32Array(pCount * 3)
  for (let i = 0; i < pCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 40
    positions[i * 3 + 1] = Math.random() * 14
    positions[i * 3 + 2] = (Math.random() - 0.5) * 40
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const pMat = new THREE.PointsMaterial({ color: '#e8c56b', size: 0.14, transparent: true, opacity: 0.85 })
  disposables.push(pGeo, pMat)
  const points = new THREE.Points(pGeo, pMat)
  scene.add(points)

  // pointer drag to orbit
  let dragging = false, lastX = 0, userOffset = 0
  const onDown = (e) => { dragging = true; lastX = (e.touches ? e.touches[0].clientX : e.clientX) }
  const onMove = (e) => {
    if (!dragging) return
    const x = e.touches ? e.touches[0].clientX : e.clientX
    userOffset += (x - lastX) * 0.006
    lastX = x
  }
  const onUp = () => { dragging = false }
  const el = renderer.domElement
  el.addEventListener('mousedown', onDown); el.addEventListener('touchstart', onDown, { passive: true })
  window.addEventListener('mousemove', onMove); el.addEventListener('touchmove', onMove, { passive: true })
  window.addEventListener('mouseup', onUp); el.addEventListener('touchend', onUp)
  el.style.cursor = 'grab'
  el.style.touchAction = 'pan-y'

  // resize
  const ro = new ResizeObserver(() => {
    const w = container.clientWidth, h = container.clientHeight
    if (w && h) { camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false) }
  })
  ro.observe(container)

  // animation loop (pauses when hidden or motion disabled)
  let running = true
  const clock = new THREE.Clock()
  const tick = () => {
    if (!running) return
    const dt = Math.min(clock.getDelta(), 0.05)
    const t = clock.elapsedTime
    if (motion) {
      camAngle += dt * 0.055
      clouds.forEach((c, i) => {
        c.position.x += dt * (0.25 + i * 0.07)
        if (c.position.x > 22) c.position.x = -22
      })
      points.rotation.y += dt * 0.02
      domeTip.position.y = 5.4 + Math.sin(t * 1.6) * 0.06
    }
    const a = camAngle + userOffset
    camera.position.set(Math.sin(a) * camRadius, 9.5, Math.cos(a) * camRadius)
    camera.lookAt(camTarget)
    renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(tick)
  const onVis = () => {
    if (document.hidden) { running = false; renderer.setAnimationLoop(null) }
    else { running = true; clock.getDelta(); renderer.setAnimationLoop(tick) }
  }
  document.addEventListener('visibilitychange', onVis)

  return () => {
    running = false
    renderer.setAnimationLoop(null)
    document.removeEventListener('visibilitychange', onVis)
    ro.disconnect()
    el.removeEventListener('mousedown', onDown); el.removeEventListener('touchstart', onDown)
    window.removeEventListener('mousemove', onMove); el.removeEventListener('touchmove', onMove)
    window.removeEventListener('mouseup', onUp); el.removeEventListener('touchend', onUp)
    disposables.forEach((d) => d.dispose && d.dispose())
    renderer.dispose()
    if (el.parentNode) el.parentNode.removeChild(el)
  }
}
