// Light and shade: sharp shadows near the viewer with coarser ones beyond, and less light from the sky in narrow streets.
import * as THREE from 'three';

// The sun has two shadow pictures, so two lamps: the first shines and has the sharp picture around the viewer; the second
// gives no light and only lends its picture of the whole village.
const CHUNK = 'lights_fragment_begin', LOOP = /for \( int i = 0; i < NUM_DIR_LIGHTS; i \+\+ \) \{[\s\S]*?#pragma unroll_loop_end/;
THREE.ShaderChunk[CHUNK] = THREE.ShaderChunk[CHUNK].replace(LOOP, loop => `
    for ( int i = 0; i < 0; i ++ ) { }
    #pragma unroll_loop_end
    directionalLight = directionalLights[ 0 ];
    getDirectionalLightInfo( directionalLight, directLight );
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
    if ( receiveShadow ) {
        vec3 inNear = abs( vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w - 0.5 );
        if ( max( inNear.x, max( inNear.y, inNear.z ) ) < 0.49 ) {
            directionalLightShadow = directionalLightShadows[ 0 ];
            directLight.color *= getShadow( directionalShadowMap[ 0 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 0 ] );
        } else {
            directionalLightShadow = directionalLightShadows[ 1 ];
            directLight.color *= getShadow( directionalShadowMap[ 1 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 1 ] );
        }
    }
    #endif
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
`);

// How much of the sky is seen from the street, 0 to 1, for every 1.6 m of the village: walls and roofs all around hide it.
export function openSky(world) {
    const S = 1.6, N = Math.round(world.wide / S), M = Math.round(world.deep / S), c = document.createElement('canvas');
    c.width = N;
    c.height = M;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000';
    g.fillRect(0, 0, N, M);
    for (const b of world.data.buildings) for (const v of b.v) {
        const p = v.pts, [x, z] = p[0], tall = b.k === 'offices' ? 6 : b.k === 'museum' ? 3.6 : b.k === 'station' ? 6 : ['church', 'convent'].includes(b.k) ? 13 : v.t === undefined ? 5 : Math.max(2, v.t / 100 - world.height(x, z));
        const k = Math.min(255, Math.round(tall * 12));
        g.fillStyle = `rgb(${k},${k},${k})`;
        g.beginPath();
        p.forEach(([a, d], i) => g[i ? 'lineTo' : 'moveTo']((a - world.west) / S, (d + world.north) / S));
        g.fill();
    }
    const img = g.getImageData(0, 0, N, M), d = img.data, high = new Float32Array(N * M), out = new Uint8Array(N * M * 4);
    for (let i = 0; i < N * M; i++) high[i] = d[i * 4] / 12;
    const DIRS = 12, STEPS = [1, 2, 3, 4, 6, 9, 13], to = [], by = [];
    for (let a = 0; a < DIRS; a++) for (const s of STEPS) {
        const t = a / DIRS * 2 * Math.PI, x = Math.round(Math.cos(t) * s), y = Math.round(Math.sin(t) * s);
        to.push(y * N + x);
        by.push(1 / (Math.hypot(x, y) * S));
    }
    for (let j = 14; j < M - 14; j++) for (let i = 14; i < N - 14; i++) {
        const o = j * N + i;
        let seen = 0;
        for (let a = 0, k = 0; a < DIRS; a++) {
            let steep = 0;
            for (let s = 0; s < STEPS.length; s++, k++) { const h = high[o + to[k]] * by[k]; if (h > steep) steep = h; }
            seen += 1 / (1 + steep * steep);           // the share of the light above a wall that rises that steeply
        }
        out[o * 4] = seen / DIRS * 255;
    }
    for (let i = 0; i < N * M; i++) {                  // the border sees everything
        const x = i % N, y = i / N | 0;
        if (x < 14 || y < 14 || x >= N - 14 || y >= M - 14) out[i * 4] = 255;
        out[i * 4 + 3] = 255;
    }
    const t = new THREE.DataTexture(out, N, M);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
}

// Height of the land as a texture, in metres.
export function landTexture(world) {
    const { columns: n, rows } = world, row = new Uint16Array(n * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) row[j * n + i] = THREE.DataUtils.toHalfFloat(world.h[(rows - 1 - j) * n + i]);
    const t = new THREE.DataTexture(row, n, rows, THREE.RedFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
}

// Dims the light of the sky on a material: at the foot of the walls most, and nothing at the height of the roofs.
export function shaded(material, sky, world) {
    const first = material.onBeforeCompile, key = material.customProgramCacheKey();
    material.onBeforeCompile = (s, r) => {
        first.call(material, s, r);
        s.uniforms.tSky = { value: sky };
        s.uniforms.tLand = { value: world.land };
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;\nvarying vec3 vOut;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                vAt = (modelMatrix * vec4(position, 1.0)).xyz;
                vOut = mat3(modelMatrix) * normal;`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;\nvarying vec3 vOut;\nuniform sampler2D tSky, tLand;')
            .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
                vec2 inSky = (vAt.xz + vOut.xz * 1.8 - vec2(${world.west.toFixed(1)}, ${(-world.north).toFixed(1)})) / vec2(${world.wide.toFixed(1)}, ${world.deep.toFixed(1)});
                float above = vAt.y - texture2D(tLand, inSky).r;
                float open = mix(texture2D(tSky, inSky).r, 1.0, smoothstep(0.0, 8.0, above) * 0.8);
                irradiance *= 0.5 + 0.55 * open;`);
    };
    material.customProgramCacheKey = () => key + '/shaded';
    return material;
}
