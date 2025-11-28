const canvas = document.getElementById('canvas');

// Three.js Setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);

const camera = new THREE.PerspectiveCamera(45, canvas.width / canvas.height, 0.1, 1000);
camera.position.set(0, 0, 15);

const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
renderer.setSize(canvas.width, canvas.height);
renderer.shadowMap.enabled = true;

// Beleuchtung
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(5, 10, 5);
directionalLight.castShadow = true;
scene.add(directionalLight);

const params = {
    size: 100,
    length: 100,
    thickness: 100,
    hair: 50,
    girth: 100,
    veins: 50,
    ratio: 50,
    tip: 50,
    curve: 0,
    shaftColor: '#558b2f',
    tipColor: '#7cb342',
    ballColor: '#d32f2f',
    rotate3d: false
};

const sliders = ['size', 'length', 'thickness', 'hair', 'girth', 'veins', 'ratio', 'tip', 'curve'];

let mainGroup = new THREE.Group();
scene.add(mainGroup);

sliders.forEach(id => {
    const slider = document.getElementById(id);
    const valueSpan = document.getElementById(`${id}-value`);
    
    slider.addEventListener('input', (e) => {
        params[id] = parseInt(e.target.value);
        valueSpan.textContent = e.target.value;
        rebuildModel();
    });
});

['shaftColor', 'tipColor', 'ballColor'].forEach(id => {
    const picker = document.getElementById(id);
    picker.addEventListener('input', (e) => {
        params[id] = e.target.value;
        rebuildModel();
    });
});

document.getElementById('rotate3d').addEventListener('change', (e) => {
    params.rotate3d = e.target.checked;
});

function createHair(count, geometry, color) {
    const hairGroup = new THREE.Group();
    const hairMaterial = new THREE.LineBasicMaterial({ color: color });
    
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const height = Math.random();
        const radius = Math.random() * 0.1 + 0.9;
        
        const points = [];
        const pos = new THREE.Vector3();
        geometry.computeBoundingSphere();
        
        // Zufällige Position auf der Oberfläche
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        
        pos.x = Math.sin(phi) * Math.cos(theta) * radius;
        pos.y = Math.random() * 2 - 1;
        pos.z = Math.sin(phi) * Math.sin(theta) * radius;
        
        points.push(pos);
        points.push(new THREE.Vector3(
            pos.x * 1.2 + (Math.random() - 0.5) * 0.1,
            pos.y + Math.random() * 0.2,
            pos.z * 1.2 + (Math.random() - 0.5) * 0.1
        ));
        
        const hairGeometry = new THREE.BufferGeometry().setFromPoints(points);
        const hair = new THREE.Line(hairGeometry, hairMaterial);
        hairGroup.add(hair);
    }
    
    return hairGroup;
}

function rebuildModel() {
    // Entferne altes Modell
    while(mainGroup.children.length > 0) {
        mainGroup.remove(mainGroup.children[0]);
    }
    
    const scale = params.size / 100;
    const shaftLength = (3 + params.length * 0.03) * scale;
    const shaftRadius = (0.4 + params.thickness * 0.004) * scale * (params.girth / 100);
    const ballRadius = (0.5 + params.girth * 0.005) * scale * (params.ratio / 100 + 0.5);
    const curveAmount = params.curve * 0.01;
    
    // Tomaten (Kugeln)
    const ballGeometry = new THREE.SphereGeometry(ballRadius, 32, 32);
    const ballMaterial = new THREE.MeshPhongMaterial({ 
        color: params.ballColor,
        shininess: 30
    });
    
    const ball1 = new THREE.Mesh(ballGeometry, ballMaterial);
    ball1.position.set(-ballRadius * 0.6, -shaftLength * 0.5, 0);
    ball1.castShadow = true;
    mainGroup.add(ball1);
    
    const ball2 = new THREE.Mesh(ballGeometry, ballMaterial);
    ball2.position.set(ballRadius * 0.6, -shaftLength * 0.5, 0);
    ball2.castShadow = true;
    mainGroup.add(ball2);
    
    // Behaarung auf Tomaten
    if (params.hair > 0) {
        const hairCount = Math.floor(params.hair * 2);
        const hairColor = new THREE.Color(params.ballColor).multiplyScalar(0.5);
        const hair1 = createHair(hairCount, ballGeometry, hairColor);
        hair1.position.copy(ball1.position);
        hair1.scale.set(ballRadius, ballRadius, ballRadius);
        mainGroup.add(hair1);
        
        const hair2 = createHair(hairCount, ballGeometry, hairColor);
        hair2.position.copy(ball2.position);
        hair2.scale.set(ballRadius, ballRadius, ballRadius);
        mainGroup.add(hair2);
    }
    
    // Gurke (Zylinder mit Krümmung)
    const segments = 30;
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -shaftLength * 0.5 + ballRadius, 0),
        new THREE.Vector3(curveAmount * 0.3, -shaftLength * 0.2, 0),
        new THREE.Vector3(curveAmount * 0.7, shaftLength * 0.2, 0),
        new THREE.Vector3(curveAmount, shaftLength * 0.5, 0)
    ]);
    
    const shaftGeometry = new THREE.TubeGeometry(curve, segments, shaftRadius, 16, false);
    const shaftMaterial = new THREE.MeshPhongMaterial({ 
        color: params.shaftColor,
        shininess: 20
    });
    
    const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
    shaft.castShadow = true;
    mainGroup.add(shaft);
    
    // Adern
    if (params.veins > 0) {
        const veinCount = Math.floor(params.veins * 0.03) + 1;
        const veinColor = new THREE.Color(params.shaftColor).multiplyScalar(0.6);
        const veinMaterial = new THREE.LineBasicMaterial({ 
            color: veinColor,
            linewidth: 2
        });
        
        for (let i = 0; i < veinCount; i++) {
            const angle = (i / veinCount) * Math.PI * 2;
            const veinPoints = [];
            
            for (let t = 0; t <= 1; t += 0.05) {
                const point = curve.getPoint(t);
                const offset = shaftRadius * 0.95;
                veinPoints.push(new THREE.Vector3(
                    point.x + Math.cos(angle) * offset,
                    point.y,
                    point.z + Math.sin(angle) * offset
                ));
            }
            
            const veinGeometry = new THREE.BufferGeometry().setFromPoints(veinPoints);
            const vein = new THREE.Line(veinGeometry, veinMaterial);
            mainGroup.add(vein);
        }
    }
    
    // Behaarung auf Gurke
    if (params.hair > 0) {
        const hairCount = Math.floor(params.hair * 5);
        const hairColor = new THREE.Color(params.shaftColor).multiplyScalar(0.5);
        const hair = createHair(hairCount, shaftGeometry, hairColor);
        mainGroup.add(hair);
    }
    
    // Spitze (Kugel)
    const tipSize = (params.tip / 100) * 1.5 + 0.5;
    const tipGeometry = new THREE.SphereGeometry(shaftRadius * tipSize, 32, 32);
    const tipMaterial = new THREE.MeshPhongMaterial({ 
        color: params.tipColor,
        shininess: 40
    });
    
    const tip = new THREE.Mesh(tipGeometry, tipMaterial);
    const tipPos = curve.getPoint(1);
    tip.position.copy(tipPos);
    tip.castShadow = true;
    mainGroup.add(tip);
    
    // Boden (für Schatten)
    const planeGeometry = new THREE.PlaneGeometry(20, 20);
    const planeMaterial = new THREE.ShadowMaterial({ opacity: 0.3 });
    const plane = new THREE.Mesh(planeGeometry, planeMaterial);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -shaftLength * 0.5 - ballRadius - 0.5;
    plane.receiveShadow = true;
    mainGroup.add(plane);
}

function animate() {
    requestAnimationFrame(animate);
    
    if (params.rotate3d) {
        mainGroup.rotation.y += 0.01;
    }
    
    renderer.render(scene, camera);
}

rebuildModel();
animate();
