import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, HelpCircle, Info, ToggleLeft, ToggleRight, Settings, Eye, EyeOff } from 'lucide-react';
import { MediumId, LightType, SimulationState } from '../types';
import { MEDIA_PRESETS, LIGHT_SOURCES } from '../constants';

interface SimulatorProps {
  state: SimulationState;
  onChange: (update: Partial<SimulationState>) => void;
  onTaskCheck?: (angle: number, med1: MediumId, med2: MediumId, light: LightType) => void;
}

export default function Simulator({ state, onChange, onTaskCheck }: SimulatorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 600, height: 450 });

  // Update canvas size reactively to fit parent container width
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width } = entry.contentRect;
        const finalWidth = Math.max(320, Math.min(width, 800));
        const finalHeight = Math.round(finalWidth * 0.72); // Golden ratio approach
        setCanvasSize({ width: finalWidth, height: finalHeight });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const medium1Obj = MEDIA_PRESETS.find(m => m.id === state.medium1) || MEDIA_PRESETS[0];
  const medium2Obj = MEDIA_PRESETS.find(m => m.id === state.medium2) || MEDIA_PRESETS[1];

  const n1 = state.medium1 === 'custom' ? state.customIndex1 : medium1Obj.index;
  const n2 = state.medium2 === 'custom' ? state.customIndex2 : medium2Obj.index;

  const currentLight = LIGHT_SOURCES.find(l => l.type === state.lightType) || LIGHT_SOURCES[0];

  // Dispersive coefficient B (Cauchy formula parameter)
  const getDispersionCoeff = (id: MediumId): number => {
    switch (id) {
      case 'air': return 0.000;
      case 'water': return 0.003;
      case 'glass': return 0.010;
      case 'diamond': return 0.025;
      case 'custom': return 0.012;
      default: return 0.005;
    }
  };

  const B1 = getDispersionCoeff(state.medium1);
  const B2 = getDispersionCoeff(state.medium2);

  // Fresnel equations for unpolarized light intensity splits
  const calculateFresnel = (theta1Deg: number, index1: number, index2: number) => {
    const theta1 = (theta1Deg * Math.PI) / 180;
    if (theta1Deg < 0.01) {
      const R_zero = Math.pow((index1 - index2) / (index1 + index2), 2);
      return { reflection: R_zero, transmission: 1 - R_zero, isTotalInternal: false };
    }

    const sinTheta2 = (index1 / index2) * Math.sin(theta1);
    if (sinTheta2 > 1.0) {
      // Total Internal Reflection
      return { reflection: 1.0, transmission: 0.0, isTotalInternal: true };
    }

    const theta2 = Math.asin(sinTheta2);
    const cosTheta1 = Math.cos(theta1);
    const cosTheta2 = Math.cos(theta2);

    // s-polarized reflection coefficient
    const r_s = (index1 * cosTheta1 - index2 * cosTheta2) / (index1 * cosTheta1 + index2 * cosTheta2);
    // p-polarized reflection coefficient
    const r_p = (index2 * cosTheta1 - index1 * cosTheta2) / (index2 * cosTheta1 + index1 * cosTheta2);

    const R_s = r_s * r_s;
    const R_p = r_p * r_p;
    const R_avg = (R_s + R_p) / 2;

    return {
      reflection: R_avg,
      transmission: 1.0 - R_avg,
      isTotalInternal: false,
      theta2Deg: (theta2 * 180) / Math.PI
    };
  };

  // Convert mouse coordinates on canvas to incident angle
  const handleCanvasInteraction = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const xc = canvasSize.width / 2;
    const yc = canvasSize.height / 2;

    const dx = x - xc;
    const dy = yc - y; // vertical inversion: top of canvas is low y

    // Light source restriction: only top-left region (standard physics representation)
    // dy > 0 represents the upper medium
    if (dy > 0) {
      let angleRad = Math.atan2(-dx, dy); // angle from vertical
      let angleDeg = (angleRad * 180) / Math.PI;

      // Bound angle between 0 and 89.9
      if (angleDeg < 0) {
        angleDeg = 0;
      } else if (angleDeg > 89.9) {
        angleDeg = 89.9;
      }
      onChange({ incidentAngle: parseFloat(angleDeg.toFixed(1)) });
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    handleCanvasInteraction(e.clientX, e.clientY);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    handleCanvasInteraction(e.clientX, e.clientY);
  };

  useEffect(() => {
    const handleMouseUpGlobal = () => {
      setIsDragging(false);
    };
    window.addEventListener('mouseup', handleMouseUpGlobal);
    return () => window.removeEventListener('mouseup', handleMouseUpGlobal);
  }, []);

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    if (e.touches.length > 0) {
      handleCanvasInteraction(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    if (e.touches.length > 0) {
      handleCanvasInteraction(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  // Draw simulation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Device Pixel Ratio for High DPI sharp rendering
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

    // Draw parameters
    const w = canvasSize.width;
    const h = canvasSize.height;
    const xc = w / 2;
    const yc = h / 2;
    const radius = Math.min(w, h) * 0.42;

    // 1. Clear Canvas of all physical pixels
    ctx.clearRect(0, 0, w * dpr, h * dpr);

    ctx.save();
    ctx.scale(dpr, dpr);

    // 2. Draw Medium 1 Background (Top Half)
    ctx.fillStyle = medium1Obj.color;
    ctx.fillRect(0, 0, w, yc);

    // 3. Draw Medium 2 Background (Bottom Half)
    ctx.fillStyle = medium2Obj.color;
    ctx.fillRect(0, yc, w, h - yc);

    // 4. Draw Medium separator line
    ctx.strokeStyle = 'rgba(74, 85, 104, 0.4)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, yc);
    ctx.lineTo(w, yc);
    ctx.stroke();

    // 5. Draw Protractor Overlay if enabled
    if (state.showProtractor) {
      // Semi-transparent circle background
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(xc, yc, radius, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();

      // Outer rim ticks and degrees
      ctx.font = 'bold 12px "Battambang", "Khmer OS Battambang", "JetBrains Mono", monospace';
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let angle = 0; angle <= 360; angle += 10) {
        const rad = (angle * Math.PI) / 180;
        const outerX = xc + radius * Math.cos(rad);
        const outerY = yc + radius * Math.sin(rad);

        let tickLen = 6;
        if (angle % 30 === 0) tickLen = 12;
        if (angle % 90 === 0) tickLen = 16;

        const innerX = xc + (radius - tickLen) * Math.cos(rad);
        const innerY = yc + (radius - tickLen) * Math.sin(rad);

        ctx.strokeStyle = angle % 90 === 0 ? 'rgba(30, 41, 59, 0.6)' : 'rgba(100, 116, 139, 0.4)';
        ctx.lineWidth = angle % 90 === 0 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(outerX, outerY);
        ctx.lineTo(innerX, innerY);
        ctx.stroke();

        // Label special angles (measured in Physics relative to vertical Normal)
        // Redraw degrees matching Physics standard
        if (angle % 30 === 0 && angle !== 360) {
          let physicsLabel = '';
          if (angle <= 90) {
            physicsLabel = `${90 - angle}°`; // top-right
          } else if (angle <= 180) {
            physicsLabel = `${angle - 90}°`; // bottom-right
          } else if (angle <= 270) {
            physicsLabel = `${270 - angle}°`; // bottom-left
          } else {
            physicsLabel = `${angle - 270}°`; // top-left
          }

          const labelX = xc + (radius - 24) * Math.cos(rad);
          const labelY = yc + (radius - 24) * Math.sin(rad);
          ctx.fillText(physicsLabel, labelX, labelY);
        }
      }

      // Small helper ticks every 2 degrees
      for (let angle = 0; angle <= 360; angle += 2) {
        if (angle % 10 === 0) continue;
        const rad = (angle * Math.PI) / 180;
        const outerX = xc + radius * Math.cos(rad);
        const outerY = yc + radius * Math.sin(rad);
        const innerX = xc + (radius - 4) * Math.cos(rad);
        const innerY = yc + (radius - 4) * Math.sin(rad);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(outerX, outerY);
        ctx.lineTo(innerX, innerY);
        ctx.stroke();
      }
    }

    // 6. Draw Normal Line (បន្ទាត់ណរម៉ាល់)
    if (state.showNormal) {
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = '#EF4444'; // Red dash line for Normal
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(xc, 15);
      ctx.lineTo(xc, h - 15);
      ctx.stroke();
      ctx.setLineDash([]); // clear dash

      // Label standard 'N' for Normal
      ctx.fillStyle = '#EF4444';
      ctx.font = 'bold 13px "Battambang", "Khmer OS Battambang", sans-serif';
      ctx.fillText('N (ណរម៉ាល់)', xc - 35, 20);
      ctx.fillText('N\'', xc - 12, h - 15);
    }

    // ----------------------------------------------------
    // Ray Tracing calculations
    // ----------------------------------------------------
    const theta1Deg = state.incidentAngle;
    const theta1Rad = (theta1Deg * Math.PI) / 180;

    // A. Draw Light Source (Laser Housing) on top-left
    const sourceLen = radius * 0.95;
    const sourceX = xc - sourceLen * Math.sin(theta1Rad);
    const sourceY = yc - sourceLen * Math.cos(theta1Rad);

    // Draw Laser Housing Body
    ctx.save();
    ctx.translate(sourceX, sourceY);
    ctx.rotate(theta1Rad); // rotational alignment to point towards xc, yc

    // draw laser nozzle
    const grad = ctx.createLinearGradient(-12, -25, 12, 10);
    grad.addColorStop(0, '#475569');
    grad.addColorStop(0.5, '#94A3B8');
    grad.addColorStop(1, '#334155');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(-6, -20, 12, 28, 2);
    ctx.fill();

    // laser collar (accent ring matching the wavelength)
    ctx.fillStyle = state.lightType === 'white' ? '#FFFFFF' : currentLight.colorHex;
    ctx.fillRect(-7, -4, 14, 4);

    // main laser body tube
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-8, -44, 16, 24, 3);
    ctx.fill();

    // chrome end cap
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.arc(0, -44, 5, Math.PI, 2 * Math.PI);
    ctx.fill();

    ctx.restore();

    // B. Incident Ray (កាំពន្លឺចោល)
    // Draw thick laser beam from nozzle directly to interface center
    ctx.save();
    if (state.lightType === 'white') {
      // White light combines all colors
      // Gradient glow
      ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    } else {
      ctx.shadowColor = currentLight.colorHex;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = currentLight.colorHex;
    }
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(sourceX, sourceY);
    ctx.lineTo(xc, yc);
    ctx.stroke();
    ctx.restore();

    // C. Reflection & Refraction calculations
    // White light involves dispersion!
    if (state.lightType === 'white') {
      const fresnelCenter = calculateFresnel(theta1Deg, n1, n2);
      const refIntensity = fresnelCenter.reflection;

      // Draw Reflected Ray (White light reflects without dispersion, color remains white)
      if (state.showReflectedRay !== false) {
        ctx.save();
        ctx.strokeStyle = '#FFFFFF';
        ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2.2 + 2.5 * refIntensity; // bolder line width
        ctx.globalAlpha = Math.max(0.35, refIntensity); // clearer visibility

        if (refIntensity > 0.005) {
          ctx.beginPath();
          ctx.moveTo(xc, yc);
          const refX = xc + sourceLen * Math.sin(theta1Rad);
          const refY = yc - sourceLen * Math.cos(theta1Rad);
          ctx.lineTo(refX, refY);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw Refracted Rays
      // If we are in White Light Mode, we break the ray into 7 rainbow wavelengths
      // Wavelength dispersion mapping (nm -> hex color, offset of refractive index)
      const rainbowWaves = [
        { name: 'Violet', wave: 405, color: '#A855F7', weight: 0.12 },
        { name: 'Blue', wave: 450, color: '#3B82F6', weight: 0.14 },
        { name: 'Cyan', wave: 490, color: '#06B6D4', weight: 0.14 },
        { name: 'Green', wave: 530, color: '#10B981', weight: 0.15 },
        { name: 'Yellow', wave: 580, color: '#EAB308', weight: 0.15 },
        { name: 'Orange', wave: 600, color: '#F97316', weight: 0.15 },
        { name: 'Red', wave: 650, color: '#EF4444', weight: 0.15 }
      ];

      let anyRefacted = false;
      let averageRefractedAngle = 0;

      if (state.showRefractedRay !== false) {
        rainbowWaves.forEach(({ wave, color }) => {
          // Calculate tailored refractive indexes for Medium 1 and 2 at this wavelength
          const lambdaMicrons = wave / 1000;
          const refDiff = (1 / Math.pow(lambdaMicrons, 2)) - (1 / Math.pow(0.55, 2));
          const customN1 = Math.max(1.0, n1 + B1 * refDiff);
          const customN2 = Math.max(1.0, n2 + B2 * refDiff);

          const localFresnel = calculateFresnel(theta1Deg, customN1, customN2);

          if (!localFresnel.isTotalInternal && localFresnel.theta2Deg !== undefined) {
            anyRefacted = true;
            const theta2Rad = (localFresnel.theta2Deg * Math.PI) / 180;
            averageRefractedAngle = localFresnel.theta2Deg; // capture

            const refrX = xc + sourceLen * Math.sin(theta2Rad);
            const refrY = yc + sourceLen * Math.cos(theta2Rad);

            ctx.save();
            ctx.strokeStyle = color;
            // Opacity of refracted color stems from Fresnel transmission
            ctx.globalAlpha = localFresnel.transmission * 0.95;
            ctx.shadowBlur = 3;
            ctx.shadowColor = color;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(xc, yc);
            ctx.lineTo(refrX, refrY);
            ctx.stroke();
            ctx.restore();
          }
        });
      }

      // Show Text Labels for Refraction Angle
      if (state.showValues) {
        ctx.save();
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 14px "Battambang", sans-serif';
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.textAlign = 'left';

        // Incident Angle i
        ctx.strokeText(`មុំចាំងប៉ះ i = ${theta1Deg}°`, xc - 130, yc - 90);
        ctx.fillText(`មុំចាំងប៉ះ i = ${theta1Deg}°`, xc - 130, yc - 90);

        // Reflection Intensity & Angle
        if (state.showReflectedRay !== false && refIntensity > 0.01) {
          ctx.strokeText(`មុំចាំងផ្លាត r = ${theta1Deg}° (កម្លាំង: ${Math.round(refIntensity * 100)}%)`, xc + 35, yc - 90);
          ctx.fillText(`មុំចាំងផ្លាត r = ${theta1Deg}° (កម្លាំង: ${Math.round(refIntensity * 100)}%)`, xc + 35, yc - 90);
        }

        // Refracted Angle
        if (state.showRefractedRay !== false) {
          if (anyRefacted) {
            ctx.strokeText(`មុំចាំងបែរ r' ≈ ${averageRefractedAngle.toFixed(1)}° (បំបែកពណ៌)`, xc + 40, yc + 90);
            ctx.fillText(`មុំចាំងបែរ r' ≈ ${averageRefractedAngle.toFixed(1)}° (បំបែកពណ៌)`, xc + 40, yc + 90);
          } else {
            ctx.fillStyle = '#DC2626';
            ctx.font = 'bold 14px "Battambang", sans-serif';
            ctx.strokeText('ចំណាំងផ្លាតត្រឡប់ស្រុង (TIR 100%)', xc + 35, yc + 75);
            ctx.fillText('ចំណាំងផ្លាតត្រឡប់ស្រុង (TIR 100%)', xc + 35, yc + 75);
          }
        }
        ctx.restore();
      }

    } else {
      // ----------------------------------------------------
      // Monochromatic Light Mode (ឡាស៊ែរ ពណ៌ក្រហម/បៃតង/ខៀវ)
      // ----------------------------------------------------
      const fresnel = calculateFresnel(theta1Deg, n1, n2);

      // 1. Draw Reflected Ray
      const refIntensity = fresnel.reflection;
      if (state.showReflectedRay !== false && refIntensity > 0.005) {
        const refTheta1Rad = (theta1Deg * Math.PI) / 180;
        const refX = xc + sourceLen * Math.sin(refTheta1Rad);
        const refY = yc - sourceLen * Math.cos(refTheta1Rad);

        ctx.save();
        ctx.strokeStyle = currentLight.colorHex;
        // Map reflected brightness directly to calculated intensity ( Fresnel percentage )
        ctx.shadowBlur = 8;
        ctx.shadowColor = currentLight.colorHex;
        ctx.lineWidth = 2.2 + 2.5 * refIntensity; // bolder line width
        ctx.globalAlpha = Math.max(0.35, refIntensity); // clearer visibility
        ctx.beginPath();
        ctx.moveTo(xc, yc);
        ctx.lineTo(refX, refY);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Draw Refracted Ray
      if (state.showRefractedRay !== false && !fresnel.isTotalInternal && fresnel.theta2Deg !== undefined) {
        const refTheta2Rad = (fresnel.theta2Deg * Math.PI) / 180;
        const refrX = xc + sourceLen * Math.sin(refTheta2Rad);
        const refrY = yc + sourceLen * Math.cos(refTheta2Rad);

        ctx.save();
        ctx.strokeStyle = currentLight.colorHex;
        ctx.shadowBlur = 6;
        ctx.shadowColor = currentLight.colorHex;
        ctx.lineWidth = 1.5 + 2.0 * fresnel.transmission;
        ctx.globalAlpha = fresnel.transmission;
        ctx.beginPath();
        ctx.moveTo(xc, yc);
        ctx.lineTo(refrX, refrY);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Labels and Text Info
      if (state.showValues) {
        ctx.save();
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 14px "Battambang", sans-serif';
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;

        // Draw incident arc θ1
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(xc, yc, 35, -Math.PI / 2 - theta1Rad, -Math.PI / 2);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.strokeText(`i = ${theta1Deg}°`, xc - 28 - theta1Deg * 0.15, yc - 44);
        ctx.fillText(`i = ${theta1Deg}°`, xc - 28 - theta1Deg * 0.15, yc - 44);

        // Draw reflection arc r
        if (state.showReflectedRay !== false && refIntensity > 0.02) {
          ctx.strokeStyle = 'rgba(71, 85, 105, 0.6)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(xc, yc, 35, -Math.PI / 2, -Math.PI / 2 + theta1Rad);
          ctx.stroke();

          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 4;
          ctx.strokeText(`r = ${theta1Deg}°`, xc + 15 + theta1Deg * 0.15, yc - 44);
          ctx.fillText(`r = ${theta1Deg}°`, xc + 15 + theta1Deg * 0.15, yc - 44);
        }

        // Draw refracted arc r'
        if (state.showRefractedRay !== false && !fresnel.isTotalInternal && fresnel.theta2Deg !== undefined) {
          const r2Rad = (fresnel.theta2Deg * Math.PI) / 180;
          ctx.strokeStyle = 'rgba(71, 85, 105, 0.6)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(xc, yc, 35, Math.PI / 2 - r2Rad, Math.PI / 2);
          ctx.stroke();

          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 4;
          ctx.strokeText(`r' = ${fresnel.theta2Deg.toFixed(1)}°`, xc + 14 + fresnel.theta2Deg * 0.15, yc + 44);
          ctx.fillText(`r' = ${fresnel.theta2Deg.toFixed(1)}°`, xc + 14 + fresnel.theta2Deg * 0.15, yc + 44);
        }

        // Left Information Panel
        ctx.font = 'bold 13px "Battambang", sans-serif';
        ctx.fillStyle = '#0F172A';
        ctx.textAlign = 'left';
        
        ctx.strokeText(`មុំចាំងប៉ះ i: ${theta1Deg}°`, 15, yc - 25);
        ctx.fillText(`មុំចាំងប៉ះ i: ${theta1Deg}°`, 15, yc - 25);
        
        if (state.showReflectedRay !== false) {
          ctx.strokeText(`មុំចាំងផ្លាត r: ${theta1Deg}°`, 15, yc - 10);
          ctx.fillText(`មុំចាំងផ្លាត r: ${theta1Deg}°`, 15, yc - 10);
          
          ctx.strokeText(`កម្លាំងឆ្លុះ: ${Math.round(refIntensity * 100)}%`, 140, yc - 25);
          ctx.fillText(`កម្លាំងឆ្លុះ: ${Math.round(refIntensity * 100)}%`, 140, yc - 25);
        }
        
        if (state.showRefractedRay !== false) {
          ctx.strokeText(`កម្លាំងចម្លង: ${Math.round(fresnel.transmission * 100)}%`, 140, yc - 10);
          ctx.fillText(`កម្លាំងចម្លង: ${Math.round(fresnel.transmission * 100)}%`, 140, yc - 10);

          if (!fresnel.isTotalInternal && fresnel.theta2Deg !== undefined) {
            ctx.strokeText(`មុំចាំងបែរ r': ${fresnel.theta2Deg.toFixed(1)}°`, 15, yc + 20);
            ctx.fillText(`មុំចាំងបែរ r': ${fresnel.theta2Deg.toFixed(1)}°`, 15, yc + 20);
          } else {
            ctx.fillStyle = '#DC2626';
            ctx.font = 'bold 14px "Battambang", sans-serif';
            ctx.strokeText('ចំណាំងផ្លាតត្រឡប់ស្រុង (TIR 100%)', 15, yc + 20);
            ctx.fillText('ចំណាំងផ្លាតត្រឡប់ស្រុង (TIR 100%)', 15, yc + 20);
          }
        }
        ctx.restore();
      }
    }

    // G. Sparkling Point on Boundary
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = currentLight.colorHex;

    if (state.lightType === 'white') {
      ctx.shadowColor = '#FFFFFF';
    }
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(xc, yc, 4.5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();

    // Corner Information Labels
    ctx.save();
    ctx.font = 'bold 15px "Battambang", sans-serif';
    ctx.fillStyle = '#1E3A8A';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4.5;
    
    ctx.textAlign = 'left';
    ctx.strokeText(`មជ្ឈដ្ឋាន ១: ${medium1Obj.nameKh} (n₁ = ${n1.toFixed(2)})`, 15, 25);
    ctx.fillText(`មជ្ឈដ្ឋាន ១: ${medium1Obj.nameKh} (n₁ = ${n1.toFixed(2)})`, 15, 25);

    ctx.textAlign = 'right';
    ctx.strokeText(`មជ្ឈដ្ឋាន ២: ${medium2Obj.nameKh} (n₂ = ${n2.toFixed(2)})`, w - 15, h - 15);
    ctx.fillStyle = '#0F172A';
    ctx.fillText(`មជ្ឈដ្ឋាន ២: ${medium2Obj.nameKh} (n₂ = ${n2.toFixed(2)})`, w - 15, h - 15);
    ctx.restore();

    // Call Task Check Hook if available
    if (onTaskCheck) {
      const isTotalInt = calculateFresnel(theta1Deg, n1, n2).isTotalInternal;
      const isDisp = state.lightType === 'white';
      onTaskCheck(theta1Deg, state.medium1, state.medium2, state.lightType);
    }

    ctx.restore();
  }, [state, canvasSize, n1, n2, B1, B2]);

  // Handle fine increments of the angle
  const incrementAngle = (val: number) => {
    let nextAngle = Math.round((state.incidentAngle + val) * 10) / 10;
    if (nextAngle < 0) nextAngle = 0;
    if (nextAngle >= 90) nextAngle = 89.9;
    onChange({ incidentAngle: nextAngle });
  };

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* Simulation Screen Wrapper */}
      <div className="flex-1 flex flex-col items-center">
        <div 
          ref={containerRef} 
          className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col relative"
          id="physics_sim_container"
        >
          {/* Header Bar */}
          <div className="bg-slate-50 border-b border-slate-100 py-3 px-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-sm font-semibold text-slate-700 font-sans">បន្ទប់ពិសោធន៍រូបវិទ្យា (Physics Lab)</span>
            </div>
            
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono">
              <Info className="w-3.5 h-3.5 text-slate-400" />
              <span>អូសលើឧបករណ៍បាញ់ឡាស៊ែរ ឬចុចខាងក្រោមដើម្បីបង្វិល</span>
            </div>
          </div>

          {/* Core Interactive Canvas */}
          <div className="relative overflow-hidden cursor-crosshair">
            <canvas
              ref={canvasRef}
              width={canvasSize.width * (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1)}
              height={canvasSize.height * (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1)}
              style={{
                width: `${canvasSize.width}px`,
                height: `${canvasSize.height}px`
              }}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              className="block bg-slate-900 transition-colors duration-200"
              id="physics_sim_canvas"
            />

            {/* Quick interactive angle indicator */}
            <div className="absolute top-4 right-4 bg-slate-900/80 backdrop-blur-sm text-white px-2.5 py-1.5 rounded-lg border border-slate-700/50 flex flex-col font-mono text-center">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">មុំចាំងប៉ះ (Angle i)</span>
              <span className="text-sm font-bold text-emerald-400">{state.incidentAngle}°</span>
            </div>

            {/* Total internal reflection indicator splash */}
            {(() => {
              const checkF = calculateFresnel(state.incidentAngle, n1, n2);
              if (checkF.isTotalInternal) {
                return (
                  <div className="absolute bottom-4 left-4 bg-red-950/90 border border-red-800/80 text-red-200 text-[11px] px-3 py-1.5 rounded-lg backdrop-blur-sm shadow animate-bounce">
                     ⚠️ ចំណាំងផ្លាតត្រឡប់ស្រុង (Total Internal Reflection!)
                  </div>
                );
              }
              return null;
            })()}
          </div>

          {/* Quick angle adjustments below canvas */}
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-4">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">កែតម្រូវទិសមុំចាំងប៉ះ:</span>
              <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white shadow-sm">
                <button 
                  onClick={() => incrementAngle(-5)} 
                  className="px-2.5 py-1.5 text-xs text-slate-700 font-medium hover:bg-slate-100 transition border-r border-slate-100 active:bg-slate-200 h-9"
                  title="ថយចុះ 5°"
                  id="btn_dec_5"
                >
                  -5°
                </button>
                <button 
                  onClick={() => incrementAngle(-1)} 
                  className="px-2.5 py-1.5 text-xs text-slate-700 font-medium hover:bg-slate-100 transition border-r border-slate-100 active:bg-slate-200 h-9"
                  title="ថយចុះ 1°"
                  id="btn_dec_1"
                >
                  -1°
                </button>
                
                <input
                  type="number"
                  min="0"
                  max="89.9"
                  step="0.1"
                  value={state.incidentAngle}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!isNaN(val)) {
                      onChange({ incidentAngle: Math.min(180, val) });
                    }
                  }}
                  onBlur={(e) => {
                    const val = parseFloat(e.target.value);
                    const clamped = isNaN(val) ? 45 : Math.max(0, Math.min(89.9, val));
                    onChange({ incidentAngle: parseFloat(clamped.toFixed(1)) });
                  }}
                  className="w-16 text-center font-bold text-slate-800 font-mono bg-slate-50 border-none focus:outline-none focus:bg-white h-9 focus:ring-2 focus:ring-indigo-550"
                />

                <button 
                  onClick={() => incrementAngle(1)} 
                  className="px-2.5 py-1.5 text-xs text-slate-700 font-medium hover:bg-slate-100 transition border-l border-slate-100 active:bg-slate-200 h-9"
                  title="កើនឡើង 1°"
                  id="btn_inc_1"
                >
                  +1°
                </button>
                <button 
                  onClick={() => incrementAngle(5)} 
                  className="px-2.5 py-1.5 text-xs text-slate-700 font-medium hover:bg-slate-100 transition border-l border-slate-100 active:bg-slate-200 h-9"
                  title="កើនឡើង 5°"
                  id="btn_inc_5"
                >
                  +5°
                </button>
              </div>
            </div>

            <div className="w-full flex-1">
              <input
                type="range"
                min="0"
                max="89.9"
                step="0.1"
                value={state.incidentAngle}
                onChange={(e) => onChange({ incidentAngle: parseFloat(parseFloat(e.target.value).toFixed(1)) })}
                className="w-full accent-indigo-600 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                id="range_incident_angle"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Control Configuration Panel */}
      <div className="w-full lg:w-[350px] shrink-0 flex flex-col gap-5">
        
        {/* Material 1 Control Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm" id="card_medium_1">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center justify-between mb-3">
            <span>មជ្ឈដ្ឋានទី ១ (ខាងលើ)</span>
            <span className="text-[10px] bg-slate-100 text-slate-700 font-mono px-2 py-0.5 rounded-full font-bold">Medium 1</span>
          </h3>
          
          <div className="mb-3">
            <select
              value={state.medium1}
              onChange={(e) => onChange({ medium1: e.target.value as MediumId })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none transition cursor-pointer"
              id="select_medium_1"
            >
              {MEDIA_PRESETS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nameKh}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div className="flex justify-between items-center text-xs mb-1.5">
              <span className="text-slate-600 font-medium">សន្ទស្សន៍ចំណាំងផ្លាត (n₁):</span>
              {state.medium1 === 'custom' ? (
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="1.00"
                    max="3.00"
                    step="0.01"
                    value={state.customIndex1}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!isNaN(val)) {
                        onChange({ customIndex1: Math.min(5.00, val) });
                      }
                    }}
                    onBlur={(e) => {
                      const val = parseFloat(e.target.value);
                      const clamped = isNaN(val) ? 1.50 : Math.max(1.00, Math.min(3.00, val));
                      onChange({ customIndex1: parseFloat(clamped.toFixed(2)) });
                    }}
                    className="w-[70px] text-center font-black text-indigo-900 font-mono bg-indigo-50 border border-indigo-200 rounded px-1.5 py-0.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              ) : (
                <span className="font-bold text-indigo-700 font-mono bg-indigo-50 px-2 py-0.5 rounded text-[13px]">
                  {n1.toFixed(2)}
                </span>
              )}
            </div>

            {state.medium1 === 'custom' ? (
              <input
                type="range"
                min="1.00"
                max="3.00"
                step="0.01"
                value={state.customIndex1}
                onChange={(e) => onChange({ customIndex1: parseFloat(e.target.value) })}
                className="w-full accent-indigo-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer my-2"
                id="slider_index_1"
              />
            ) : (
              <p className="text-[11px] text-slate-500 leading-relaxed font-sans mt-1">
                {medium1Obj.descriptionKh}
              </p>
            )}
          </div>
        </div>

        {/* Material 2 Control Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm" id="card_medium_2">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center justify-between mb-3">
            <span>មជ្ឈដ្ឋានទី ២ (ខាងក្រោម)</span>
            <span className="text-[10px] bg-slate-100 text-slate-700 font-mono px-2 py-0.5 rounded-full font-bold">Medium 2</span>
          </h3>
          
          <div className="mb-3">
            <select
              value={state.medium2}
              onChange={(e) => onChange({ medium2: e.target.value as MediumId })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none transition cursor-pointer"
              id="select_medium_2"
            >
              {MEDIA_PRESETS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nameKh}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div className="flex justify-between items-center text-xs mb-1.5">
              <span className="text-slate-600 font-medium">សន្ទស្សន៍ចំណាំងផ្លាត (n₂):</span>
              {state.medium2 === 'custom' ? (
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="1.00"
                    max="3.00"
                    step="0.01"
                    value={state.customIndex2}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      if (!isNaN(val)) {
                        onChange({ customIndex2: Math.min(5.00, val) });
                      }
                    }}
                    onBlur={(e) => {
                      const val = parseFloat(e.target.value);
                      const clamped = isNaN(val) ? 1.50 : Math.max(1.00, Math.min(3.00, val));
                      onChange({ customIndex2: parseFloat(clamped.toFixed(2)) });
                    }}
                    className="w-[70px] text-center font-black text-indigo-900 font-mono bg-indigo-50 border border-indigo-200 rounded px-1.5 py-0.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              ) : (
                <span className="font-bold text-indigo-700 font-mono bg-indigo-50 px-2 py-0.5 rounded text-[13px]">
                  {n2.toFixed(2)}
                </span>
              )}
            </div>

            {state.medium2 === 'custom' ? (
              <input
                type="range"
                min="1.00"
                max="3.00"
                step="0.01"
                value={state.customIndex2}
                onChange={(e) => onChange({ customIndex2: parseFloat(e.target.value) })}
                className="w-full accent-indigo-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer my-2"
                id="slider_index_2"
              />
            ) : (
              <p className="text-[11px] text-slate-500 leading-relaxed font-sans mt-1">
                {medium2Obj.descriptionKh}
              </p>
            )}
          </div>
        </div>

        {/* Light Wavelength / Source Selector */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm" id="card_light_source">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
            ឧបករណ៍បាញ់ពន្លឺឡាស៊ែរ (Laser Beam Source)
          </h3>
          
          <div className="flex flex-col gap-2">
            {LIGHT_SOURCES.map((src) => {
              const isSelected = state.lightType === src.type;
              return (
                <button
                  key={src.type}
                  onClick={() => onChange({ lightType: src.type })}
                  className={`w-full py-2 px-3 rounded-xl border flex items-center justify-between transition active:scale-98 ${
                    isSelected 
                      ? 'border-indigo-600 bg-indigo-50/50 shadow-inner' 
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                  id={`btn_light_${src.type}`}
                >
                  <div className="flex items-center gap-2.5">
                    {/* Color dot */}
                    {src.type === 'white' ? (
                      <span className="w-4 h-4 rounded-full border border-slate-300 shadow bg-white flex items-center justify-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-100"></span>
                      </span>
                    ) : (
                      <span className="w-4 h-4 rounded-full border shadow-sm" style={{ backgroundColor: src.colorHex, borderColor: 'rgba(0,0,0,0.1)' }}></span>
                    )}
                    <span className="text-xs font-semibold text-slate-700">{src.nameKh}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {src.type === 'white' ? 'Spectrum' : `${src.wavelength} nm`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Screen Options Toggles */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm" id="card_sim_options">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
            ជម្រើសរូបតំណាងនៅលើអេក្រង់ (Display)
          </h3>

          <div className="flex flex-col gap-2.5 text-xs">
            {/* Toggle Normal Line */}
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-800 font-black text-[13px] font-sans">បន្ទាត់កែងណរម៉ាល់ (Normal Line)</span>
              <button
                onClick={() => onChange({ showNormal: !state.showNormal })}
                className="text-indigo-600 hover:text-indigo-800 transition"
                id="toggle_normal_line"
              >
                {state.showNormal ? (
                  <ToggleRight className="w-10 h-6 stroke-[1.5]" />
                ) : (
                  <ToggleLeft className="w-10 h-6 stroke-[1.5] text-slate-300" />
                )}
              </button>
            </div>

            {/* Toggle Protractor */}
            <div className="flex items-center justify-between py-1.5 border-t border-slate-100">
              <span className="text-slate-800 font-black text-[13px] font-sans">ឌីស្កូវាស់មុំ (Protractor Disk)</span>
              <button
                onClick={() => onChange({ showProtractor: !state.showProtractor })}
                className="text-indigo-600 hover:text-indigo-800 transition"
                id="toggle_protractor"
              >
                {state.showProtractor ? (
                  <ToggleRight className="w-10 h-6 stroke-[1.5]" />
                ) : (
                  <ToggleLeft className="w-10 h-6 stroke-[1.5] text-slate-300" />
                )}
              </button>
            </div>

            {/* Toggle Ray Values */}
            <div className="flex items-center justify-between py-1.5 border-t border-slate-100">
              <span className="text-slate-800 font-black text-[13px] font-sans">ព័ត៌មានមុំ និងអាំងតង់ស៊ីតេ</span>
              <button
                onClick={() => onChange({ showValues: !state.showValues })}
                className="text-indigo-600 hover:text-indigo-800 transition"
                id="toggle_ray_values"
              >
                {state.showValues ? (
                  <ToggleRight className="w-10 h-6 stroke-[1.5]" />
                ) : (
                  <ToggleLeft className="w-10 h-6 stroke-[1.5] text-slate-300" />
                )}
              </button>
            </div>

            {/* Toggle Reflected Ray */}
            <div className="flex items-center justify-between py-1.5 border-t border-slate-100">
              <span className="text-slate-800 font-black text-[13px] font-sans">កាំពន្លឺចាំងផ្លាត r (Reflected Ray)</span>
              <button
                onClick={() => onChange({ showReflectedRay: state.showReflectedRay !== false ? false : true })}
                className="text-indigo-600 hover:text-indigo-800 transition"
                id="toggle_reflected_ray"
              >
                {state.showReflectedRay !== false ? (
                  <ToggleRight className="w-10 h-6 stroke-[1.5]" />
                ) : (
                  <ToggleLeft className="w-10 h-6 stroke-[1.5] text-slate-300" />
                )}
              </button>
            </div>

            {/* Toggle Refracted Ray */}
            <div className="flex items-center justify-between py-1.5 border-t border-slate-100">
              <span className="text-slate-800 font-black text-[13px] font-sans">កាំពន្លឺចាំងបែរ r' (Refracted Ray)</span>
              <button
                onClick={() => onChange({ showRefractedRay: state.showRefractedRay !== false ? false : true })}
                className="text-indigo-600 hover:text-indigo-800 transition"
                id="toggle_refracted_ray"
              >
                {state.showRefractedRay !== false ? (
                  <ToggleRight className="w-10 h-6 stroke-[1.5]" />
                ) : (
                  <ToggleLeft className="w-10 h-6 stroke-[1.5] text-slate-300" />
                )}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
