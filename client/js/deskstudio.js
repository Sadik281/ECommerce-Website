import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { api, formatBDT } from './api.js';
import { isLoggedIn } from './auth.js';

const CATEGORIES = ['All','Monitors','Keyboards','Mice','Desk Mats','Desk Lamps','Headphones','Speakers','Organizers','Decorations'];
const PRESETS = {
  'Minimalist Workspace': ['Monitors','Keyboards','Mice','Desk Mats'],
  'RGB Gaming Setup': ['Monitors','Keyboards','Mice','Speakers','Desk Lamps'],
  'Dark Productivity Setup': ['Monitors','Keyboards','Mice','Headphones','Organizers'],
  'Warm Wooden Setup': ['Monitors','Keyboards','Desk Mats','Desk Lamps','Decorations'],
  'Student Study Desk': ['Monitors','Keyboards','Mice','Desk Lamps','Organizers'],
  'Creator Studio': ['Monitors','Keyboards','Mice','Speakers','Headphones','Decorations']
};
const FALLBACK_PRODUCTS = [
  {id:101,name:'Ultrawide Studio Monitor',price:89000,category:'Monitors',stock:8,image_url:'',model_url:'assets/models/monitors.glb',spec:'34-inch curved'},
  {id:102,name:'Graphite Mechanical Keyboard',price:26500,category:'Keyboards',stock:14,image_url:'',model_url:'assets/models/keyboards.glb',spec:'65% hot-swap'},
  {id:103,name:'Wireless Precision Mouse',price:8500,category:'Mice',stock:20,image_url:'',model_url:'assets/models/mice.glb',spec:'Wireless'},
  {id:104,name:'Wool Desk Mat',price:6900,category:'Desk Mats',stock:22,image_url:'',model_url:'assets/models/desk-mat.glb',spec:'90x40 cm'},
  {id:105,name:'Architect Desk Lamp',price:12500,category:'Desk Lamps',stock:10,image_url:'',model_url:'assets/models/desk-lamp.glb',spec:'Warm/cool'},
  {id:106,name:'Studio Headphones',price:18900,category:'Headphones',stock:7,image_url:'',model_url:'assets/models/headphones.glb',spec:'Reference'},
  {id:107,name:'Compact Studio Speakers',price:22000,category:'Speakers',stock:8,image_url:'',model_url:'assets/models/speakers.glb',spec:'Pair'},
  {id:108,name:'Cable Organizer',price:3200,category:'Organizers',stock:25,image_url:'',model_url:'assets/models/organizers.glb',spec:'Aluminum'},
  {id:109,name:'Mini Plant',price:4500,category:'Decorations',stock:15,image_url:'',model_url:'assets/models/decorations.glb',spec:'Ceramic'}
];

const canvasHost = document.getElementById('ds-canvas');
const fallback = document.getElementById('ds-webgl-fallback');
const selectedList = document.getElementById('ds-selected-list');
const totalEl = document.getElementById('ds-total');
const budgetInput = document.getElementById('ds-budget');
const budgetLabel = document.getElementById('ds-budget-label');
const budgetBar = document.getElementById('ds-budget-bar');
const selectedName = document.getElementById('ds-selected-name');
const colorInput = document.getElementById('ds-color');
const materialInput = document.getElementById('ds-material');
const toast = document.getElementById('ds-toast');
const presetPanel = document.getElementById('ds-preset-panel');
const library = document.getElementById('ds-library');
const summary = document.getElementById('ds-summary');
const productsEl = document.getElementById('ds-products');
const categoriesEl = document.getElementById('ds-categories');

let scene, camera, renderer, composer, gradingPass, controls, raycaster, pointer, dragPlane, dragOffset;
let selectedObject = null;
let dragging = false;
let catalog = [];
let activeCategory = 'All';
let selectedProducts = [];
let placedObjects = [];
let rgbLight, warmLight, coolLight;
let mode = 'night';
let floorReflector, floorShadow;
let roomEnvironmentTexture, hdriTexture;
let hdriEnabled = true;
let pbrEnabled = true;
let gradingEnabled = true;
const loader = new GLTFLoader();
const hdriLoader = new RGBELoader();

function toastMessage(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.setTimeout(() => toast.classList.remove('show'), 1800);
}

function formatCategory(category) {
  const map = {'Studio audio':'Headphones','Task lighting':'Desk Lamps','Desk mats':'Desk Mats','USB-C docks':'Organizers','Keyboards':'Keyboards','Electronics':'Monitors','Test':'Decorations'};
  return map[category] || category;
}

async function loadCatalog() {
  try {
    const rows = await api('/products');
    catalog = Array.isArray(rows) && rows.length ? rows.map((p) => ({...p,category:formatCategory(p.category)})) : FALLBACK_PRODUCTS;
  } catch {
    catalog = FALLBACK_PRODUCTS;
  }
  if (!catalog.some((p) => CATEGORIES.includes(p.category))) catalog = [...catalog,...FALLBACK_PRODUCTS];
  renderCategories();
  renderProducts();
}

function renderCategories() {
  categoriesEl.innerHTML = CATEGORIES.map((c) => `<button type="button" data-cat="${c}" class="${c===activeCategory?'active':''}">${c}</button>`).join('');
  categoriesEl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    activeCategory = b.dataset.cat;
    renderCategories();
    renderProducts();
  }));
}

function renderProducts() {
  const rows = activeCategory === 'All' ? catalog : catalog.filter((p) => p.category === activeCategory);
  productsEl.innerHTML = rows.map((p) => `
    <article class="ds-product">
      <div class="ds-product-image">${p.image_url ? `<img src="${p.image_url}" alt="">` : `<span class="ds-fake-model">${p.category.slice(0,2)}</span>`}</div>
      <h3>${p.name}</h3><p>${p.spec || p.category}</p>
      <div class="ds-product-foot"><strong>${formatBDT(p.price)}</strong><button type="button" data-add="${p.id}">Add to Desk</button></div>
    </article>`).join('');
  productsEl.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => addProduct(Number(b.dataset.add))));
}

function addProduct(id) {
  const product = catalog.find((p) => Number(p.id) === id);
  if (!product) return;
  const object = createProductObject(product);
  loadGLB(product, object);
  const index = placedObjects.length;
  object.position.set(((index % 4)-1.5)*.55, .12, Math.floor(index/4)*-.55);
  object.userData.product = product;
  object.userData.baseColor = '#2a3139';
  scene.add(object);
  placedObjects.push(object);
  selectedProducts.push(product);
  selectObject(object);
  updateSummary();
  toastMessage(`${product.name} added`);
}

function upgradePbrMaterials(root) {
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const materials = Array.isArray(o.material) ? o.material : [o.material];
    const upgraded = materials.map((material) => {
      if (material.isMeshPhysicalMaterial) return material;
      if (!material.isMeshStandardMaterial) return material;
      const physical = new THREE.MeshPhysicalMaterial({
        color: material.color?.clone(),
        map: material.map,
        normalMap: material.normalMap,
        roughnessMap: material.roughnessMap,
        metalnessMap: material.metalnessMap,
        alphaMap: material.alphaMap,
        transparent: material.transparent,
        opacity: material.opacity,
        side: material.side,
        roughness: material.roughness,
        metalness: material.metalness,
        envMapIntensity: 1.15,
        clearcoat: .22,
        clearcoatRoughness: .28,
      });
      physical.name = material.name;
      return physical;
    });
    o.material = Array.isArray(o.material) ? upgraded : upgraded[0];
  });
}

async function loadGLB(product, group) {
  if (!product.model_url) return;
  try {
    const gltf = await loader.loadAsync(product.model_url);
    gltf.scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.userData.root = group;
      }
    });
    upgradePbrMaterials(gltf.scene);
    group.clear();
    group.add(gltf.scene);
  } catch {
    toastMessage('GLB unavailable — procedural model shown');
  }
}

function createProductObject(product) {
  const category = product.category;
  const group = new THREE.Group();
  const dark = new THREE.MeshPhysicalMaterial({color:'#20252c',roughness:.25,metalness:.7,clearcoat:.5});
  const wood = new THREE.MeshPhysicalMaterial({color:'#70472d',roughness:.48,metalness:.05,clearcoat:.18});
  const white = new THREE.MeshPhysicalMaterial({color:'#d9dde3',roughness:.35,metalness:.15});
  const rgb = new THREE.MeshStandardMaterial({color:'#7a68ff',emissive:'#4f35ff',emissiveIntensity:1.4});
  const addBox = (name,size,pos,mat) => {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),mat);
    mesh.name=name;mesh.position.set(...pos);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
  };
  const addCylinder=(name,r,h,pos,mat)=>{const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),mat);mesh.name=name;mesh.position.set(...pos);mesh.castShadow=true;group.add(mesh);return mesh};
  if(category==='Monitors'){
    addBox('screen',[1.9,.95,.08],[0,.75,0],dark);
    addBox('bezel',[2,.98,.045],[0,.75,.045],new THREE.MeshPhysicalMaterial({color:'#090b10',roughness:.2,metalness:.65}));
    addBox('stand',[.14,.55,.12],[0,.14,.02],dark);
    addBox('base',[.75,.06,.42],[0,-.12,.05],dark);
  }else if(category==='Keyboards'){
    addBox('keyboard',[1.05,.12,.42],[0,.08,0],dark);
    for(let x=-.45;x<.46;x+=.12) for(let z=-.15;z<.16;z+=.12) addBox('key',[.09,.035,.09],[x,.16,z],white);
    addBox('rgb',[1.08,.025,.03],[0,.17,-.22],rgb);
  }else if(category==='Mice'){
    const mouse=new THREE.Mesh(new THREE.CapsuleGeometry(.18,.28,8,24),dark);mouse.scale.set(1,.55,.65);mouse.position.y=.12;mouse.castShadow=true;group.add(mouse);
  }else if(category==='Desk Mats'){
    addBox('mat',[1.8,.035,.85],[0,.03,0],new THREE.MeshPhysicalMaterial({color:'#3a414b',roughness:.86,metalness:.05}));
  }else if(category==='Desk Lamps'){
    addCylinder('lamp base',.22,.08,[0,.05,0],dark);addCylinder('lamp stem',.035,.65,[0,.38,0],dark);addBox('lamp shade',[.42,.18,.24],[0,.72,.08],dark);
  }else if(category==='Headphones'){
    const band=new THREE.Mesh(new THREE.TorusGeometry(.32,.045,12,32,Math.PI),dark);band.rotation.z=Math.PI;band.position.y=.38;group.add(band);
    addCylinder('cup',.14,.08,[-.32,.22,0],dark);addCylinder('cup',.14,.08,[.32,.22,0],dark);
  }else if(category==='Speakers'){
    addBox('speaker',[.42,.62,.36],[-.28,.33,0],dark);addBox('speaker',[.42,.62,.36],[.28,.33,0],dark);
  }else if(category==='Organizers'){
    addBox('organizer',[.7,.22,.38],[0,.12,0],dark);addBox('divider',[.04,.32,.38],[-.18,.22,0],white);addBox('divider',[.04,.32,.38],[.18,.22,0],white);
  }else{
    addCylinder('pot',.18,.28,[0,.15,0],wood);
    for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.12,12,8),new THREE.MeshStandardMaterial({color:'#2d6b45',roughness:.7}));leaf.position.set(Math.sin(i)*.18,.38+Math.cos(i)*.12,Math.cos(i)*.18);leaf.scale.y=1.7;group.add(leaf);}
  }
  group.traverse((o)=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.root=group}});
  upgradePbrMaterials(group);
  return group;
}

function initThree() {
  try {
    scene=new THREE.Scene();scene.background=new THREE.Color('#090b10');scene.fog=new THREE.Fog('#090b10',7,16);
    camera=new THREE.PerspectiveCamera(38,canvasHost.clientWidth/canvasHost.clientHeight,.1,100);camera.position.set(4.7,3.2,5.2);
    renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setSize(canvasHost.clientWidth,canvasHost.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.VSMShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.85;
    canvasHost.appendChild(renderer.domElement);
    const pmrem=new THREE.PMREMGenerator(renderer);roomEnvironmentTexture=pmrem.fromScene(new RoomEnvironment(),.04).texture;scene.environment=roomEnvironmentTexture;
    loadHdri();
    composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
    gradingPass=new ShaderPass({
      uniforms:{tDiffuse:{value:null},saturation:{value:1.08},contrast:{value:1.08},exposure:{value:1}},
      vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'uniform sampler2D tDiffuse; uniform float saturation; uniform float contrast; uniform float exposure; varying vec2 vUv; void main(){vec4 c=texture2D(tDiffuse,vUv);c.rgb*=exposure;float l=dot(c.rgb,vec3(.2126,.7152,.0722));c.rgb=mix(vec3(l),c.rgb,saturation);c.rgb=(c.rgb-.5)*contrast+.5;gl_FragColor=c;}'
    });
    composer.addPass(gradingPass);
    composer.setPixelRatio(Math.min(window.devicePixelRatio,2));composer.setSize(canvasHost.clientWidth,canvasHost.clientHeight);
    controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.06;controls.target.set(0,.65,0);controls.minDistance=3;controls.maxDistance=9;controls.maxPolarAngle=Math.PI*.49;
    raycaster=new THREE.Raycaster();pointer=new THREE.Vector2();dragPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);dragOffset=new THREE.Vector3();
    scene.add(new THREE.HemisphereLight('#a9b9ff','#4a301e',1.2));
    warmLight=new THREE.DirectionalLight('#ffd4a3',1.6);warmLight.position.set(-4,5,3);warmLight.castShadow=true;warmLight.shadow.mapSize.set(1024,1024);warmLight.shadow.radius=5;warmLight.shadow.blurSamples=8;scene.add(warmLight);
    coolLight=new THREE.DirectionalLight('#87bfff',1.2);coolLight.position.set(4,4,-2);scene.add(coolLight);
    rgbLight=new THREE.PointLight('#6b5cff',1.2,6);rgbLight.position.set(-1.7,.8,-1.2);scene.add(rgbLight);
    createRoom();
    createDesk();
    createDefaultSetup();
    renderer.domElement.addEventListener('pointerdown',onPointerDown);
    renderer.domElement.addEventListener('pointermove',onPointerMove);
    renderer.domElement.addEventListener('pointerup',onPointerUp);
    window.addEventListener('resize',onResize);
    animate();
  }catch(err){
    fallback.hidden=false;
  }

  async function loadHdri() {
    const status=document.getElementById('ds-render-status');
    try {
      hdriTexture=await hdriLoader.loadAsync('assets/hdri/studio_small_03_1k.hdr');
      hdriTexture.mapping=THREE.EquirectangularReflectionMapping;
      if(hdriEnabled)scene.environment=hdriTexture;
      if(status)status.textContent=hdriEnabled?'HDRI active · studio_small_03':'RoomEnvironment active';
    } catch {
      scene.environment=roomEnvironmentTexture;
      if(status)status.textContent='HDRI unavailable · RoomEnvironment fallback active';
    }
  }
}

function createRoom(){
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.MeshPhysicalMaterial({color:'#11151c',roughness:.62,metalness:.08}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  floorReflector=new Reflector(new THREE.PlaneGeometry(12,12),{clipBias:.003,color:0x11151c,textureWidth:1024,textureHeight:1024,multisample:4});
  floorReflector.rotation.x=-Math.PI/2;floorReflector.position.y=.004;floorReflector.visible=true;scene.add(floorReflector);
  floorShadow=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.ShadowMaterial({color:0x000000,opacity:.26}));
  floorShadow.rotation.x=-Math.PI/2;floorShadow.position.y=.006;floorShadow.receiveShadow=true;scene.add(floorShadow);
  const wall=new THREE.Mesh(new THREE.PlaneGeometry(12,6),new THREE.MeshPhysicalMaterial({color:'#151922',roughness:.8}));
  wall.position.set(0,3,-3.2);wall.receiveShadow=true;scene.add(wall);
}

function createDesk(){
  const wood=new THREE.MeshPhysicalMaterial({color:'#70472d',roughness:.42,metalness:.06,clearcoat:.25});
  const metal=new THREE.MeshPhysicalMaterial({color:'#252a31',roughness:.28,metalness:.82});
  const top=new THREE.Mesh(new THREE.BoxGeometry(4.2,.12,1.7),wood);top.position.set(0,.92,0);top.castShadow=true;top.receiveShadow=true;scene.add(top);
  [-1.75,1.75].forEach(x=>[-.65,.65].forEach(z=>{const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,.9,.12),metal);leg.position.set(x,.45,z);leg.castShadow=true;scene.add(leg)}));
  const mat=new THREE.Mesh(new THREE.BoxGeometry(3.2,.025,.95),new THREE.MeshPhysicalMaterial({color:'#30363f',roughness:.85}));mat.position.set(0,.995,.08);mat.receiveShadow=true;scene.add(mat);
}

function createDefaultSetup(){
  const defaults=[
    {id:101,name:'Ultrawide Studio Monitor',category:'Monitors',price:89000},
    {id:102,name:'Graphite Mechanical Keyboard',category:'Keyboards',price:26500},
    {id:103,name:'Wireless Precision Mouse',category:'Mice',price:8500},
    {id:104,name:'Wool Desk Mat',category:'Desk Mats',price:6900},
    {id:105,name:'Architect Desk Lamp',category:'Desk Lamps',price:12500},
    {id:106,name:'Studio Headphones',category:'Headphones',price:18900},
    {id:107,name:'Compact Studio Speakers',category:'Speakers',price:22000},
    {id:108,name:'Cable Organizer',category:'Organizers',price:3200},
    {id:109,name:'Mini Plant',category:'Decorations',price:4500}
  ];
  defaults.forEach((p,i)=>{
    const o=createProductObject(p);o.userData.product=p;o.position.set(i===0?0:((i%3)-1)*.75,.98,i===0?-.15:.45+Math.floor(i/3)*-.35);scene.add(o);placedObjects.push(o);selectedProducts.push(p);
  });
  updateSummary();
}

function onPointerDown(e){
  if(e.button!==0)return;
  pointer.set((e.clientX/canvasHost.clientWidth)*2-1,-(e.clientY/canvasHost.clientHeight)*2+1);
  raycaster.setFromCamera(pointer,camera);
  const hits=raycaster.intersectObjects(placedObjects,true);
  if(hits.length){const root=hits[0].object.userData.root||hits[0].object;selectObject(root);dragging=true;controls.enabled=false;dragPlane.set(new THREE.Vector3(0,1,0),-root.position.y);const hit=new THREE.Vector3();raycaster.ray.intersectPlane(dragPlane,hit);dragOffset.copy(root.position).sub(hit);}
}
function onPointerMove(e){
  if(!dragging||!selectedObject)return;
  pointer.set((e.clientX/canvasHost.clientWidth)*2-1,-(e.clientY/canvasHost.clientHeight)*2+1);
  raycaster.setFromCamera(pointer,camera);const hit=new THREE.Vector3();
  if(raycaster.ray.intersectPlane(dragPlane,hit)){selectedObject.position.x=hit.x+dragOffset.x;selectedObject.position.z=hit.z+dragOffset.z;}
}
function onPointerUp(){dragging=false;controls.enabled=true;}

function selectObject(object){
  selectedObject=object;
  selectedName.textContent=object.userData.product?.name||'Selected object';
}
function rotateSelected(delta){if(selectedObject)selectedObject.rotation.y+=delta;}
function setSelectedColor(hex){if(!selectedObject)return;selectedObject.traverse(o=>{if(o.isMesh&&o.material?.color&&o.name!=='screen')o.material.color.set(hex)});}
function setSelectedMaterial(value){
  if(!selectedObject)return;
  selectedObject.traverse((o)=>{
    if(!o.isMesh||!o.material)return;
    o.material.roughness=value==='gloss'? .12 : value==='metal'? .28 : .72;
    o.material.metalness=value==='metal'? .82 : value==='gloss'? .25 : .08;
    if(o.material.clearcoat!==undefined)o.material.clearcoat=value==='gloss'? .85 : .15;
  });
}

function setPbrEnabled(enabled){
  pbrEnabled=enabled;
  scene.traverse((o)=>{
    if(!o.isMesh||!o.material)return;
    const materials=Array.isArray(o.material)?o.material:[o.material];
    const converted=materials.map((material)=>{
      if(enabled&&material.isMeshStandardMaterial&&!material.isMeshPhysicalMaterial){
        return new THREE.MeshPhysicalMaterial({
          color:material.color?.clone(),
          map:material.map,
          normalMap:material.normalMap,
          roughnessMap:material.roughnessMap,
          metalnessMap:material.metalnessMap,
          alphaMap:material.alphaMap,
          transparent:material.transparent,
          opacity:material.opacity,
          side:material.side,
          roughness:material.roughness,
          metalness:material.metalness,
          envMapIntensity:1.15,
          clearcoat:.22,
          clearcoatRoughness:.28,
        });
      }
      if(!enabled&&material.isMeshPhysicalMaterial){
        return new THREE.MeshStandardMaterial({
          color:material.color?.clone(),
          map:material.map,
          normalMap:material.normalMap,
          roughnessMap:material.roughnessMap,
          metalnessMap:material.metalnessMap,
          alphaMap:material.alphaMap,
          transparent:material.transparent,
          opacity:material.opacity,
          side:material.side,
          roughness:material.roughness,
          metalness:material.metalness,
          envMapIntensity:.25,
        });
      }
      return material;
    });
    o.material=Array.isArray(o.material)?converted:converted[0];
  });
}

function setHdriEnabled(enabled){
  hdriEnabled=enabled;
  if(!scene)return;
  scene.environment=enabled&&hdriTexture?hdriTexture:roomEnvironmentTexture;
  const status=document.getElementById('ds-render-status');
  if(status)status.textContent=enabled&&hdriTexture?'HDRI active · studio_small_03':enabled?'HDRI loading…':'RoomEnvironment active';
}

function setSoftShadows(enabled){
  if(!renderer)return;
  renderer.shadowMap.type=enabled?THREE.VSMShadowMap:THREE.BasicShadowMap;
  if(warmLight){warmLight.shadow.radius=enabled?5:0;warmLight.shadow.blurSamples=enabled?8:0}
  renderer.shadowMap.needsUpdate=true;
}

function setReflectionEnabled(enabled){if(floorReflector)floorReflector.visible=enabled}

function setGradingEnabled(enabled){
  gradingEnabled=enabled;
  if(gradingPass)gradingPass.enabled=enabled;
}

function updateSummary(){
  const total=selectedProducts.reduce((sum,p)=>sum+Number(p.price||0),0);
  totalEl.textContent=formatBDT(total);
  const budget=Number(budgetInput.value);budgetLabel.textContent=formatBDT(budget);budgetBar.style.width=Math.min(100,total/budget*100)+'%';
  selectedList.innerHTML=selectedProducts.map((p,i)=>`<div class="ds-selected-item"><div>${p.name}<br><span>${formatBDT(p.price)}</span></div><button type="button" data-remove-index="${i}">×</button></div>`).join('');
  selectedList.querySelectorAll('[data-remove-index]').forEach(b=>b.addEventListener('click',()=>removeIndex(Number(b.dataset.removeIndex))));
}
function removeIndex(index){
  const product=selectedProducts[index];const object=placedObjects[index];
  if(object){scene.remove(object);placedObjects.splice(index,1)}
  selectedProducts.splice(index,1);selectedObject=null;selectedName.textContent='Select an object';updateSummary();toastMessage(`${product?.name||'Product'} removed`);
}

function applyPreset(name){
  const categories=PRESETS[name]||[];selectedProducts=[];placedObjects.forEach(o=>scene.remove(o));placedObjects=[];
  categories.forEach((cat,i)=>{const p=catalog.find(x=>x.category===cat)||FALLBACK_PRODUCTS.find(x=>x.category===cat);if(p){const o=createProductObject(p);o.userData.product=p;o.position.set((i%3-.8)*.75,.98,Math.floor(i/3)*-.55-.1);scene.add(o);placedObjects.push(o);selectedProducts.push(p)}});
  updateSummary();presetPanel.hidden=true;toastMessage(`${name} applied`);
}

function saveConfig(){
  const data={
    products:selectedProducts.map(p=>p.id),
    budget:Number(budgetInput.value),
    mode,
    rgb:rgbLight.color.getHexString(),
    temperature:Number(document.getElementById('ds-temperature').value),
    rendering:{
      pbr:document.getElementById('ds-pbr').checked,
      shadows:document.getElementById('ds-soft-shadows').checked,
      hdri:document.getElementById('ds-hdri').checked,
      reflection:document.getElementById('ds-reflection').checked,
      grading:document.getElementById('ds-grading').checked,
      saturation:Number(document.getElementById('ds-saturation').value),
      contrast:Number(document.getElementById('ds-contrast').value),
    },
  };
  localStorage.setItem('deskstudio-config',JSON.stringify(data));toastMessage('Configuration saved');
}
function loadSavedConfig(){
  const sharedIds=new URLSearchParams(location.search).get('setup');
  if(sharedIds)return;
  try{
    const data=JSON.parse(localStorage.getItem('deskstudio-config')||'null');
    if(!data)return;
    if(data.budget)budgetInput.value=data.budget;
    if(data.mode)setMode(data.mode);
    if(data.temperature)document.getElementById('ds-temperature').value=data.temperature;
    if(data.rgb)rgbLight?.color.set('#'+data.rgb);
    if(data.rendering){
      document.getElementById('ds-pbr').checked=data.rendering.pbr!==false;
      document.getElementById('ds-soft-shadows').checked=data.rendering.shadows!==false;
      document.getElementById('ds-hdri').checked=data.rendering.hdri!==false;
      document.getElementById('ds-reflection').checked=data.rendering.reflection!==false;
      document.getElementById('ds-grading').checked=data.rendering.grading!==false;
      document.getElementById('ds-saturation').value=data.rendering.saturation||1.08;
      document.getElementById('ds-contrast').value=data.rendering.contrast||1.08;
      setPbrEnabled(document.getElementById('ds-pbr').checked);
      setSoftShadows(document.getElementById('ds-soft-shadows').checked);
      setHdriEnabled(document.getElementById('ds-hdri').checked);
      setReflectionEnabled(document.getElementById('ds-reflection').checked);
      setGradingEnabled(document.getElementById('ds-grading').checked);
      gradingPass.uniforms.saturation.value=Number(document.getElementById('ds-saturation').value);
      gradingPass.uniforms.contrast.value=Number(document.getElementById('ds-contrast').value);
    }
    if(Array.isArray(data.products)){
      selectedProducts=[];placedObjects.forEach(o=>scene.remove(o));placedObjects=[];
      data.products.forEach((id,i)=>{const p=catalog.find(x=>Number(x.id)==Number(id))||FALLBACK_PRODUCTS.find(x=>x.id==Number(id));if(p){const o=createProductObject(p);o.userData.product=p;o.position.set((i%3-.8)*.75,.98,Math.floor(i/3)*-.55-.1);scene.add(o);placedObjects.push(o);selectedProducts.push(p)}})
    }
    updateSummary();
  }catch{toastMessage('Saved setup could not be loaded')}
}
function shareConfig(){
  const ids=selectedProducts.map(p=>p.id).join(',');
  const url=new URL(location.href);url.searchParams.set('setup',ids);url.searchParams.set('budget',budgetInput.value);
  url.searchParams.set('pbr',document.getElementById('ds-pbr').checked?'1':'0');
  url.searchParams.set('shadow',document.getElementById('ds-soft-shadows').checked?'1':'0');
  url.searchParams.set('hdri',document.getElementById('ds-hdri').checked?'1':'0');
  url.searchParams.set('reflect',document.getElementById('ds-reflection').checked?'1':'0');
  url.searchParams.set('grade',document.getElementById('ds-grading').checked?'1':'0');
  url.searchParams.set('sat',document.getElementById('ds-saturation').value);
  url.searchParams.set('contrast',document.getElementById('ds-contrast').value);
  history.replaceState({},'',url);navigator.clipboard?.writeText(url.href);toastMessage('Share URL copied');
}
async function addSetupToCart(){
  if(!isLoggedIn()){toastMessage('Sign in to add setup to cart');setTimeout(()=>location.href='login.html',700);return}
  let added=0, skipped=0;
  for(const p of selectedProducts){
    if(Number(p.id)>100){skipped++;continue}
    await api('/cart',{method:'POST',body:JSON.stringify({productId:Number(p.id),quantity:1})});
    added++;
  }
  toastMessage(added ? `Setup added (${added} products${skipped?', demo items skipped':''})` : 'No database products available to add');
}

function loadShared(){
  const ids=(new URLSearchParams(location.search).get('setup')||'').split(',').map(Number).filter(Boolean);
  if(ids.length){selectedProducts=[];placedObjects.forEach(o=>scene.remove(o));placedObjects=[];ids.forEach((id,i)=>{const p=catalog.find(x=>Number(x.id)==id)||FALLBACK_PRODUCTS.find(x=>x.id==id);if(p){const o=createProductObject(p);o.userData.product=p;o.position.set((i%3-.8)*.75,.98,Math.floor(i/3)*-.55-.1);scene.add(o);placedObjects.push(o);selectedProducts.push(p)}});updateSummary()}
  const budget=new URLSearchParams(location.search).get('budget');if(budget)budgetInput.value=budget;
  const params=new URLSearchParams(location.search);
  const readBool=(key,defaultValue)=>params.has(key)?params.get(key)==='1':defaultValue;
  document.getElementById('ds-pbr').checked=readBool('pbr',true);
  document.getElementById('ds-soft-shadows').checked=readBool('shadow',true);
  document.getElementById('ds-hdri').checked=readBool('hdri',true);
  document.getElementById('ds-reflection').checked=readBool('reflect',true);
  document.getElementById('ds-grading').checked=readBool('grade',true);
  document.getElementById('ds-saturation').value=params.get('sat')||'1.08';
  document.getElementById('ds-contrast').value=params.get('contrast')||'1.08';
  setPbrEnabled(document.getElementById('ds-pbr').checked);
  setSoftShadows(document.getElementById('ds-soft-shadows').checked);
  setHdriEnabled(document.getElementById('ds-hdri').checked);
  setReflectionEnabled(document.getElementById('ds-reflection').checked);
  setGradingEnabled(document.getElementById('ds-grading').checked);
  gradingPass.uniforms.saturation.value=Number(document.getElementById('ds-saturation').value);
  gradingPass.uniforms.contrast.value=Number(document.getElementById('ds-contrast').value);
}

function setMode(next){
  mode=next;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===next));
  scene.background.set(next==='night'?'#090b10':'#dce7f3');scene.fog.color.set(next==='night'?'#090b10':'#dce7f3');renderer.toneMappingExposure=next==='night'?.85:1.15;
}

function onResize(){if(!renderer)return;camera.aspect=canvasHost.clientWidth/canvasHost.clientHeight;camera.updateProjectionMatrix();renderer.setSize(canvasHost.clientWidth,canvasHost.clientHeight);composer?.setSize(canvasHost.clientWidth,canvasHost.clientHeight)}
function animate(){requestAnimationFrame(animate);controls?.update();if(gradingEnabled&&composer)composer.render();else renderer?.render(scene,camera)}

document.getElementById('ds-rotate-left').onclick=()=>rotateSelected(-.12);
document.getElementById('ds-rotate-right').onclick=()=>rotateSelected(.12);
document.getElementById('ds-remove').onclick=()=>{const i=placedObjects.indexOf(selectedObject);if(i>=0)removeIndex(i)};
colorInput.oninput=()=>setSelectedColor(colorInput.value);
materialInput.onchange=()=>setSelectedMaterial(materialInput.value);
document.getElementById('ds-save-btn').onclick=saveConfig;
document.getElementById('ds-share-btn').onclick=shareConfig;
document.getElementById('ds-cart-btn').onclick=addSetupToCart;
document.getElementById('ds-clear').onclick=()=>{placedObjects.forEach(o=>scene.remove(o));placedObjects=[];selectedProducts=[];selectedObject=null;updateSummary()};
document.getElementById('ds-preset-btn').onclick=()=>presetPanel.hidden=!presetPanel.hidden;
presetPanel.innerHTML=Object.keys(PRESETS).map(n=>`<button type="button" data-preset="${n}">${n}</button>`).join('');
presetPanel.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>applyPreset(b.dataset.preset));
document.getElementById('ds-library-close').onclick=()=>library.classList.remove('open');
document.getElementById('ds-library-open').onclick=()=>library.classList.add('open');
document.getElementById('ds-summary-open').onclick=()=>summary.classList.toggle('open');
budgetInput.oninput=updateSummary;
document.getElementById('ds-rgb').oninput=(e)=>rgbLight?.color.set(e.target.value);
document.getElementById('ds-intensity').oninput=(e)=>{if(rgbLight)rgbLight.intensity=Number(e.target.value)};
document.getElementById('ds-temperature').oninput=(e)=>{const v=Number(e.target.value)/100;if(warmLight&&coolLight){warmLight.intensity=1.6*(1-v);coolLight.intensity=1.2*v}};
document.getElementById('ds-ambience').oninput=(e)=>{if(warmLight)warmLight.intensity=Number(e.target.value)};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
document.getElementById('ds-pbr').onchange=(e)=>setPbrEnabled(e.target.checked);
document.getElementById('ds-soft-shadows').onchange=(e)=>setSoftShadows(e.target.checked);
document.getElementById('ds-hdri').onchange=(e)=>setHdriEnabled(e.target.checked);
document.getElementById('ds-reflection').onchange=(e)=>setReflectionEnabled(e.target.checked);
document.getElementById('ds-grading').onchange=(e)=>setGradingEnabled(e.target.checked);
document.getElementById('ds-saturation').oninput=(e)=>{if(gradingPass)gradingPass.uniforms.saturation.value=Number(e.target.value)};
document.getElementById('ds-contrast').oninput=(e)=>{if(gradingPass)gradingPass.uniforms.contrast.value=Number(e.target.value)};

initThree();
await loadCatalog();
loadShared();
loadSavedConfig();
