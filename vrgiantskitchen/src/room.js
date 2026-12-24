// The rest of the kitchen: very big, very far away, and only scenery.
import * as THREE from 'three';
import { Builder, ball, cyl, lathe, torus, rbox } from './kit.js';
import { paint } from './textures.js';

const F = -150;             // kitchen floor
const X = 420, Z = 330, C = 330;

export function buildRoom() {
    const b = new Builder();
    const group = new THREE.Group();
    const plane = (w, h) => new THREE.PlaneGeometry(w, h);
    b.add('floor', plane(X * 2, Z * 2), 0, F, 0, { rx: -Math.PI / 2 });
    b.add('ceiling', plane(X * 2, Z * 2), 0, C, 0, { rx: Math.PI / 2 });
    b.add('wall', plane(X * 2, C - F), 0, (C + F) / 2, -Z);
    b.add('wall', plane(X * 2, C - F), 0, (C + F) / 2, Z, { ry: Math.PI });
    b.add('wall', plane(Z * 2, C - F), X, (C + F) / 2, 0, { ry: -Math.PI / 2 });
    b.add('wall', plane(Z * 2, C - F), -X, (C + F) / 2, 0, { ry: Math.PI / 2 });

    // Counter, cooker and shelves behind the giant.
    b.add('tiles', plane(X * 2, 130), 0, 95, -Z + 1);
    b.add('counter', rbox(X * 2, 8, 124, 2), 0, 30, -Z + 60);
    for (let i = 0; i < 9; i++) {
        const x = -374 + i * 93.5;
        if (i === 6) continue;
        b.add('cupboard', rbox(90, 172, 112, 3), x, F + 88, -Z + 58);
        b.add('cupboard', rbox(76, 150, 4, 3), x, F + 90, -Z + 115);
        b.add('brass', ball(4, 14, 10), x + 28, F + 130, -Z + 120);
    }
    b.add('enamel', rbox(94, 186, 122, 4), 187, F + 92, -Z + 62);
    b.add('oven', rbox(72, 80, 4, 3), 187, F + 80, -Z + 124);
    b.add('brass', cyl(2.5, 2.5, 74, 12), 187, F + 132, -Z + 131, { rz: Math.PI / 2 });
    for (const [x, z] of [[165, -300], [209, -300], [165, -250], [209, -250]]) b.add('oven', torus(14, 2, 8, 28), x, 38, z, { rx: Math.PI / 2 });
    b.add('mug', lathe([[0, 0], [24, 0], [27, 4], [27, 36], [0, 40]]), 209, 40, -298);
    b.add('brass', ball(5, 14, 10), 209, 84, -298);
    for (const y of [175, 245]) b.add('wood', rbox(300, 6, 44, 1), -200, y, -Z + 24);
    const jars = ['berry', 'butter', 'leaf', 'cereal', 'bowl', 'cocoa', 'mug', 'chinaBlue'];
    jars.forEach((m, i) => {
        const x = -325 + i * 36, h = 26 + (i * 7) % 16;
        b.add(m, cyl(13, 13, h, 24), x, 178 + h / 2, -Z + 24);
        b.add('match', cyl(10, 10, 6, 20), x, 181 + h, -Z + 24);
        if (i % 2) b.add('china', lathe([[0, 0], [8, 0], [16, 12], [17, 22], [15, 22], [0, 6]], 28), x, 248, -Z + 24);
    });
    for (let i = 0; i < 4; i++) {
        const x = 40 + i * 34;
        b.add('brass', cyl(1.5, 1.5, 60, 8), x, 190, -Z + 10);
        b.add('oven', i % 2 ? cyl(17, 17, 4, 32) : lathe([[0, 0], [15, 0], [17, 14], [0, 16]], 28), x, 150, -Z + 12, { rx: Math.PI / 2 });
    }

    // Fridge, door and clock on the far side.
    b.add('chinaBlue', rbox(130, 330, 110, 16), 280, F + 165, Z - 60);
    b.add('metal', cyl(3, 3, 70, 12), 232, 20, Z - 120);
    b.add('metal', cyl(3, 3, 50, 12), 232, 110, Z - 120);
    b.add('strap', rbox(150, 360, 8, 3), -120, F + 180, Z - 4);
    b.add('brass', ball(7, 16, 12), -65, F + 170, Z - 14);
    b.add('mug', torus(36, 5, 12, 48), 60, 200, Z - 6);
    b.add('white', cyl(36, 36, 3, 48), 60, 200, Z - 5, { rx: Math.PI / 2 });
    b.add('black', rbox(4, 26, 2), 60, 212, Z - 9);
    b.add('black', rbox(18, 4, 2), 52, 200, Z - 9);
    // An empty chair.
    for (const [x, z] of [[-30, 120], [30, 120], [-30, 180], [30, 180]]) b.add('strap', cyl(4, 4, 92, 12), x + 20, F + 46, z);
    b.add('strap', rbox(74, 7, 74, 3), 20, F + 95, 150);
    for (let i = 0; i < 4; i++) b.add('strap', cyl(3, 3, 110, 10), -8 + i * 19, F + 150, 183);
    b.add('strap', rbox(74, 18, 7, 3), 20, F + 205, 183);

    // Hanging lamp.
    b.add('oven', cyl(1, 1, 110, 8), 30, 275, 20);
    b.add('berry', lathe([[5, 24], [10, 22], [40, 0], [38, 0], [9, 20], [5, 21]], 48), 30, 200, 20);
    b.add('glow', ball(11, 20, 14), 30, 205, 20);
    group.add(b.build({ cast: false, receive: false }));

    // Window with a morning garden outside.
    const view = paint(512, 512, g => {
        const s = g.createLinearGradient(0, 0, 0, 512);
        s.addColorStop(0, '#8fcdf2');
        s.addColorStop(0.65, '#f7efcf');
        g.fillStyle = s;
        g.fillRect(0, 0, 512, 512);
        g.fillStyle = '#fffbe0';
        g.beginPath(); g.arc(340, 130, 46, 0, 7); g.fill();
        [['#a9cf8c', 350, 40], ['#79b06a', 400, 30], ['#4f8f4c', 450, 22]].forEach(([c, y, a], k) => {
            g.fillStyle = c;
            g.beginPath();
            g.moveTo(0, 512);
            for (let x = 0; x <= 512; x += 8) g.lineTo(x, y + Math.sin(x / 80 + k * 2) * a);
            g.lineTo(512, 512);
            g.fill();
        });
    }, false);
    const glass = new THREE.Mesh(plane(200, 200), new THREE.MeshBasicMaterial({ map: view, fog: false }));
    glass.position.set(-X + 3, 130, -30);
    glass.rotation.y = Math.PI / 2;
    group.add(glass);
    const w = new Builder();
    for (const d of [-104, 0, 104]) {
        w.add('enamel', rbox(8, 216, d ? 12 : 6, 1.5), -X + 6, 130, -30 + d);
        w.add('enamel', rbox(8, d ? 12 : 6, 216, 1.5), -X + 6, 130 + d, -30);
    }
    for (const k of [-1, 1]) for (let i = 0; i < 5; i++) w.add('gingham', cyl(8, 9, 240, 12), -X + 14, 130, -30 + k * (100 + i * 13));
    w.add('brass', cyl(3, 3, 340, 12), -X + 14, 252, -30, { rx: Math.PI / 2 });
    group.add(w.build({ cast: false, receive: false }));
    return group;
}
