import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as dat from 'lil-gui'

/**
 * Base
 */
// Debug
const gui = new dat.GUI()
const debugObject = {}

// Canvas
const canvas = document.querySelector('canvas.webgl')

// Scene
const scene = new THREE.Scene()

/**
 * Test sphere (removed - no longer needed)
 */
// const testSphere = new THREE.Mesh(
//     new THREE.SphereGeometry(1, 32, 32),
//     new THREE.MeshStandardMaterial()
// )
// scene.add(testSphere)

/**
 * Sizes
 */
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
}

window.addEventListener('resize', () =>
{
    // Update sizes
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight

    // Update camera
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()

    // Update renderer
    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

/**
 * Camera
 */
// Base camera
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100)
camera.position.set(4, 1, - 4)
scene.add(camera)

// Controls
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true
})
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.physicallyCorrectLights = true
renderer.outputEncoding = THREE.sRGBEncoding
renderer.toneMapping = THREE.ReinhardToneMapping
renderer.toneMappingExposure = 2.2 // Slightly reduced for warmer, more natural look
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap

/**
 * Loaders
 */
const gltfLoader = new GLTFLoader()
const cubeTextureLoader = new THREE.CubeTextureLoader()

/**
 * Environment map
 */
const environmentMap = cubeTextureLoader.load([
    '/textures/environmentMaps/0/px.jpg',
    '/textures/environmentMaps/0/nx.jpg',
    '/textures/environmentMaps/0/py.jpg',
    '/textures/environmentMaps/0/ny.jpg',
    '/textures/environmentMaps/0/pz.jpg',
    '/textures/environmentMaps/0/nz.jpg'
])
environmentMap.encoding = THREE.sRGBEncoding
scene.background = environmentMap
scene.environment = environmentMap

/**
 * Lights
 */
// Main directional light - warmer, more directional (simulating sunlight in alleyway)
const directionalLight = new THREE.DirectionalLight('#ffd89b', 2.5) // Warm golden light
directionalLight.position.set(2, 4, 3) // More directional angle
directionalLight.castShadow = true
directionalLight.shadow.camera.far = 20
directionalLight.shadow.mapSize.set(2048, 2048) // Higher resolution for better shadows
directionalLight.shadow.normalBias = 0.05
directionalLight.shadow.bias = -0.0001
// Adjust shadow camera to cover the scene better
directionalLight.shadow.camera.left = -3
directionalLight.shadow.camera.right = 3
directionalLight.shadow.camera.top = 3
directionalLight.shadow.camera.bottom = -3
scene.add(directionalLight)

// Rim light - subtle backlighting for depth
const rimLight = new THREE.DirectionalLight('#fff4e6', 0.8) // Soft warm rim light
rimLight.position.set(-2, 2, -3) // Opposite side from main light
rimLight.castShadow = false // Rim light doesn't cast shadows
scene.add(rimLight)

// Ambient light - subtle fill to reduce harsh shadows (warmer tone)
const ambientLight = new THREE.AmbientLight('#fff8e1', 0.4) // Warm ambient fill
scene.add(ambientLight)

// Optional: Add camera helper to visualize shadow camera (uncomment to use)
// const directionalLightCameraHelper = new THREE.CameraHelper(directionalLight.shadow.camera)
// scene.add(directionalLightCameraHelper)

// Light GUI
const lightsFolder = gui.addFolder('Lights')
lightsFolder.add(directionalLight, 'intensity').min(0).max(10).step(0.001).name('Main Light Intensity')
lightsFolder.add(directionalLight.position, 'x').min(-5).max(5).step(0.001).name('Main Light X')
lightsFolder.add(directionalLight.position, 'y').min(-5).max(5).step(0.001).name('Main Light Y')
lightsFolder.add(directionalLight.position, 'z').min(-5).max(5).step(0.001).name('Main Light Z')
lightsFolder.add(rimLight, 'intensity').min(0).max(5).step(0.001).name('Rim Light Intensity')
lightsFolder.add(rimLight.position, 'x').min(-5).max(5).step(0.001).name('Rim Light X')
lightsFolder.add(rimLight.position, 'y').min(-5).max(5).step(0.001).name('Rim Light Y')
lightsFolder.add(rimLight.position, 'z').min(-5).max(5).step(0.001).name('Rim Light Z')
lightsFolder.add(ambientLight, 'intensity').min(0).max(2).step(0.001).name('Ambient Intensity')

// Renderer GUI
gui.add(renderer, 'toneMapping', {
    No: THREE.NoToneMapping,
    Linear: THREE.LinearToneMapping,
    Reinhard: THREE.ReinhardToneMapping,
    Cineon: THREE.CineonToneMapping,
    ACESFilmic: THREE.ACESFilmicToneMapping
})
gui.add(renderer, 'toneMappingExposure').min(0).max(10).step(0.001)

/**
 * Update all materials
 */
const updateAllMaterials = () =>
{
    scene.traverse((child) =>
    {
        if(child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial)
        {
            child.material.envMap = environmentMap
            child.material.envMapIntensity = debugObject.envMapIntensity
            child.castShadow = true
            child.receiveShadow = true
        }
    })
}

debugObject.envMapIntensity = 2.5
gui.add(debugObject, 'envMapIntensity').min(0).max(10).step(0.001).onChange(() => {
    updateAllMaterials()
})

/**
 * Models
 */
// Hamburger
gltfLoader.load(
    '/models/hamburger.glb',
    (gltf) =>
    {
        // Remove circle/plate object at the bottom
        const meshes = []
        gltf.scene.traverse((child) =>
        {
            if(child instanceof THREE.Mesh)
            {
                meshes.push(child)
            }
        })
        
        // Find the mesh with the lowest Y position (the plate/circle at bottom)
        if(meshes.length > 0)
        {
            let lowestY = Infinity
            let lowestMesh = null
            
            meshes.forEach(mesh => {
                const worldPosition = new THREE.Vector3()
                mesh.getWorldPosition(worldPosition)
                if(worldPosition.y < lowestY)
                {
                    lowestY = worldPosition.y
                    lowestMesh = mesh
                }
            })
            
            // Remove the lowest mesh (the plate)
            if(lowestMesh && lowestMesh.parent)
            {
                lowestMesh.parent.remove(lowestMesh)
            }
        }
        
        gltf.scene.scale.set(0.3, 0.3, 0.3)
        gltf.scene.position.set(0, 1, 0)
        
        // Add sesame seeds to the top bun and make bun brown/toasted
        const addSesameSeeds = () => {
            // Find the top bun (highest mesh) using local coordinates
            let highestTop = -Infinity
            let topBunMesh = null
            
            gltf.scene.traverse((child) => {
                if(child instanceof THREE.Mesh)
                {
                    // Update matrix world to get accurate bounding box
                    child.updateMatrixWorld(true)
                    const box = new THREE.Box3().setFromObject(child)
                    const top = box.max.y
                    
                    if(top > highestTop)
                    {
                        highestTop = top
                        topBunMesh = child
                    }
                }
            })
            
            if(topBunMesh)
            {
                // Make all buns brown/toasted
                // Find all meshes and identify buns by position (top and bottom)
                const allMeshes = []
                let lowestBottom = Infinity
                let bottomBunMesh = null
                
                gltf.scene.traverse((child) => {
                    if(child instanceof THREE.Mesh)
                    {
                        allMeshes.push(child)
                        child.updateMatrixWorld(true)
                        const box = new THREE.Box3().setFromObject(child)
                        const bottom = box.min.y
                        if(bottom < lowestBottom)
                        {
                            lowestBottom = bottom
                            bottomBunMesh = child
                        }
                    }
                })
                
                // Update top and bottom bun materials
                const bunsToUpdate = [topBunMesh]
                if(bottomBunMesh && bottomBunMesh !== topBunMesh)
                {
                    bunsToUpdate.push(bottomBunMesh)
                }
                
                bunsToUpdate.forEach(bunMesh => {
                    if(bunMesh && bunMesh.material)
                    {
                        const materials = Array.isArray(bunMesh.material) ? bunMesh.material : [bunMesh.material]
                        materials.forEach(mat => {
                            if(mat instanceof THREE.MeshStandardMaterial)
                            {
                                // Golden-brown toasted bun color (brioche-like)
                                mat.color.set('#d4a574') // Golden brown - more visible
                                mat.roughness = 0.85
                                mat.metalness = 0.05
                                // Override any texture colors by setting map to null
                                if(mat.map)
                                {
                                    mat.map = null // Remove texture to show solid brown color
                                }
                                // Ensure the color is applied and persists
                                mat.needsUpdate = true
                            }
                        })
                    }
                })
                
                // Get the bounding box of the top bun to position seeds on it
                topBunMesh.updateMatrixWorld(true)
                const box = new THREE.Box3().setFromObject(topBunMesh)
                const center = box.getCenter(new THREE.Vector3())
                const size = box.getSize(new THREE.Vector3())
                
                // Create raycaster to find surface points
                const raycaster = new THREE.Raycaster()
                raycaster.firstHitOnly = true
                
                // Create sesame seed material - whiter for better contrast
                const sesameMaterial = new THREE.MeshStandardMaterial({
                    color: '#ffffff', // White/cream for better visibility
                    roughness: 0.6,
                    metalness: 0.05,
                    emissive: '#fff8e1', // Slight warm glow
                    emissiveIntensity: 0.1
                })
                sesameMaterial.envMap = environmentMap
                sesameMaterial.envMapIntensity = debugObject.envMapIntensity
                
                // Create a group for sesame seeds
                const sesameSeedsGroup = new THREE.Group()
                
                // Create 12-15 sesame seeds for better coverage
                const seedCount = 14
                for(let i = 0; i < seedCount; i++)
                {
                    // Random position on top of bun (within the bun's radius)
                    const angle = Math.random() * Math.PI * 2
                    const radius = (size.x * 0.4) * Math.random() // Slightly larger coverage area
                    const x = center.x + Math.cos(angle) * radius
                    const z = center.z + Math.sin(angle) * radius
                    
                    // Raycast from above to find the surface
                    const rayStart = new THREE.Vector3(x, box.max.y + 0.5, z)
                    const rayDirection = new THREE.Vector3(0, -1, 0)
                    raycaster.set(rayStart, rayDirection)
                    
                    const intersects = raycaster.intersectObject(topBunMesh, false)
                    
                    if(intersects.length > 0)
                    {
                        const hitPoint = intersects[0].point
                        const normal = intersects[0].face.normal.clone()
                        
                        // Transform normal to world space
                        normal.transformDirection(topBunMesh.matrixWorld)
                        normal.normalize()
                        
                        // Create a larger, more visible seed
                        const seedGeometry = new THREE.SphereGeometry(0.09, 10, 8) // Larger and more detailed
                        const seed = new THREE.Mesh(seedGeometry, sesameMaterial)
                        // Make it more seed-like (flattened ellipsoid)
                        seed.scale.set(1.2, 0.6, 1.5) // Slightly larger for better visibility
                        
                        // Position seed on surface with small offset to avoid z-fighting
                        seed.position.copy(hitPoint)
                        seed.position.add(normal.multiplyScalar(0.015)) // Slightly more offset for visibility
                        
                        // Align seed with surface normal
                        const up = new THREE.Vector3(0, 1, 0)
                        const quaternion = new THREE.Quaternion().setFromUnitVectors(up, normal)
                        seed.setRotationFromQuaternion(quaternion)
                        // Add random rotation around the normal
                        seed.rotateOnAxis(normal, Math.random() * Math.PI * 2)
                        
                        seed.castShadow = true
                        seed.receiveShadow = true
                        
                        sesameSeedsGroup.add(seed)
                    }
                }
                
                // Add seeds group to the hamburger scene
                gltf.scene.add(sesameSeedsGroup)
            }
        }
        
        // Add seeds after scaling and positioning
        addSesameSeeds()
        
        // Get hamburger dimensions for positioning ingredients
        const hamburgerBox = new THREE.Box3().setFromObject(gltf.scene)
        const hamburgerCenter = hamburgerBox.getCenter(new THREE.Vector3())
        const hamburgerSize = hamburgerBox.getSize(new THREE.Vector3())
        
        // Create wooden cutting board
        const cuttingBoardGroup = new THREE.Group()
        const boardGeometry = new THREE.BoxGeometry(3, 0.1, 2)
        const boardMaterial = new THREE.MeshStandardMaterial({
            color: '#5d4037', // Dark brown wood
            roughness: 0.8,
            metalness: 0.1
        })
        boardMaterial.envMap = environmentMap
        boardMaterial.envMapIntensity = debugObject.envMapIntensity
        
        const cuttingBoard = new THREE.Mesh(boardGeometry, boardMaterial)
        cuttingBoard.position.set(0, hamburgerBox.min.y - 0.05, 0)
        cuttingBoard.receiveShadow = true
        cuttingBoardGroup.add(cuttingBoard)
        
        // Add wood grain texture effect with additional planks
        for(let i = 0; i < 3; i++)
        {
            const plank = new THREE.Mesh(
                new THREE.BoxGeometry(3, 0.08, 0.6),
                boardMaterial
            )
            plank.position.set(0, hamburgerBox.min.y - 0.05 + 0.01, -0.7 + i * 0.7)
            plank.receiveShadow = true
            cuttingBoardGroup.add(plank)
        }
        
        scene.add(cuttingBoardGroup)
        
        // Find patty and cheese positions
        let pattyMesh = null
        let cheeseMesh = null
        let pattyY = hamburgerBox.min.y
        let cheeseY = hamburgerBox.min.y
        
        gltf.scene.traverse((child) => {
            if(child instanceof THREE.Mesh)
            {
                child.updateMatrixWorld(true)
                const box = new THREE.Box3().setFromObject(child)
                const centerY = box.getCenter(new THREE.Vector3()).y
                
                // Find patty (dark brown, middle section)
                if(child.material && !Array.isArray(child.material))
                {
                    const color = child.material.color
                    if(color && color.r < 0.5 && color.g < 0.4 && centerY > hamburgerBox.min.y + 0.2)
                    {
                        if(!pattyMesh || centerY > pattyY)
                        {
                            pattyMesh = child
                            pattyY = centerY
                        }
                    }
                }
                
                // Find cheese (yellow, above patty)
                if(child.material && !Array.isArray(child.material))
                {
                    const color = child.material.color
                    if(color && color.r > 0.8 && color.g > 0.8 && color.b < 0.3)
                    {
                        if(!cheeseMesh || centerY > cheeseY)
                        {
                            cheeseMesh = child
                            cheeseY = centerY
                        }
                    }
                }
            }
        })
        
        // Create ingredients group
        const ingredientsGroup = new THREE.Group()
        
        // Create lettuce (green, ruffled leaves)
        const lettuceMaterial = new THREE.MeshStandardMaterial({
            color: '#7cb342', // Fresh green
            roughness: 0.7,
            metalness: 0.1
        })
        lettuceMaterial.envMap = environmentMap
        lettuceMaterial.envMapIntensity = debugObject.envMapIntensity
        
        // Top lettuce (above patty/cheese)
        for(let i = 0; i < 4; i++)
        {
            const lettuceGeometry = new THREE.ConeGeometry(0.15, 0.03, 8)
            const lettuce = new THREE.Mesh(lettuceGeometry, lettuceMaterial)
            const angle = (i / 4) * Math.PI * 2
            const radius = 0.12
            lettuce.position.set(
                hamburgerCenter.x + Math.cos(angle) * radius,
                (pattyY || hamburgerCenter.y) + 0.15,
                hamburgerCenter.z + Math.sin(angle) * radius
            )
            lettuce.rotation.x = Math.random() * 0.3
            lettuce.rotation.z = Math.random() * 0.3
            lettuce.scale.set(1 + Math.random() * 0.3, 1, 1 + Math.random() * 0.3)
            lettuce.castShadow = true
            lettuce.receiveShadow = true
            ingredientsGroup.add(lettuce)
        }
        
        // Bottom lettuce (below patty)
        for(let i = 0; i < 3; i++)
        {
            const lettuceGeometry = new THREE.ConeGeometry(0.12, 0.025, 8)
            const lettuce = new THREE.Mesh(lettuceGeometry, lettuceMaterial)
            const angle = (i / 3) * Math.PI * 2
            const radius = 0.1
            lettuce.position.set(
                hamburgerCenter.x + Math.cos(angle) * radius,
                (pattyY || hamburgerCenter.y) - 0.1,
                hamburgerCenter.z + Math.sin(angle) * radius
            )
            lettuce.rotation.x = Math.random() * 0.2
            lettuce.rotation.z = Math.random() * 0.2
            lettuce.scale.set(1 + Math.random() * 0.2, 1, 1 + Math.random() * 0.2)
            lettuce.castShadow = true
            lettuce.receiveShadow = true
            ingredientsGroup.add(lettuce)
        }
        
        // Create tomatoes (red slices)
        const tomatoMaterial = new THREE.MeshStandardMaterial({
            color: '#e53935', // Bright red
            roughness: 0.6,
            metalness: 0.05
        })
        tomatoMaterial.envMap = environmentMap
        tomatoMaterial.envMapIntensity = debugObject.envMapIntensity
        
        for(let i = 0; i < 2; i++)
        {
            const tomatoGeometry = new THREE.CylinderGeometry(0.13, 0.13, 0.02, 16)
            const tomato = new THREE.Mesh(tomatoGeometry, tomatoMaterial)
            tomato.position.set(
                hamburgerCenter.x + (i - 0.5) * 0.08,
                (pattyY || hamburgerCenter.y) + 0.18,
                hamburgerCenter.z
            )
            tomato.rotation.x = Math.random() * 0.1
            tomato.rotation.z = Math.random() * 0.1
            tomato.castShadow = true
            tomato.receiveShadow = true
            ingredientsGroup.add(tomato)
        }
        
        // Create onions (purple-red slices)
        const onionMaterial = new THREE.MeshStandardMaterial({
            color: '#ab47bc', // Purple-red
            roughness: 0.5,
            metalness: 0.1,
            transparent: true,
            opacity: 0.7
        })
        onionMaterial.envMap = environmentMap
        onionMaterial.envMapIntensity = debugObject.envMapIntensity
        
        for(let i = 0; i < 3; i++)
        {
            const onionGeometry = new THREE.RingGeometry(0.05, 0.12, 16)
            const onion = new THREE.Mesh(onionGeometry, onionMaterial)
            onion.position.set(
                hamburgerCenter.x + (i - 1) * 0.06,
                (pattyY || hamburgerCenter.y) + 0.19,
                hamburgerCenter.z + (i % 2 === 0 ? 0.03 : -0.03)
            )
            onion.rotation.x = Math.PI / 2
            onion.rotation.z = Math.random() * 0.2
            onion.castShadow = true
            onion.receiveShadow = true
            ingredientsGroup.add(onion)
        }
        
        // Create sauce (white, drizzled)
        const sauceMaterial = new THREE.MeshStandardMaterial({
            color: '#fff9e6', // Creamy white
            roughness: 0.3,
            metalness: 0.2
        })
        sauceMaterial.envMap = environmentMap
        sauceMaterial.envMapIntensity = debugObject.envMapIntensity
        
        // Sauce on top bun
        for(let i = 0; i < 5; i++)
        {
            const sauceGeometry = new THREE.SphereGeometry(0.02, 8, 8)
            const sauce = new THREE.Mesh(sauceGeometry, sauceMaterial)
            const angle = (i / 5) * Math.PI * 2
            const radius = 0.08 + Math.random() * 0.04
            sauce.position.set(
                hamburgerCenter.x + Math.cos(angle) * radius,
                hamburgerBox.max.y - 0.02,
                hamburgerCenter.z + Math.sin(angle) * radius
            )
            sauce.scale.set(1, 0.3, 1)
            sauce.castShadow = true
            sauce.receiveShadow = true
            ingredientsGroup.add(sauce)
        }
        
        // Sauce on lettuce
        for(let i = 0; i < 3; i++)
        {
            const sauceGeometry = new THREE.SphereGeometry(0.015, 8, 8)
            const sauce = new THREE.Mesh(sauceGeometry, sauceMaterial)
            sauce.position.set(
                hamburgerCenter.x + (Math.random() - 0.5) * 0.15,
                (pattyY || hamburgerCenter.y) + 0.16,
                hamburgerCenter.z + (Math.random() - 0.5) * 0.15
            )
            sauce.scale.set(1, 0.4, 1)
            sauce.castShadow = true
            sauce.receiveShadow = true
            ingredientsGroup.add(sauce)
        }
        
        scene.add(ingredientsGroup)
        
        // Create wooden crate prop
        const crateGroup = new THREE.Group()
        const crateMaterial = new THREE.MeshStandardMaterial({
            color: '#6d4c41', // Brown wood color
            roughness: 0.9,
            metalness: 0.05
        })
        crateMaterial.envMap = environmentMap
        crateMaterial.envMapIntensity = debugObject.envMapIntensity
        
        // Calculate crate position - place it so hamburger sits on top
        const crateHeight = 0.6
        const crateTopThickness = 0.05
        const crateY = hamburgerBox.min.y - crateHeight / 2
        const crateTopY = crateY + crateHeight / 2 + crateTopThickness / 2
        
        // Crate base
        const crateBase = new THREE.Mesh(
            new THREE.BoxGeometry(0.8, crateHeight, 0.8),
            crateMaterial
        )
        crateBase.position.set(0, crateY, 0)
        crateBase.castShadow = true
        crateBase.receiveShadow = true
        crateGroup.add(crateBase)
        
        // Crate slats (wooden planks) for detail
        const slatWidth = 0.05
        const slatHeight = crateHeight
        
        // Front slats
        for(let i = 0; i < 3; i++)
        {
            const slat = new THREE.Mesh(
                new THREE.BoxGeometry(slatWidth, slatHeight, 0.8),
                crateMaterial
            )
            slat.position.set(
                -0.35 + i * 0.35,
                crateY,
                0.4
            )
            slat.castShadow = true
            slat.receiveShadow = true
            crateGroup.add(slat)
        }
        
        // Back slats
        for(let i = 0; i < 3; i++)
        {
            const slat = new THREE.Mesh(
                new THREE.BoxGeometry(slatWidth, slatHeight, 0.8),
                crateMaterial
            )
            slat.position.set(
                -0.35 + i * 0.35,
                crateY,
                -0.4
            )
            slat.castShadow = true
            slat.receiveShadow = true
            crateGroup.add(slat)
        }
        
        // Side slats
        for(let i = 0; i < 2; i++)
        {
            const slat = new THREE.Mesh(
                new THREE.BoxGeometry(0.8, slatHeight, slatWidth),
                crateMaterial
            )
            slat.position.set(
                0,
                crateY,
                -0.35 + i * 0.7
            )
            slat.castShadow = true
            slat.receiveShadow = true
            crateGroup.add(slat)
        }
        
        // Top surface (where hamburger sits)
        const crateTop = new THREE.Mesh(
            new THREE.BoxGeometry(0.85, crateTopThickness, 0.85),
            crateMaterial
        )
        crateTop.position.set(0, crateTopY, 0)
        crateTop.castShadow = true
        crateTop.receiveShadow = true
        crateGroup.add(crateTop)
        
        scene.add(crateGroup)
        
        // Position hamburger on top of crate
        const heightAdjustment = crateTopY - hamburgerBox.min.y + crateTopThickness / 2
        gltf.scene.position.y += heightAdjustment
        
        // Also adjust cutting board and ingredients to match
        cuttingBoardGroup.position.y += heightAdjustment
        ingredientsGroup.position.y += heightAdjustment
        
        scene.add(gltf.scene)
        updateAllMaterials()
        
        // Update bun colors to golden-brown (like brioche) - ensure it persists
        gltf.scene.traverse((child) => {
            if(child instanceof THREE.Mesh && child.material)
            {
                const box = new THREE.Box3().setFromObject(child)
                const childTop = box.max.y
                const childBottom = box.min.y
                // Check if this is likely a bun (top or bottom mesh, not cheese/patty)
                const isLikelyBun = (childTop > box.center.y + box.getSize(new THREE.Vector3()).y * 0.2) || 
                                   (childBottom < box.center.y - box.getSize(new THREE.Vector3()).y * 0.2)
                
                if(isLikelyBun)
                {
                    const materials = Array.isArray(child.material) ? child.material : [child.material]
                    materials.forEach(mat => {
                        if(mat instanceof THREE.MeshStandardMaterial)
                        {
                            // Golden-brown brioche color - ensure visibility
                            mat.color.set('#d4a574') // Golden brown - consistent color
                            mat.roughness = 0.85
                            mat.metalness = 0.05
                            if(mat.map)
                            {
                                mat.map = null // Remove texture to show solid brown color
                            }
                            // Force material update
                            mat.needsUpdate = true
                        }
                    })
                }
            }
        })
        
        gui.add(gltf.scene.rotation, 'y').min(-Math.PI).max(Math.PI).step(0.001).name('rotation')
    }
)

// Flight Helmet (uncomment to use instead of Hamburger)
// gltfLoader.load(
//     '/models/FlightHelmet/glTF/FlightHelmet.gltf',
//     (gltf) =>
//     {
//         gltf.scene.scale.set(10, 10, 10)
//         gltf.scene.position.set(0, -4, 0)
//         gltf.scene.rotation.y = Math.PI * 0.5
//         scene.add(gltf.scene)
//         updateAllMaterials()
//         
//         gui.add(gltf.scene.rotation, 'y').min(-Math.PI).max(Math.PI).step(0.001).name('rotation')
//     }
// )

/**
 * Animate
 */
const tick = () =>
{
    // Update controls
    controls.update()

    // Render
    renderer.render(scene, camera)

    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

tick()