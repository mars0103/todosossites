import fs from 'fs';
let s, p;
const load = f => { p = f; s = fs.readFileSync(f, 'utf8'); };
const save = () => fs.writeFileSync(p, s);
const rep = (a, b) => { if (!s.includes(a)) console.log('MISSING', p.split('/').pop(), a.slice(0, 60)); s = s.replace(a, b); };

load('D:/sites/bloomfi/js/hero.js');
rep("metalness: 1, roughness: 0.28, envMapIntensity: 2.4, emissive: '#2b2a78', emissiveIntensity: 0.5", "metalness: 0.75, roughness: 0.32, envMapIntensity: 2.6, emissive: '#3a3a9a', emissiveIntensity: 0.55");
rep("color: '#b7b4f5', metalness: 1, roughness: 0.18, envMapIntensity: 1.6", "color: '#dedcff', metalness: 0.6, roughness: 0.3, envMapIntensity: 2.0, emissive: '#6a62c8', emissiveIntensity: 0.4");
rep("color: '#2a2058', roughness: 1", "color: '#3d3185', roughness: 1");
save();

load('D:/sites/bloomfi/js/temple.js');
rep("const dist = w / h < 1.2 ? 30 : 25;", "const dist = w / h < 1.2 ? 24 : 17.5;");
rep("camera.lookAt(0, 0.9, 0)", "camera.lookAt(0, 0.4, 0)");
rep("const tint = new THREE.Color('#c8c2f6');", "const tint = new THREE.Color('#b9b2f0');");
rep("const bloomG = new THREE.IcosahedronGeometry(0.1, 0);", "const bloomG = new THREE.IcosahedronGeometry(0.07, 1);");
rep("color: '#a9a2ea', roughness: 0.5", "color: '#9a92e0', roughness: 0.5");
save();

load('D:/sites/bloomfi/style.css');
rep(".flower-art{position:absolute;right:0;bottom:0;width:62%;height:96%;pointer-events:none}", ".flower-art{position:absolute;right:0;bottom:0;width:50%;height:94%;pointer-events:none}\n.flower-svg{overflow:visible}");
rep(".hero-card canvas{", ".hero-card::after{content:\"\";position:absolute;left:0;right:0;bottom:0;height:24%;background:linear-gradient(180deg,transparent,rgba(30,22,80,.55));z-index:1;pointer-events:none}\n.hero-card canvas{");
rep("canvas{position:absolute;left:0;right:0;bottom:0;width:100%;height:62%;touch-action:pan-y}", "canvas{position:absolute;left:0;right:0;bottom:0;width:100%;height:68%;touch-action:pan-y}");
save();

load('D:/sites/bloomfi/index.html');
rep('<g class="hill"><ellipse cx="160" cy="300" rx="190" ry="48" fill="#4a3d92"/><ellipse cx="60" cy="286" rx="70" ry="26" fill="#6050b0"/><ellipse cx="270" cy="290" rx="60" ry="24" fill="#6a58bd"/></g>', '<g class="hill"><ellipse cx="190" cy="318" rx="190" ry="54" fill="#4a3d92"/><ellipse cx="80" cy="304" rx="90" ry="30" fill="#6050b0"/><ellipse cx="300" cy="306" rx="70" ry="26" fill="#6a58bd"/></g>');
save();
