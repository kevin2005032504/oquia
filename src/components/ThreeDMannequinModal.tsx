import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Box, Download, PenTool, RotateCcw, Sun, X } from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import {
  detectSoftwareWebGL,
  extractLineartFromCanvas,
  MANNEQUIN_PRESET_POSES,
  type MannequinPose,
} from '../core/threeEngine';

type PrimitiveMode = 'mannequin' | 'plaster-sphere' | 'plaster-cube' | 'plaster-cylinder' | 'plaster-bust';

export const ThreeDMannequinModal: React.FC = () => {
  const activeModal = useStudioStore((s) => s.activeModal);
  const setActiveModal = useStudioStore((s) => s.setActiveModal);
  const addLayer = useStudioStore((s) => s.addLayer);
  const showToast = useStudioStore((s) => s.showToast);

  const [pose, setPose] = useState<MannequinPose>({ ...MANNEQUIN_PRESET_POSES[0] });
  const [primitive, setPrimitive] = useState<PrimitiveMode>('mannequin');
  const [camYaw, setCamYaw] = useState(25);
  const [camPitch, setCamPitch] = useState(12);
  const [lightAngle, setLightAngle] = useState(45);
  const [lightIntensity, setLightIntensity] = useState(2.2);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderFnRef = useRef<(() => void) | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  const isOpen = activeModal === 'mannequin-3d';

  // On-demand Three.js scene setup (zero idle 60fps rAF loop, safe for SwiftShader)
  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const isSoft = detectSoftwareWebGL();
    const w = 520;
    const h = 440;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isSoft,
        alpha: true,
        preserveDrawingBuffer: true,
      });
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#18181B');

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    const yawRad = (camYaw * Math.PI) / 180;
    const pitchRad = (camPitch * Math.PI) / 180;
    const dist = 5.4;
    camera.position.set(
      Math.sin(yawRad) * Math.cos(pitchRad) * dist,
      0.8 + Math.sin(pitchRad) * dist,
      Math.cos(yawRad) * Math.cos(pitchRad) * dist
    );
    camera.lookAt(0, 0.2, 0);

    // Studio 3-point lighting
    const lRad = (lightAngle * Math.PI) / 180;
    const keyLight = new THREE.DirectionalLight(0xfff5e4, lightIntensity);
    keyLight.position.set(Math.cos(lRad) * 6, 5, Math.sin(lRad) * 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.1);
    rimLight.position.set(-Math.cos(lRad) * 5, 3, -Math.sin(lRad) * 5);
    scene.add(rimLight);

    const hemi = new THREE.HemisphereLight(0xe4e4e7, 0x27272a, 0.85);
    scene.add(hemi);

    // Perspective floor grid
    const grid = new THREE.GridHelper(6, 12, 0x3f3f46, 0x27272a);
    grid.position.y = -1.65;
    scene.add(grid);

    const clayMat = new THREE.MeshStandardMaterial({
      color: 0xe5e0d8,
      roughness: 0.72,
      metalness: 0.05,
    });
    const jointMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      roughness: 0.45,
      metalness: 0.2,
    });

    const geometries: THREE.BufferGeometry[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };

    if (primitive === 'mannequin') {
      // 18-part articulated 3D studio mannequin
      const root = new THREE.Group();
      root.position.y = -0.1;
      root.rotation.y = (pose.torsoY * Math.PI) / 180;

      // 1. Pelvis
      const pelvis = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.28, 0.32, 16)), clayMat);
      pelvis.position.y = 0;
      root.add(pelvis);

      // 2. Waist joint
      const waist = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 14, 14)), jointMat);
      waist.position.y = 0.25;
      root.add(waist);

      // 3. Ribcage / Torso
      const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.26, 0.68, 16)), clayMat);
      torso.position.y = 0.66;
      root.add(torso);

      // 4. Neck + 5. Head
      const neckGroup = new THREE.Group();
      neckGroup.position.y = 1.06;
      neckGroup.rotation.x = (pose.headX * Math.PI) / 180;
      neckGroup.rotation.y = (pose.headY * Math.PI) / 180;
      const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.2, 12)), jointMat);
      neck.position.y = 0.08;
      neckGroup.add(neck);
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 18, 18)), clayMat);
      head.scale.set(0.88, 1.12, 0.96);
      head.position.y = 0.36;
      neckGroup.add(head);
      root.add(neckGroup);

      // Helper for articulated limbs (Shoulder/Hip + Upper + Elbow/Knee + Forearm/Calf + Hand/Foot)
      const buildArm = (side: -1 | 1, armZ: number, armX: number, forearmX: number) => {
        const shoulderPivot = new THREE.Group();
        shoulderPivot.position.set(side * 0.46, 0.94, 0);
        shoulderPivot.rotation.z = (-armZ * Math.PI) / 180;
        shoulderPivot.rotation.x = (armX * Math.PI) / 180;

        const shoulder = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 12, 12)), jointMat);
        shoulderPivot.add(shoulder);

        const upperArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.09, 0.56, 12)), clayMat);
        upperArm.position.y = -0.32;
        shoulderPivot.add(upperArm);

        const elbowPivot = new THREE.Group();
        elbowPivot.position.y = -0.62;
        elbowPivot.rotation.x = (forearmX * Math.PI) / 180;

        const elbow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 12, 12)), jointMat);
        elbowPivot.add(elbow);

        const forearm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.07, 0.52, 12)), clayMat);
        forearm.position.y = -0.3;
        elbowPivot.add(forearm);

        const hand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.2, 0.07)), clayMat);
        hand.position.y = -0.64;
        elbowPivot.add(hand);

        shoulderPivot.add(elbowPivot);
        root.add(shoulderPivot);
      };

      buildArm(-1, pose.leftArmZ, pose.leftArmX, pose.leftForearmX);
      buildArm(1, pose.rightArmZ, pose.rightArmX, pose.rightForearmX);

      const buildLeg = (side: -1 | 1, legX: number, kneeX: number) => {
        const hipPivot = new THREE.Group();
        hipPivot.position.set(side * 0.2, -0.18, 0);
        hipPivot.rotation.x = (legX * Math.PI) / 180;

        const hip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 12, 12)), jointMat);
        hipPivot.add(hip);

        const thigh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.11, 0.68, 14)), clayMat);
        thigh.position.y = -0.38;
        hipPivot.add(thigh);

        const kneePivot = new THREE.Group();
        kneePivot.position.y = -0.74;
        kneePivot.rotation.x = (kneeX * Math.PI) / 180;

        const knee = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 12)), jointMat);
        kneePivot.add(knee);

        const calf = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.08, 0.66, 14)), clayMat);
        calf.position.y = -0.36;
        kneePivot.add(calf);

        const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.1, 0.3)), clayMat);
        foot.position.set(0, -0.72, 0.08);
        kneePivot.add(foot);

        hipPivot.add(kneePivot);
        root.add(hipPivot);
      };

      buildLeg(-1, pose.leftLegX, pose.leftKneeX);
      buildLeg(1, pose.rightLegX, pose.rightKneeX);

      scene.add(root);
    } else {
      // Plaster sketch geometric primitives
      let geo: THREE.BufferGeometry;
      if (primitive === 'plaster-sphere') geo = trackGeo(new THREE.SphereGeometry(1.15, 32, 32));
      else if (primitive === 'plaster-cube') geo = trackGeo(new THREE.BoxGeometry(1.75, 1.75, 1.75));
      else if (primitive === 'plaster-cylinder') geo = trackGeo(new THREE.CylinderGeometry(0.85, 0.85, 2.1, 32));
      else geo = trackGeo(new THREE.TorusKnotGeometry(0.85, 0.3, 64, 16));
      const mesh = new THREE.Mesh(geo, clayMat);
      mesh.position.y = 0.15;
      scene.add(mesh);
    }

    const doRender = () => {
      renderer?.render(scene, camera);
    };
    renderFnRef.current = doRender;
    doRender();

    return () => {
      renderFnRef.current = null;
      geometries.forEach((g) => g.dispose());
      clayMat.dispose();
      jointMat.dispose();
      renderer?.dispose();
    };
  }, [isOpen, pose, primitive, camYaw, camPitch, lightAngle, lightIntensity]);

  if (!isOpen) return null;

  const handleExtractLineart = () => {
    if (!canvasRef.current) return;
    renderFnRef.current?.();
    const lineartDataUrl = extractLineartFromCanvas(canvasRef.current);
    addLayer('raster', `3D 素描線稿 (${primitive === 'mannequin' ? pose.name : primitive})`, lineartDataUrl);
    showToast('已透過 Sobel 邊緣萃取 3D 線稿並匯入為草稿圖層');
    setActiveModal('none');
  };

  const handleImportShadedReference = () => {
    if (!canvasRef.current) return;
    renderFnRef.current?.();
    const dataUrl = canvasRef.current.toDataURL('image/png');
    addLayer('raster', `3D 光影參考 (${primitive === 'mannequin' ? pose.name : primitive})`, dataUrl);
    showToast('已將 3D 石膏/人偶光影參考匯入至畫布圖層');
    setActiveModal('none');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="3D 可動人偶與石膏素描輔助"
        className="w-full max-w-5xl bg-[#18181B] border border-zinc-700 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#202026] border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Box className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-zinc-100">
              3D 可動人偶（18 關節）與石膏素描輔助引擎
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal('none')}
            aria-label="關閉 3D 輔助視窗"
            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Left WebGL Viewport */}
          <div className="flex-1 bg-[#121215] p-4 flex flex-col items-center justify-center gap-3">
            <canvas
              ref={canvasRef}
              width={520}
              height={440}
              onPointerDown={(e) => {
                dragRef.current = { x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!dragRef.current) return;
                const dx = e.clientX - dragRef.current.x;
                const dy = e.clientY - dragRef.current.y;
                dragRef.current = { x: e.clientX, y: e.clientY };
                setCamYaw((y) => (y - dx * 0.7) % 360);
                setCamPitch((p) => Math.max(-45, Math.min(60, p + dy * 0.45)));
              }}
              onPointerUp={() => {
                dragRef.current = null;
              }}
              className="max-w-full max-h-[56vh] rounded-lg border border-zinc-700 cursor-grab active:cursor-grabbing touch-none"
            />
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-400">
              <span>在視窗拖曳旋轉鏡頭 · 視角 {Math.round(camYaw)}° / 俯仰 {Math.round(camPitch)}°</span>
              <button
                type="button"
                onClick={() => {
                  setCamYaw(25);
                  setCamPitch(12);
                }}
                className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>重置視角</span>
              </button>
            </div>
          </div>

          {/* Right Controls */}
          <div className="w-full md:w-80 bg-[#1F1F24] border-l border-zinc-800 p-4 overflow-y-auto space-y-4">
            {/* Model Type Selector */}
            <div>
              <h3 className="text-xs font-semibold text-zinc-300 mb-1.5">模型類型</h3>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {[
                  { id: 'mannequin', label: '18 關節可動人偶' },
                  { id: 'plaster-sphere', label: '石膏球體' },
                  { id: 'plaster-cube', label: '石膏立方體' },
                  { id: 'plaster-cylinder', label: '石膏圓柱' },
                  { id: 'plaster-bust', label: '抽象雕塑體' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPrimitive(m.id as PrimitiveMode)}
                    className={`px-2 py-1.5 rounded-md border text-left ${
                      primitive === m.id
                        ? 'bg-blue-600/20 border-blue-500 text-blue-200 font-medium'
                        : 'bg-[#18181B] border-zinc-800 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 6 Preset Poses */}
            {primitive === 'mannequin' && (
              <>
                <div>
                  <h3 className="text-xs font-semibold text-zinc-300 mb-1.5">6 組經典姿勢預設</h3>
                  <div className="grid grid-cols-3 gap-1.5 text-xs">
                    {MANNEQUIN_PRESET_POSES.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setPose({ ...preset })}
                        className={`px-2 py-1.5 rounded-md border transition-colors ${
                          pose.id === preset.id
                            ? 'bg-blue-600 text-white border-blue-500'
                            : 'bg-[#18181B] border-zinc-800 text-zinc-300 hover:border-zinc-700'
                        }`}
                      >
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fine Joint Sliders */}
                <div className="space-y-2 pt-2 border-t border-zinc-800">
                  <h3 className="text-xs font-semibold text-zinc-300">關節微調</h3>
                  {[
                    { key: 'torsoY', label: '軀幹扭轉', min: -60, max: 60 },
                    { key: 'headY', label: '頭部轉向', min: -55, max: 55 },
                    { key: 'leftArmZ', label: '左臂外展', min: 0, max: 150 },
                    { key: 'rightArmZ', label: '右臂外展', min: -150, max: 0 },
                    { key: 'leftLegX', label: '左腿擺動', min: -90, max: 70 },
                    { key: 'rightLegX', label: '右腿擺動', min: -90, max: 70 },
                  ].map((ctrl) => (
                    <div key={ctrl.key}>
                      <div className="flex justify-between text-[11px] text-zinc-400">
                        <span>{ctrl.label}</span>
                        <span className="font-mono-tabular text-zinc-200">
                          {pose[ctrl.key as keyof MannequinPose]}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={ctrl.min}
                        max={ctrl.max}
                        value={Number(pose[ctrl.key as keyof MannequinPose])}
                        onChange={(e) =>
                          setPose((prev) => ({ ...prev, [ctrl.key]: Number(e.target.value) }))
                        }
                        className="w-full h-1.5 accent-blue-500"
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Studio Lighting */}
            <div className="space-y-2 pt-2 border-t border-zinc-800">
              <h3 className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>三點棚拍光源</span>
              </h3>
              <div>
                <div className="flex justify-between text-[11px] text-zinc-400">
                  <span>主光方位角</span>
                  <span className="font-mono-tabular">{lightAngle}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={lightAngle}
                  onChange={(e) => setLightAngle(Number(e.target.value))}
                  className="w-full h-1.5 accent-amber-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-zinc-400">
                  <span>主光強度</span>
                  <span className="font-mono-tabular">{lightIntensity.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={4}
                  step={0.1}
                  value={lightIntensity}
                  onChange={(e) => setLightIntensity(Number(e.target.value))}
                  className="w-full h-1.5 accent-amber-500"
                />
              </div>
            </div>

            {/* Output Actions */}
            <div className="pt-3 border-t border-zinc-800 space-y-2">
              <button
                type="button"
                onClick={handleExtractLineart}
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>一鍵萃取線稿匯入畫布</span>
              </button>
              <button
                type="button"
                onClick={handleImportShadedReference}
                className="w-full py-2 rounded-lg bg-[#27272A] hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>匯入光影石膏參考圖層</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
