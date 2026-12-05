import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { PBRMaterialPreset, ThreeDMode } from '../types/studio';

/** Detect software WebGL (SwiftShader/llvmpipe) to keep headless rendering fast and crisp */
export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/** Generate procedural micro-bump CanvasTexture for realistic PBR finishes (zero external 404s) */
function createProceduralBumpTexture(kind: PBRMaterialPreset): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);

  if (kind === 'metal') {
    for (let y = 0; y < 128; y++) {
      const v = 110 + ((y * 37) % 45);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 128, 1);
    }
  } else if (kind === 'paper' || kind === 'clay') {
    for (let i = 0; i < 1200; i++) {
      const x = (i * 53) % 128;
      const y = (i * 97) % 128;
      const v = 100 + (i % 55);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createPBRMaterial(
  preset: PBRMaterialPreset,
  baseHex: string,
  isSoftwareGl: boolean
): THREE.MeshPhysicalMaterial {
  const color = new THREE.Color(baseHex || '#3B82F6');
  const bumpMap = createProceduralBumpTexture(preset);

  switch (preset) {
    case 'metal':
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.92,
        roughness: 0.2,
        anisotropy: 0.75,
        bumpMap,
        bumpScale: 0.015,
      });
    case 'ceramic':
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.05,
        roughness: 0.25,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
      });
    case 'glass':
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0,
        roughness: 0.06,
        transmission: isSoftwareGl ? 0 : 0.9,
        transparent: true,
        opacity: isSoftwareGl ? 0.45 : 1,
        ior: 1.52,
        thickness: 1.2,
        clearcoat: 1.0,
      });
    case 'paper':
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0,
        roughness: 0.92,
        bumpMap,
        bumpScale: 0.03,
      });
    case 'clay':
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0,
        roughness: 0.82,
        bumpMap,
        bumpScale: 0.045,
      });
    default:
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.35,
        roughness: 0.42,
        clearcoat: 0.4,
        bumpMap,
        bumpScale: 0.025,
      });
  }
}

/**
 * Phase 6: Offscreen Three.js 3D & Materials Vector Renderer
 * Renders Extrude & Bevel, Revolve, Inflate, or Rotate PBR object into a transparent PNG DataURL
 * for non-destructive compositing directly onto the 2D canvas.
 */
export function render3DVectorMaterialOffscreen(options: {
  mode: ThreeDMode;
  material: PBRMaterialPreset;
  color: string;
  depth: number;
  bevel: number;
  rotX: number;
  rotY: number;
  lightAngle: number;
  ambientIntensity: number;
  size?: number;
}): string {
  const size = options.size ?? 320;
  const isSoft = detectSoftwareWebGL();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !isSoft,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(size, size, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0.2, 4.6);

    const lightRad = (options.lightAngle * Math.PI) / 180;
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
    keyLight.position.set(Math.cos(lightRad) * 5, 4, Math.sin(lightRad) * 5);
    scene.add(keyLight);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x27272a, 0.7 + options.ambientIntensity * 0.8);
    scene.add(hemi);

    let geometry: THREE.BufferGeometry;
    if (options.mode === 'revolve') {
      const pts = [
        new THREE.Vector2(0.01, -1.0),
        new THREE.Vector2(0.75, -0.85),
        new THREE.Vector2(1.05, -0.2),
        new THREE.Vector2(0.68, 0.4),
        new THREE.Vector2(0.88, 0.95),
        new THREE.Vector2(0.01, 1.0),
      ];
      geometry = new THREE.LatheGeometry(pts, 32);
    } else if (options.mode === 'inflate') {
      geometry = new THREE.TorusKnotGeometry(0.82, 0.32, 64, 16);
    } else if (options.mode === 'rotate') {
      geometry = new THREE.OctahedronGeometry(1.15, 2);
    } else {
      // Extrude & Bevel stylized rounded star/badge shape
      const shape = new THREE.Shape();
      const spikes = 5;
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? 1.15 : 0.62;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      geometry = new THREE.ExtrudeGeometry(shape, {
        depth: Math.max(0.15, options.depth / 50),
        bevelEnabled: options.bevel > 0,
        bevelThickness: Math.max(0.04, options.bevel / 120),
        bevelSize: Math.max(0.04, options.bevel / 140),
        bevelSegments: 4,
      });
      geometry.center();
    }

    const mat = createPBRMaterial(options.material, options.color, isSoft);
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.rotation.x = (options.rotX * Math.PI) / 180;
    mesh.rotation.y = (options.rotY * Math.PI) / 180;
    scene.add(mesh);

    renderer.render(scene, camera);
    const dataUrl = canvas.toDataURL('image/png');

    geometry.dispose();
    mat.bumpMap?.dispose();
    mat.dispose();
    envTex.dispose();
    renderer.dispose();
    return dataUrl;
  } catch {
    return '';
  }
}

export interface MannequinPose {
  id: string;
  name: string;
  headX: number;
  headY: number;
  torsoY: number;
  leftArmZ: number;
  leftArmX: number;
  leftForearmX: number;
  rightArmZ: number;
  rightArmX: number;
  rightForearmX: number;
  leftLegX: number;
  leftKneeX: number;
  rightLegX: number;
  rightKneeX: number;
}

export const MANNEQUIN_PRESET_POSES: MannequinPose[] = [
  {
    id: 'stand',
    name: '自然站姿',
    headX: 0, headY: 8, torsoY: 0,
    leftArmZ: 15, leftArmX: 6, leftForearmX: -14,
    rightArmZ: -15, rightArmX: -6, rightForearmX: -12,
    leftLegX: -5, leftKneeX: 8, rightLegX: 6, rightKneeX: 6,
  },
  {
    id: 'run',
    name: '動態奔跑',
    headX: 12, headY: 0, torsoY: 16,
    leftArmZ: 18, leftArmX: -55, leftForearmX: -75,
    rightArmZ: -18, rightArmX: 48, rightForearmX: -65,
    leftLegX: 46, leftKneeX: 52, rightLegX: -48, rightKneeX: 68,
  },
  {
    id: 'wave',
    name: '舉手打招呼',
    headX: -6, headY: -14, torsoY: -8,
    leftArmZ: 14, leftArmX: 8, leftForearmX: -15,
    rightArmZ: -135, rightArmX: -15, rightForearmX: -42,
    leftLegX: -8, leftKneeX: 10, rightLegX: 8, rightKneeX: 4,
  },
  {
    id: 'sit',
    name: '優雅坐姿',
    headX: 5, headY: 12, torsoY: 5,
    leftArmZ: 24, leftArmX: -28, leftForearmX: -35,
    rightArmZ: -24, rightArmX: -28, rightForearmX: -35,
    leftLegX: -82, leftKneeX: 85, rightLegX: -76, rightKneeX: 80,
  },
  {
    id: 'combat',
    name: '戰鬥架勢',
    headX: 8, headY: -25, torsoY: 28,
    leftArmZ: 45, leftArmX: -68, leftForearmX: -85,
    rightArmZ: -38, rightArmX: -40, rightForearmX: -90,
    leftLegX: -36, leftKneeX: 42, rightLegX: 32, rightKneeX: 35,
  },
  {
    id: 'jump',
    name: '凌空躍起',
    headX: -12, headY: 6, torsoY: -10,
    leftArmZ: 118, leftArmX: -20, leftForearmX: -28,
    rightArmZ: -124, rightArmX: -18, rightForearmX: -24,
    leftLegX: -52, leftKneeX: 95, rightLegX: 25, rightKneeX: 42,
  },
];

/**
 * Convert any rendered 3D mannequin canvas into crisp ink lineart (Sobel edge extraction)
 * for direct import onto the illustration canvas as a sketch layer!
 */
export function extractLineartFromCanvas(sourceCanvas: HTMLCanvasElement): string {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const octx = out.getContext('2d')!;

  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const tctx = tmp.getContext('2d')!;
  tctx.drawImage(sourceCanvas, 0, 0);

  const img = tctx.getImageData(0, 0, w, h);
  const src = img.data;
  const dstImg = octx.createImageData(w, h);
  const dst = dstImg.data;

  const lumAt = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    if (src[i + 3] < 20) return 255;
    return 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
  };

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const gx =
        -lumAt(x - 1, y - 1) - 2 * lumAt(x - 1, y) - lumAt(x - 1, y + 1) +
        lumAt(x + 1, y - 1) + 2 * lumAt(x + 1, y) + lumAt(x + 1, y + 1);
      const gy =
        -lumAt(x - 1, y - 1) - 2 * lumAt(x, y - 1) - lumAt(x + 1, y - 1) +
        lumAt(x - 1, y + 1) + 2 * lumAt(x, y + 1) + lumAt(x + 1, y + 1);
      const mag = Math.hypot(gx, gy);
      const idx = (y * w + x) * 4;
      if (mag > 42) {
        dst[idx] = 24;
        dst[idx + 1] = 24;
        dst[idx + 2] = 27;
        dst[idx + 3] = Math.min(255, Math.round(mag * 1.6));
      } else {
        dst[idx + 3] = 0;
      }
    }
  }
  octx.putImageData(dstImg, 0, 0);
  return out.toDataURL('image/png');
}
