import React, { useRef, useEffect, useState } from 'react';
import { 
  Compass, 
  HelpCircle, 
  Info, 
  Sliders, 
  ToggleLeft, 
  ToggleRight, 
  Eye, 
  EyeOff, 
  BookOpen, 
  ArrowRight,
  Sparkles
} from 'lucide-react';

type MirrorMode = 'plane' | 'concave' | 'convex';

interface MirrorsSimulatorState {
  mode: MirrorMode;
  d: number;      // Object distance (cm)
  h: number;      // Object height (cm)
  f: number;      // Focal length (cm)
  showRays: boolean;
  showLabels: boolean;
  showFormulas: boolean;
  draggedElement: 'object' | 'focus' | null;
}

export default function MirrorsSimulator() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // State
  const [state, setState] = useState<MirrorsSimulatorState>({
    mode: 'concave',
    d: 140,
    h: 60,
    f: 80, // Concave initially
    showRays: true,
    showLabels: true,
    showFormulas: true,
    draggedElement: null
  });

  const [canvasSize, setCanvasSize] = useState({ width: 600, height: 420 });

  // Update canvas size dynamically
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width } = entry.contentRect;
        const finalWidth = Math.max(325, Math.min(width, 760));
        const finalHeight = Math.round(finalWidth * 0.65);
        setCanvasSize({ width: finalWidth, height: finalHeight });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Update focal length when switching modes to provide intuitive default
  const handleModeChange = (newMode: MirrorMode) => {
    if (newMode === 'plane') {
      setState(prev => ({
        ...prev,
        mode: newMode,
        d: 120,
        h: 55
      }));
    } else if (newMode === 'concave') {
      setState(prev => ({
        ...prev,
        mode: newMode,
        d: 140,
        h: 60,
        f: Math.abs(prev.f) > 0 ? Math.abs(prev.f) : 80
      }));
    } else if (newMode === 'convex') {
      setState(prev => ({
        ...prev,
        mode: newMode,
        d: 130,
        h: 60,
        f: -Math.abs(prev.f) > 0 ? -Math.abs(prev.f) : -80
      }));
    }
  };

  // Calculations
  const d = state.d;
  const h = state.h;
  const f = state.mode === 'plane' ? Infinity : state.mode === 'convex' ? -Math.abs(state.f) : Math.abs(state.f);

  // Calculate image distance d' and height h'
  let dPrime = 0;
  let M = 0; // Magnification
  let hPrime = 0;
  let isInfinite = false;

  if (state.mode === 'plane') {
    dPrime = -d;
    M = 1;
    hPrime = h;
  } else {
    // Spherical Mirror Formula: 1/f = 1/d + 1/d' => d' = (d * f) / (d - f)
    if (Math.abs(d - f) < 1.0) {
      isInfinite = true;
      dPrime = Infinity;
      M = Infinity;
      hPrime = Infinity;
    } else {
      dPrime = (d * f) / (d - f);
      M = -dPrime / d;
      hPrime = M * h;
    }
  }

  // Draw simulation function
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvasSize.width;
    const h_canvas = canvasSize.height;
    
    // Clear canvas
    ctx.clearRect(0, 0, w, h_canvas);

    // Draw background grid (soft, light theme)
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 1;
    const gridSize = 20;
    for (let x = 0; x < w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h_canvas);
      ctx.stroke();
    }
    for (let y = 0; y < h_canvas; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Mirror center or intersection plane
    // We position the mirror at xc = w - 160 for spherical, xc = w/2 for plane to look elegant
    const xc = state.mode === 'plane' ? w / 2 : w - 180;
    const yc = h_canvas / 2;

    // Scale calculations to fit nicely within canvas
    // 1 cm = scaled pixels
    const scale = state.mode === 'plane' ? 1.2 : 1.3;

    // Draw principal optical axis for spherical mirrors
    if (state.mode !== 'plane') {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(30, yc);
      ctx.lineTo(w - 30, yc);
      ctx.stroke();
      ctx.setLineDash([]); // Reset
      
      // Label principal axis
      ctx.fillStyle = '#64748B';
      ctx.font = '500 11px "Battambang", sans-serif';
      ctx.fillText('អ័ក្សអុបទិកចម្បង (Principal Axis)', 35, yc - 10);
    } else {
      // Small horizontal line representing the tabletop
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(40, yc + 100);
      ctx.lineTo(w - 40, yc + 100);
      ctx.stroke();

      // Label table
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 11px "Battambang", sans-serif';
      ctx.fillText('តុពិសោធន៍ (Tabletop Plane)', 55, yc + 118);
    }

    // Draw tree object
    const drawTree = (xPos: number, yPos: number, sizeH: number, isVirtual = false) => {
      ctx.save();
      if (isVirtual) {
        ctx.globalAlpha = 0.55;
        ctx.setLineDash([2, 2]);
      }

      const stemW = Math.max(6, Math.abs(sizeH) * 0.12);
      const stemH = sizeH * 0.3;
      const leafH = sizeH * 0.7;

      // Stem
      ctx.fillStyle = isVirtual ? '#A78BFA' : '#8B5CF6'; // purple stem
      ctx.fillRect(xPos - stemW / 2, yPos, stemW, -stemH);

      // Leaves (3 overlapping triangles)
      ctx.fillStyle = isVirtual ? '#86EFAC' : '#10B981'; // green tree
      const drawTriangle = (bottomY: number, width: number, height: number) => {
        ctx.beginPath();
        ctx.moveTo(xPos, bottomY - height);
        ctx.lineTo(xPos - width / 2, bottomY);
        ctx.lineTo(xPos + width / 2, bottomY);
        ctx.closePath();
        ctx.fill();
        if (isVirtual) {
          ctx.strokeStyle = '#059669';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      };

      const baseWidth = Math.abs(sizeH) * 0.6;
      drawTriangle(yPos - stemH, baseWidth, leafH * 0.45);
      drawTriangle(yPos - stemH - leafH * 0.25, baseWidth * 0.8, leafH * 0.45);
      drawTriangle(yPos - stemH - leafH * 0.5, baseWidth * 0.6, leafH * 0.45);

      ctx.restore();
    };

    // Helper to draw a glowing dot
    const drawPoint = (x: number, y: number, label: string, color: string, active = false) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, active ? 7 : 5, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (state.showLabels) {
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 13.5px "Battambang", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4.5;
        // Draw outline stroke first for absolute legibility
        ctx.strokeText(label, x, y - 13);
        ctx.fillText(label, x, y - 13);
      }
      ctx.restore();
    };

    // Helper to draw arrow
    const drawRayArrow = (fromX: number, fromY: number, toX: number, toY: number, color: string, isDashed = false) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      if (isDashed) {
        ctx.setLineDash([3, 3]);
      }
      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(toX, toY);
      ctx.stroke();

      // Middle arrow head
      const midX = (fromX + toX) / 2;
      const midY = (fromY + toY) / 2;
      const angle = Math.atan2(toY - fromY, toX - fromX);
      ctx.fillStyle = color;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(midX - 8 * Math.cos(angle - Math.PI / 6), midY - 8 * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(midX - 8 * Math.cos(angle + Math.PI / 6), midY - 8 * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // ==========================================
    // 1. PLANE MIRROR ART & SIMULATION
    // ==========================================
    if (state.mode === 'plane') {
      // Draw Tabletop & mirror stand or mount
      ctx.fillStyle = '#64748B'; // slate gray bracket mount
      ctx.fillRect(xc - 6, yc - 128, 12, 10);
      ctx.fillRect(xc - 6, yc + 118, 12, 10);

      // Glass bevel/shining/depth representation
      // We'll draw the mirror with 3D glass borders
      ctx.save();
      // Plate of glass border (beveled look)
      const mirrorLeft = xc - 8;
      const mirrorRight = xc + 2;
      const mirrorTop = yc - 118;
      const mirrorBottom = yc + 118;
      
      // Draw glass base bevel
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(mirrorLeft - 2, mirrorTop - 2, 14, mirrorBottom - mirrorTop + 4);
      
      // High-end 3D reflection gradient for the mirror face
      const gdFace = ctx.createLinearGradient(mirrorLeft, 0, mirrorRight, 0);
      gdFace.addColorStop(0, '#E0F2FE'); // light reflection sheen
      gdFace.addColorStop(0.3, '#BAE6FD');
      gdFace.addColorStop(0.6, '#38BDF8');
      gdFace.addColorStop(1, '#0284C7');
      ctx.fillStyle = gdFace;
      ctx.fillRect(mirrorLeft, mirrorTop, 10, mirrorBottom - mirrorTop);

      // White shine lines to give realistic thickness and specularity
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mirrorLeft + 1, mirrorTop);
      ctx.lineTo(mirrorLeft + 1, mirrorBottom);
      ctx.stroke();

      // Back of mirror silvered surface protective layer and hatching
      ctx.fillStyle = '#475569';
      ctx.fillRect(mirrorRight, mirrorTop, 3, mirrorBottom - mirrorTop);

      // Diagonals representing silvering as in the reference image
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.5;
      for (let y = mirrorTop + 8; y < mirrorBottom; y += 12) {
        ctx.beginPath();
        ctx.moveTo(mirrorRight, y);
        ctx.lineTo(mirrorRight + 8, y + 6);
        ctx.stroke();
      }
      ctx.restore();

      // Bold and beautiful label "កញ្ចក់ប្លង់" next to the mirror
      ctx.save();
      ctx.fillStyle = '#1E3A8A';
      ctx.font = 'bold 15px "Battambang", sans-serif';
      ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
      ctx.shadowBlur = 4;
      ctx.textAlign = 'left';
      ctx.fillText('កញ្ចក់ប្លង់', xc + 25, yc - 80);
      ctx.restore();

      // Calculations for drawing
      const objX = xc - (d * scale);
      const objY = yc + 98; // tabletop-aligned
      const imgX = xc + (d * scale);
      const imgY = yc + 98;

      // Real hanging lamp
      const drawLamp = (xPos: number, yPos: number, isVirtual = false) => {
        ctx.save();
        if (isVirtual) {
          ctx.globalAlpha = 0.50;
        }

        // Pendant ceiling canopy rose
        ctx.fillStyle = isVirtual ? '#94A3B8' : '#78350F'; // bronze/golden rose
        ctx.beginPath();
        ctx.ellipse(xPos, yc - 120, 16, 6, 0, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#451A03';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Hanging braid twisted cord
        ctx.strokeStyle = '#27272A';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(xPos, yc - 120);
        ctx.lineTo(xPos, yPos - h * scale - 22);
        ctx.stroke();

        // Small fixture connector (socket/brass holder)
        ctx.fillStyle = '#D97706'; // copper/gold holder
        ctx.fillRect(xPos - 5, yPos - h * scale - 22, 10, 12);
        ctx.strokeRect(xPos - 5, yPos - h * scale - 22, 10, 12);

        // Weathered green flared bell lampshade (as in photograph)
        ctx.save();
        const shadeYTop = yPos - h * scale - 10;
        const shadeYBottom = yPos - h * scale + 10;
        const shadeWTop = 14;
        const shadeWBottom = 52;

        ctx.fillStyle = isVirtual ? '#8FA39E' : '#14532D'; // beautiful dark copper green shade
        ctx.strokeStyle = '#14532D';
        ctx.lineWidth = 1.5;

        // Path of the bell lampshade
        ctx.beginPath();
        ctx.moveTo(xPos - shadeWTop / 2, shadeYTop);
        ctx.lineTo(xPos + shadeWTop / 2, shadeYTop);
        ctx.lineTo(xPos + shadeWBottom / 2, shadeYBottom);
        // flared curve bottom
        ctx.bezierCurveTo(xPos + shadeWBottom / 2, shadeYBottom + 4, xPos - shadeWBottom / 2, shadeYBottom + 4, xPos - shadeWBottom / 2, shadeYBottom);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Glimmering bulb holder/neck inside shade
        ctx.fillStyle = '#FBBF24';
        ctx.fillRect(xPos - 3, shadeYBottom, 6, 2);

        // Pear-shaped filament bulb
        ctx.save();
        if (!isVirtual) {
          ctx.shadowColor = '#FBBF24';
          ctx.shadowBlur = 15;
        }
        ctx.fillStyle = isVirtual ? 'rgba(253, 244, 215, 0.7)' : 'rgba(254, 243, 199, 0.9)';
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.7)';
        ctx.lineWidth = 1;

        // Draw pear bulb contour
        const bulbY = shadeYBottom + 10;
        ctx.beginPath();
        ctx.arc(xPos, bulbY, 8, -Math.PI / 4, (5 * Math.PI) / 4);
        ctx.lineTo(xPos, shadeYBottom + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing filaments inside bulb
        ctx.strokeStyle = '#EA580C';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(xPos - 3, bulbY - 3);
        ctx.lineTo(xPos, bulbY + 4);
        ctx.lineTo(xPos + 3, bulbY - 3);
        ctx.stroke();

        ctx.restore();
        ctx.restore();
      };

      // Draw original lamp
      drawLamp(objX, objY, false);
      // Draw virtual symmetric lamp
      drawLamp(imgX, imgY, true);

      // Point A at the filament bulb center
      const pAX = objX;
      const pAY = objY - h * scale + 20;
      const pAPrimeX = imgX;
      const pAPrimeY = imgY - h * scale + 20;

      drawPoint(pAX, pAY, 'A (វត្ថុ)', '#8B5CF6');
      drawPoint(pAPrimeX, pAPrimeY, "A' (រូបភាពនិម្មិត)", '#A78BFA');

      // Draw gorgeous detailed human eye looking from the bottom left
      const eyeX = xc - 185;
      const eyeY = yc + 85;

      ctx.save();
      // Sclera and outer eye shape
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.2;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(eyeX - 18, eyeY);
      ctx.quadraticCurveTo(eyeX, eyeY - 12, eyeX + 18, eyeY);
      ctx.quadraticCurveTo(eyeX, eyeY + 12, eyeX - 18, eyeY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Eyeball details (iris and pupil looking up-right)
      ctx.save();
      // Clip pupil to the almond eye shape to avoid overflow
      ctx.beginPath();
      ctx.moveTo(eyeX - 18, eyeY);
      ctx.quadraticCurveTo(eyeX, eyeY - 12, eyeX + 18, eyeY);
      ctx.quadraticCurveTo(eyeX, eyeY + 12, eyeX - 18, eyeY);
      ctx.closePath();
      ctx.clip();

      // Hazel brown iris offset slightly up-right towards the mirror
      const irisX = eyeX + 4;
      const irisY = eyeY - 2;
      const irisRad = 8.5;
      ctx.fillStyle = '#854D0E'; // beautiful hazel brown
      ctx.beginPath();
      ctx.arc(irisX, irisY, irisRad, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Inner pupil looking at the center reflections
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(irisX, irisY, 4.5, 0, 2 * Math.PI);
      ctx.fill();

      // Specular reflection highlights inside eye to make it look alive/glassy
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(irisX - 2.5, irisY - 2.5, 2, 0, 2 * Math.PI);
      ctx.fill();
      
      ctx.restore(); // end of clipping

      // Eyelids/crease and eyelashes for gorgeous realistic aesthetics
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.2;
      // Upper eyelid crease
      ctx.beginPath();
      ctx.moveTo(eyeX - 20, eyeY - 4);
      ctx.quadraticCurveTo(eyeX, eyeY - 15, eyeX + 20, eyeY - 4);
      ctx.stroke();

      // Eyelashes strokes
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.5;
      for (let angleEyelash = -35; angleEyelash <= 35; angleEyelash += 15) {
        const rAngle = (angleEyelash * Math.PI) / 180;
        const startX = eyeX + Math.cos(rAngle) * 2 - 12;
        const startY = eyeY - 10;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(startX - 4, startY - 4, startX - 7, startY - 5);
        ctx.stroke();
      }

      ctx.restore();

      // Highlight bold spectator text
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 13px "Battambang", sans-serif';
      ctx.textAlign = 'center';
      
      // White highlight stroke behind the text
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.strokeText('កែវភ្នែកអ្នកសង្កេត', eyeX, eyeY + 28);
      ctx.fillText('កែវភ្នែកអ្នកសង្កេត', eyeX, eyeY + 28);

      if (state.showRays) {
        // High-fidelity double-ray trace from real bulb filament to mirror, reflecting to the eye
        // Calculate points dynamically using precise geometry (Intersection on Mirror plane line x = xc)
        
        // Target points on the eye pupil: eyeY - 4 and eyeY
        const targetEyeY1 = eyeY - 4;
        const targetEyeY2 = eyeY + 1;
        const targetEyeX = eyeX + 4; // exact center of iris horizontally

        // Horizontal distances for slope calculations
        const distanceEyeToMirror = xc - targetEyeX;
        const distanceMirrorToImage = pAPrimeX - xc;
        const totalDist = distanceEyeToMirror + distanceMirrorToImage;

        // Ray 1 slope and precise hit point
        const slope1 = (pAPrimeY - targetEyeY1) / totalDist;
        const hitY1 = targetEyeY1 + slope1 * distanceEyeToMirror;

        // Ray 2 slope and precise hit point
        const slope2 = (pAPrimeY - targetEyeY2) / totalDist;
        const hitY2 = targetEyeY2 + slope2 * distanceEyeToMirror;

        // Incident Ray 1 (real filament -> mirror)
        drawRayArrow(pAX, pAY, xc, hitY1, '#B45309');
        // Reflected Ray 1 (mirror -> eye pupil)
        drawRayArrow(xc, hitY1, targetEyeX, targetEyeY1, '#B45309');

        // Dashed Ray 1 extension (behind the mirror x = xc to virtual image A')
        ctx.save();
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(xc, hitY1);
        ctx.lineTo(pAPrimeX, pAPrimeY);
        ctx.stroke();
        ctx.restore();

        // Incident Ray 2 (real filament -> mirror)
        drawRayArrow(pAX, pAY, xc, hitY2, '#D97706');
        // Reflected Ray 2 (mirror -> eye pupil)
        drawRayArrow(xc, hitY2, targetEyeX, targetEyeY2, '#D97706');

        // Dashed Ray 2 extension
        ctx.save();
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(xc, hitY2);
        ctx.lineTo(pAPrimeX, pAPrimeY);
        ctx.stroke();
        ctx.restore();

        // Draw normal perpendicular lines at reflect point
        ctx.save();
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.6)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(xc - 45, hitY1);
        ctx.lineTo(xc + 45, hitY1);
        ctx.moveTo(xc - 45, hitY2);
        ctx.lineTo(xc + 45, hitY2);
        ctx.stroke();
        ctx.restore();

        // Double draw text markings for incredible bold clarity with white stroke shadows
        ctx.save();
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold italic 13.5px "Battambang", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;

        // Label 'I' at midpoint of reflecting zone
        const labelY = (hitY1 + hitY2) / 2;
        ctx.strokeText('I', xc - 14, labelY + 5);
        ctx.fillText('I', xc - 14, labelY + 5);

        // Label 'R' representing reflected rays
        ctx.strokeText('R', eyeX + 80, labelY + 30);
        ctx.fillText('R', eyeX + 80, labelY + 30);

        // Label 'R\'' representing virtual backwards extensions
        ctx.strokeText("R'", xc + 60, labelY - 30);
        ctx.fillText("R'", xc + 60, labelY - 30);
        ctx.restore();
      }

      // Definition Box removed to prevent obstructing the experiment diagram
    }

    // ==========================================
    // 2. CONCAVE MIRROR ART & SIMULATION
    // ==========================================
    if (state.mode === 'concave') {
      // Calculate coordinates dynamically based on sliders
      // Focus F (f > 0, to the left)
      const pFX = xc - (f * scale);
      const pFY = yc;

      // Curvature center C (2f, to the left)
      const pCX = xc - (2 * f * scale);
      const pCY = yc;

      // Vertex O
      const pOX = xc;
      const pOY = yc;

      // Object position (d, to the left)
      const objX = xc - (d * scale);
      const objY = yc; // horizontal axis

      // Draw tree object
      drawTree(objX, objY, h, false);

      // Height tip of object
      const pAX = objX;
      const pAY = yc - h;

      // Render concave mirror curve (facing left, arc curves left)
      ctx.save();
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 5;
      ctx.beginPath();
      // Concave curvature center is at C, radius R = 2e.g. 2f*scale
      const radius = 2 * Math.abs(f) * scale;
      const arcCenterX = xc - radius;
      // Angle spanning the mirror visual extent
      const maxMirrorHeight = 110;
      const angle = Math.asin(maxMirrorHeight / radius);
      
      ctx.arc(arcCenterX, yc, radius, -angle, angle);
      ctx.stroke();

      // Draw diagonal shading behind the mirror to indicate reflective boundary
      ctx.strokeStyle = '#D1D5DB';
      ctx.lineWidth = 1.3;
      const steps = 11;
      for (let i = 0; i < steps; i++) {
        const factor = (i - (steps - 1) / 2) / (steps / 2); // -1 to 1
        const yOffset = factor * maxMirrorHeight;
        // find exact x coordinates on the arc
        const xOnArc = arcCenterX + Math.sqrt(radius * radius - yOffset * yOffset);
        ctx.beginPath();
        ctx.moveTo(xOnArc, yc + yOffset);
        ctx.lineTo(xOnArc + 8, yc + yOffset + 4);
        ctx.stroke();
      }
      ctx.restore();

      // Label "កញ្ចក់ស្វ៊ែផត"
      ctx.fillStyle = '#3B82F6';
      ctx.font = 'bold 13px "Battambang", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('កញ្ចក់ស្វ៊ែផត (Concave Mirror)', xc + 15, yc - 122);

      // Points F, C, O
      drawPoint(pOX, pOY, 'O', '#1E293B', false);
      drawPoint(pFX, pFY, 'F (ចម្ងាយកំណុំ)', '#DC2626', false);
      drawPoint(pCX, pCY, 'C (ផផ្ចិតផ្ចិត)', '#10B981', false);

      // Draw drag handle for focus point F to make it interactive!
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pFX, pFY, 12, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();

      // Draw the blue moving/biconvex focal lens element as requested:
      // "A moveable blue bi-convex lens element is positioned between the tree and the mirror, with Khmer label 'កញ្ចក់ស្វ៊ែផត' pointing to it..."
      // Let's overlay a stylish subtle light-blue refractive shader near the center as a visual aide
      ctx.save();
      ctx.fillStyle = 'rgba(147, 197, 253, 0.12)';
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(xc - 15, yc, 120, -Math.PI/4, Math.PI/4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Calculate Image position and draw
      if (!isInfinite) {
        const imgX = xc - (dPrime * scale);
        const imgY = yc;
        const imgSizeH = hPrime; // inverted if negative

        // Labels
        const labelText = dPrime > 0 ? "រូបភាពពិត (Real Image)" : "រូបភាពនិម្មិត (Virtual Image)";
        
        // Draw image tree
        drawTree(imgX, imgY, imgSizeH, dPrime < 0);

        // Draw Screen (អេក្រង់) at real image spot, if d' is positive (Real Image)
        if (dPrime > 0) {
          ctx.save();
          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(imgX, yc - Math.max(90, Math.abs(imgSizeH) + 15));
          ctx.lineTo(imgX, yc + Math.max(90, Math.abs(imgSizeH) + 15));
          ctx.stroke();

          // Arrow and label pointing to Screen
          ctx.fillStyle = '#D97706';
          ctx.font = 'bold 11px "Battambang", sans-serif';
          ctx.fillText('អេក្រង់ (Screen)', imgX - 45, yc - 70);
          ctx.restore();
        }

        // Label Image tip
        const imageTipY = yc - imgSizeH;
        drawPoint(imgX, imageTipY, `A' (${dPrime > 0 ? 'ពិត' : 'និម្មិត'})`, '#F43F5E');

        // On-canvas coordinates text removed to keep the view clean and unobstructed

        // ==========================================
        // RAY TRACING FOR CONCAVE MIRROR
        // ==========================================
        if (state.showRays) {
          // 1. Parallel Ray (Incident parallel to axis, reflects through focus F)
          // Hits mirror at (xc, yc - h)
          const hitA_Y = pAY;
          // Exact reflection point on curve:
          const xOffsetOnCurve = arcCenterX + Math.sqrt(radius * radius - (hitA_Y - yc) * (hitA_Y - yc));
          const hitA_X = xOffsetOnCurve;

          drawRayArrow(pAX, pAY, hitA_X, hitA_Y, '#EA580C'); // incident

          // Reflected through focus F
          // Vector from reflection point to focus F:
          const reflect_dx = pFX - hitA_X;
          const reflect_dy = yc - hitA_Y;
          const lengthF = Math.sqrt(reflect_dx * reflect_dx + reflect_dy * reflect_dy);
          const dirF_x = reflect_dx / lengthF;
          const dirF_y = reflect_dy / lengthF;

          // Extend ray
          const endParallelX = hitA_X + dirF_x * 400;
          const endParallelY = hitA_Y + dirF_y * 400;
          drawRayArrow(hitA_X, hitA_Y, endParallelX, endParallelY, '#EA580C');

          if (dPrime < 0) {
            // Virtual ray extending behind mirror
            ctx.save();
            ctx.strokeStyle = '#EA580C';
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(hitA_X, hitA_Y);
            ctx.lineTo(imgX, imageTipY);
            ctx.stroke();
            ctx.restore();
          }

          // 2. Incident through Focus F (reflects parallel to principal axis)
          // Calculate intersection of ray going from A through F to the mirror
          const focusDirX = pFX - pAX;
          const focusDirY = pFY - pAY;
          const lenToFocus = Math.sqrt(focusDirX * focusDirX + focusDirY * focusDirY);
          const unitFocusX = focusDirX / lenToFocus;
          const unitFocusY = focusDirY / lenToFocus;

          // For concave mirror, focus ray hits the mirror curved surface:
          // Approximate hit point solving vector with vertical at xc
          const approxHitFocusX = xc;
          const approxHitFocusY = pAY + (approxHitFocusX - pAX) * (focusDirY / focusDirX);
          
          if (approxHitFocusY > yc - maxMirrorHeight && approxHitFocusY < yc + maxMirrorHeight) {
            drawRayArrow(pAX, pAY, approxHitFocusX, approxHitFocusY, '#06B6D4');
            // Reflects parallel
            drawRayArrow(approxHitFocusX, approxHitFocusY, approxHitFocusX - 350, approxHitFocusY, '#06B6D4');

            if (dPrime < 0) {
              // Virtual backward projection
              ctx.save();
              ctx.strokeStyle = '#06B6D4';
              ctx.setLineDash([3, 3]);
              ctx.beginPath();
              ctx.moveTo(approxHitFocusX, approxHitFocusY);
              ctx.lineTo(imgX, imageTipY);
              ctx.stroke();
              ctx.restore();
            }
          }

          // 3. Incident through Curvature Center C
          // Ray travels straight through C, hits normally, reflects straight back on self
          const centerDirX = pCX - pAX;
          const centerDirY = pCY - pAY;
          const lenToCenter = Math.sqrt(centerDirX * centerDirX + centerDirY * centerDirY);
          const unitCenterX = centerDirX / lenToCenter;
          const unitCenterY = centerDirY / lenToCenter;

          // Hits mirror opposite to C:
          const approxCenterX = xc;
          const approxCenterY = yc + (xc - pCX) * (centerDirY / centerDirX);

          if (Math.abs(approxCenterY - yc) < maxMirrorHeight + 20) {
            drawRayArrow(pAX, pAY, approxCenterX, approxCenterY, '#10B981');
            drawRayArrow(approxCenterX, approxCenterY, approxCenterX - 450, approxCenterY - 450 * (centerDirY/centerDirX), '#10B981');

            if (dPrime < 0) {
              ctx.save();
              ctx.strokeStyle = '#10B981';
              ctx.setLineDash([3, 3]);
              ctx.beginPath();
              ctx.moveTo(approxCenterX, approxCenterY);
              ctx.lineTo(imgX, imageTipY);
              ctx.stroke();
              ctx.restore();
            }
          }
        }
      } else {
        // Image at infinity (d = f)
        if (state.showRays) {
          // Double parallel rays
          const hitY = pAY;
          const scaleOffset = arcCenterX + Math.sqrt(radius * radius - (hitY - yc) * (hitY - yc));
          drawRayArrow(pAX, pAY, scaleOffset, hitY, '#EA580C');
          drawRayArrow(scaleOffset, hitY, scaleOffset - 400, yc + 150, '#EA580C');
        }
      }
    }

    // ==========================================
    // 3. CONVEX MIRROR ART & SIMULATION
    // ==========================================
    if (state.mode === 'convex') {
      // Convex mirror focal lens element (f < 0, Focus behind mirror on the right)
      const pFX = xc + (Math.abs(f) * scale);
      const pFY = yc;

      // Curvature Center C (2f on the right)
      const pCX = xc + (2 * Math.abs(f) * scale);
      const pCY = yc;

      // Vertex O
      const pOX = xc;
      const pOY = yc;

      // Object position (d, to the left)
      const objX = xc - (d * scale);
      const objY = yc;

      // Draw red arrow object as AB
      // Base: B, Tip: A
      const pAX = objX;
      const pAY = yc - h;
      const pBX = objX;
      const pBY = yc;

      // Draw standard red arrow object
      ctx.save();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pBX, pBY);
      ctx.lineTo(pAX, pAY);
      ctx.stroke();
      // Arrow head
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(pAX, pAY);
      ctx.lineTo(pAX - 8, pAY + 10);
      ctx.lineTo(pAX + 8, pAY + 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Labels A & B
      if (state.showLabels) {
        ctx.fillStyle = '#1E293B';
        ctx.font = 'bold 12px "Battambang", sans-serif';
        ctx.fillText('A', pAX, pAY - 8);
        ctx.fillText('B', pBX, pBY + 16);
      }

      // Convex curve (curves right, bows leftwards)
      ctx.save();
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 5;
      ctx.beginPath();
      // center curvature is at C (behind mirror)
      const radius = 2 * Math.abs(f) * scale;
      const arcCenterX = xc + radius;
      const maxMirrorHeight = 110;
      const angle = Math.asin(maxMirrorHeight / radius);
      
      // Arc going counterclockwise around arcCenterX from π - angle to π + angle
      ctx.arc(arcCenterX, yc, radius, Math.PI - angle, Math.PI + angle);
      ctx.stroke();

      // Shading behind convex mirror is on the right of the glass
      ctx.strokeStyle = '#D1D5DB';
      ctx.lineWidth = 1.3;
      const steps = 11;
      for (let i = 0; i < steps; i++) {
        const factor = (i - (steps - 1) / 2) / (steps / 2);
        const yOffset = factor * maxMirrorHeight;
        const xOnArc = arcCenterX - Math.sqrt(radius * radius - yOffset * yOffset);
        ctx.beginPath();
        ctx.moveTo(xOnArc, yc + yOffset);
        ctx.lineTo(xOnArc + 8, yc + yOffset - 4);
        ctx.stroke();
      }
      ctx.restore();

      // Label "កញ្ចក់ស្វ៊ែប៉ោង"
      ctx.fillStyle = '#3B82F6';
      ctx.font = 'bold 13px "Battambang", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('កញ្ចក់ស្វ៊ែប៉ោង (Convex Mirror)', xc + 15, yc - 122);

      // Points F, C, O
      drawPoint(pOX, pOY, 'O', '#1E293B', false);
      drawPoint(pFX, pFY, "F' (កំណុំនិម្មិត)", '#EF4444', false);
      drawPoint(pCX, pCY, 'C', '#10B981', false);

      // Focus F' drag highlight
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pFX, pFY, 12, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();

      // Image position A'B' (behind mirror, always virtual, diminished and upright)
      // d' is negative, h' is positive
      const imgX = xc + (Math.abs(dPrime) * scale);
      const imgY = yc;
      const imgSizeH = hPrime;

      // Draw virtual image arrow A'B'
      ctx.save();
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(imgX, yc);
      ctx.lineTo(imgX, yc - imgSizeH);
      ctx.stroke();
      
      // Virtual arrow head
      ctx.fillStyle = '#F43F5E';
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(imgX, yc - imgSizeH);
      ctx.lineTo(imgX - 6, yc - imgSizeH + 8);
      ctx.lineTo(imgX + 6, yc - imgSizeH + 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const imageTipY = yc - imgSizeH;
      if (state.showLabels) {
        ctx.fillStyle = '#1E293B';
        ctx.font = 'bold 11px "Battambang", sans-serif';
        ctx.fillText("A'", imgX, imageTipY - 6);
        ctx.fillText("B'", imgX, yc + 15);
      }

      // On-canvas coordinates text removed to keep the view clean and unobstructed

      // ==========================================
      // RAY TRACING FOR CONVEX MIRROR
      // ==========================================
      if (state.showRays) {
        // Ray 1: Incident parallel to principal axis, reflects outgoing aligned with Focus F
        const hitAY = pAY;
        // Approximate x coordinate on curved mirror surface (xc)
        const hitAX = xc;

        drawRayArrow(pAX, pAY, hitAX, hitAY, '#EA580C'); // incident parallel

        // Outgoing direction vector from F' (pFX, pFY) to hitPoint (hitAX, hitAY)
        const outDX = hitAX - pFX;
        const outDY = hitAY - pFY;
        const outLen = Math.sqrt(outDX * outDX + outDY * outDY);
        const unitOutX = outDX / outLen;
        const unitOutY = outDY / outLen;

        // Draw solid reflected ray pushing leftward out bounds
        drawRayArrow(hitAX, hitAY, hitAX + unitOutX * 250, hitAY + unitOutY * 250, '#EA580C');

        // Draw dashed virtual extension behind mirror to Focus' F
        ctx.save();
        ctx.strokeStyle = '#EA580C';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(hitAX, hitAY);
        ctx.lineTo(pFX, pFY);
        ctx.stroke();
        ctx.restore();

        // Ray 2: Incident aiming at Focus F (pFX, but on the left, let's point to F behind mirror)
        // From A towards F behind mirror, hits mirror at hitPt
        const hit2X = xc;
        const hit2Y = pAY + (xc - pAX) * ((yc - pAY) / (pFX - pAX));

        if (Math.abs(hit2Y - yc) < maxMirrorHeight) {
          drawRayArrow(pAX, pAY, hit2X, hit2Y, '#06B6D4'); // incident

          // Outgoing reflected ray reflects perfectly horizontal/parallel
          drawRayArrow(hit2X, hit2Y, hit2X - 250, hit2Y, '#06B6D4');

          // Virtual backward horizontal projection from mirror to image tip A'
          ctx.save();
          ctx.strokeStyle = '#06B6D4';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(hit2X, hit2Y);
          ctx.lineTo(imgX, imageTipY);
          ctx.stroke();
          ctx.restore();
        }

        // Ray 3: Incident aiming towards Center C (pCX, pCY)
        // Travels normally, reflects back on its own path, virtual extension goes to C
        const cxDirX = pCX - pAX;
        const cxDirY = pCY - pAY;
        const lenToC = Math.sqrt(cxDirX * cxDirX + cxDirY * cxDirY);
        const unitCX = cxDirX / lenToC;
        const unitCY = cxDirY / lenToC;

        const hit3X = xc;
        const hit3Y = pAY + (xc - pAX) * (cxDirY / cxDirX);

        if (Math.abs(hit3Y - yc) < maxMirrorHeight + 20) {
          drawRayArrow(pAX, pAY, hit3X, hit3Y, '#10B981'); // incident aiming at C

          // Virtual dashed line extending all the way to C
          ctx.save();
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(hit3X, hit3Y);
          ctx.lineTo(pCX, pCY);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

  }, [state, canvasSize]);

  // Drag handlers on canvas
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const w = canvasSize.width;
    const h_canvas = canvasSize.height;
    const xc = state.mode === 'plane' ? w / 2 : w - 180;
    const yc = h_canvas / 2;
    const scale = state.mode === 'plane' ? 1.2 : 1.3;

    // 1. Detect click near original Object
    const objX = xc - (state.d * scale);
    const objY = state.mode === 'plane' ? yc + 98 : yc;
    const objYTip = state.mode === 'plane' ? (objY - state.h * scale + 20) : (objY - state.h);
    const distanceToObject = Math.sqrt(Math.pow(clickX - objX, 2) + Math.pow(clickY - objYTip, 2));

    if (distanceToObject < 35) {
      setState(prev => ({ ...prev, draggedElement: 'object' }));
      return;
    }

    // 2. Detect click near Focus F (for spherical)
    if (state.mode !== 'plane') {
      const activeF = state.mode === 'convex' ? -Math.abs(state.f) : Math.abs(state.f);
      const fX = xc - (activeF * scale);
      const fY = yc;
      const distanceToFocus = Math.sqrt(Math.pow(clickX - fX, 2) + Math.pow(clickY - fY, 2));

      if (distanceToFocus < 20) {
        setState(prev => ({ ...prev, draggedElement: 'focus' }));
        return;
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!state.draggedElement) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const moveX = e.clientX - rect.left;
    const moveY = e.clientY - rect.top;

    const w = canvasSize.width;
    const h_canvas = canvasSize.height;
    const xc = state.mode === 'plane' ? w / 2 : w - 180;
    const yc = h_canvas / 2;
    const scale = state.mode === 'plane' ? 1.2 : 1.3;

    if (state.draggedElement === 'object') {
      // Calculate new d
      const deltaX = xc - moveX;
      let newD = Math.max(15, Math.min(320, Math.round(deltaX / scale)));
      
      // Calculate new h
      if (state.mode === 'plane') {
        let newH = Math.max(10, Math.min(100, Math.round((yc + 98 + 20 - moveY) / scale)));
        setState(prev => ({
          ...prev,
          d: newD,
          h: newH
        }));
      } else {
        const deltaY = yc - moveY;
        let newH = Math.max(10, Math.min(115, Math.round(deltaY)));
        setState(prev => ({
          ...prev,
          d: newD,
          h: newH
        }));
      }
    } else if (state.draggedElement === 'focus') {
      // Calculate new f
      const deltaX = xc - moveX;
      let newF = Math.round(deltaX / scale);

      if (state.mode === 'concave') {
        newF = Math.max(25, Math.min(220, newF));
      } else if (state.mode === 'convex') {
        newF = Math.max(-220, Math.min(-25, newF));
      }

      setState(prev => ({
        ...prev,
        f: newF
      }));
    }
  };

  const handleMouseUp = () => {
    setState(prev => ({ ...prev, draggedElement: null }));
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-100 overflow-hidden flex flex-col lg:flex-row h-full min-h-[580px]" id="mirrors_room_wrapper">
      
      {/* LEFT SIDEBAR: Interactive Mode selectors (Khmer styled) */}
      <div className="w-full lg:w-72 bg-slate-50 p-5 border-r border-slate-200 shrink-0 flex flex-col justify-between gap-6" id="mirrors_sidebar">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="p-1 px-2.5 bg-indigo-500 text-white rounded-lg text-xs font-bold leading-non tracking-tight font-mono">ROOM 2</span>
            <h2 className="text-sm font-extrabold text-slate-800 tracking-tight font-sans">ជ្រើសរើសប្រភេទពិសោធន៍</h2>
          </div>

          <div className="space-y-4">
            {/* Plane Mirror Button */}
            <button
              onClick={() => handleModeChange('plane')}
              className={`w-full text-left p-3.5 rounded-2xl border transition duration-200 flex flex-col gap-1.5 cursor-pointer ${
                state.mode === 'plane'
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100'
                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
              id="mode_btn_plane"
            >
              <span className="text-xs font-extrabold tracking-wider uppercase opacity-80">បាតុភូតចាំងផ្លាត</span>
              <span className="text-sm font-bold flex items-center justify-between">
                <span>១. កញ្ចក់ប្លង់ (Plane Mirror)</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </span>
            </button>

            {/* Spherical Mirror Section */}
            <div className="border border-slate-200/80 rounded-2xl bg-white p-3 space-y-2.5 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block px-1.5 pt-0.5">២. កញ្ចក់ស្វ៊ែរ (Spherical Mirrors)</span>
              
              {/* Concave Option */}
              <button
                onClick={() => handleModeChange('concave')}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold transition duration-200 flex items-center justify-between cursor-pointer ${
                  state.mode === 'concave'
                    ? 'bg-emerald-550 border border-emerald-600 bg-emerald-50 text-emerald-800 font-extrabold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
                id="mode_btn_concave"
              >
                <span>• កញ្ចក់ស្វ៊ែរផត (Concave Mirror)</span>
                {state.mode === 'concave' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>}
              </button>

              {/* Convex Option */}
              <button
                onClick={() => handleModeChange('convex')}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold transition duration-200 flex items-center justify-between cursor-pointer ${
                  state.mode === 'convex'
                    ? 'bg-blue-50 border border-blue-200 text-blue-800 font-extrabold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
                id="mode_btn_convex"
              >
                <span>• កញ្ចក់ស្វ៊ែរប៉ោង (Convex Mirror)</span>
                {state.mode === 'convex' && <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>}
              </button>
            </div>
          </div>
        </div>

        {/* Informative Khmer block below sidebar */}
        <div className="bg-slate-100/80 rounded-2xl p-4 border border-slate-200/40 text-[11px] text-slate-500 leading-relaxed font-sans">
          <div className="flex items-center gap-1.5 font-bold text-slate-700 mb-1">
            <Info className="w-4 h-4 text-indigo-500" />
            <span>ព័ត៌មានអន្តរកម្ម៖</span>
          </div>
          <p>
            អ្នកអាចចុចអូសដោយផ្ទាល់លើ <strong className="text-indigo-600">វត្ថុចង្កៀង/ព្រួញ (A)</strong> ឬ ចំណុច <strong className="text-red-500">កំណុំចម្ងាយ (F)</strong> នៅលើផ្ទាំងបន្ទះពិសោធន៍ផ្ទាល់ ដើម្បីកែប្រែដោយសេរី។
          </p>
        </div>
      </div>

      {/* CENTER WORKSPACE: Interactive canvas & presets */}
      <div className="flex-1 p-6 flex flex-col gap-6" id="mirrors_workspace">
        
        {/* Dynamic header title inside Room 2 */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 font-sans flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <span>កម្មវិធីពិសោធន៍កញ្ចក់ប្លង់ និង កញ្ចក់ស្វ៊ែ</span>
            </h2>
            <p className="text-xs text-slate-500 font-sans">
              {state.mode === 'plane' 
                ? 'កំពុងពិសោធន៍៖ កញ្ចក់ប្លង់ (Plane Mirror Experiment - ឆ្លុះបញ្ចាំងសេម៉េទ្រីឥតខ្ចោះ)' 
                : state.mode === 'concave' 
                ? 'កំពុងពិសោធន៍៖ កញ្ចក់ស្វ៊ែរផត (Concave Mirror - បង្កើតរូបភាពពិតលើអេក្រង់ ឬរូបភាពនិម្មិត)'
                : 'កំពុងពិសោធន៍៖ កញ្ចក់ស្វ៊ែរប៉ោង (Convex Mirror - បង្កើតរូបភាពនិម្មិតបញ្ឈររួមតូចជានិច្ច)'}
            </p>
          </div>
        </div>

        {/* Canvas Area Container */}
        <div 
          ref={containerRef} 
          className="relative w-full overflow-hidden border border-slate-200 rounded-3xl bg-slate-50/50 shadow-inner flex items-center justify-center min-h-[300px]"
          id="mirrors_canvas_outer"
        >
          <canvas
            ref={canvasRef}
            width={canvasSize.width}
            height={canvasSize.height}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            className={`block bg-white shadow-xs select-none max-w-full rounded-2xl border border-slate-100 ${
              state.draggedElement ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          />
        </div>

        {/* Live Simulation Outcomes panel below the canvas to keep screen perfectly clean */}
        <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 font-sans shadow-xs mt-[-10px]">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${state.mode === 'plane' ? 'bg-indigo-400' : state.mode === 'concave' ? 'bg-emerald-400' : 'bg-blue-400'}`}></span>
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${state.mode === 'plane' ? 'bg-indigo-600' : state.mode === 'concave' ? 'bg-emerald-600' : 'bg-blue-600'}`}></span>
            </span>
            <span className="text-xs font-black text-slate-800">
              លទ្ធផលពិសោធន៍ជាក់ស្តែង (Experimental Results)៖
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            {state.mode === 'plane' ? (
              <>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">ប្រភេទរូបភាព៖</span>
                  <span className="font-extrabold text-indigo-700">រូបភាពនិម្មិតសេម៉េទ្រី (Virtual Image)</span>
                </div>
                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-4">
                  <span className="text-slate-500 font-medium">ចម្ងាយរូបភាព d' :</span>
                  <span className="font-extrabold text-indigo-600 font-mono">-{state.d} cm</span>
                </div>
                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-4">
                  <span className="text-slate-500 font-medium">កម្ពស់រូបភាព h' :</span>
                  <span className="font-extrabold text-indigo-600 font-mono">{state.h} cm (បញ្ឈរ)</span>
                </div>
              </>
            ) : state.mode === 'concave' ? (
              <>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">ប្រភេទរូបភាព៖</span>
                  <span className={`font-extrabold ${isInfinite ? 'text-red-600 animate-pulse' : dPrime > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {isInfinite 
                      ? 'រូបភាពនៅអនន្ត (Image at Infinity)' 
                      : dPrime > 0 
                      ? 'រូបភាពពិតលើអេក្រង់ (Real Image)' 
                      : 'រូបភាពនិម្មិតក្រោយកញ្ចក់ (Virtual Image)'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-4">
                  <span className="text-slate-500 font-medium">ចម្ងាយរូបភាព d' :</span>
                  <span className="font-extrabold text-indigo-600 font-mono">
                    {isInfinite ? '∞' : `${dPrime.toFixed(1)} cm`}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-4">
                  <span className="text-slate-500 font-medium">កម្ពស់រូបភាព h' :</span>
                  <span className="font-extrabold text-rose-700 font-mono">
                    {isInfinite ? '∞' : `${Math.abs(hPrime).toFixed(1)} cm`}
                  </span>
                  {!isInfinite && (
                    <span className="text-[10px] text-slate-500 font-bold ml-1 bg-slate-100 border px-1 rounded">
                      {hPrime < 0 ? 'ត្រឡប់ក្បាលចុះ' : 'បញ្ឈរ'}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">ប្រភេទរូបភាព៖</span>
                  <span className="font-extrabold text-blue-700">រូបភាពនិម្មិតតូចជាងវត្ថុ (Virtual Image)</span>
                </div>
                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-4">
                  <span className="text-slate-500 font-medium">ចម្ងាយរូបភាព d' :</span>
                  <span className="font-extrabold text-indigo-600 font-mono">{dPrime.toFixed(1)} cm</span>
                </div>
                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-4">
                  <span className="text-slate-500 font-medium">កម្ពស់រូបភាព h' :</span>
                  <span className="font-extrabold text-blue-600 font-mono">{Math.abs(hPrime).toFixed(1)} cm (បញ្ឈរ)</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* BOTTOM Quick Switch Card Presets as requested */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left card: Plane Mirror Simulation card */}
          <div 
            onClick={() => handleModeChange('plane')}
            className={`p-4 rounded-2xl border transition duration-200 cursor-pointer flex flex-col gap-2 relative overflow-hidden text-left bg-gradient-to-tr ${
              state.mode === 'plane'
                ? 'border-indigo-200 from-indigo-50/30 to-white shadow-xs'
                : 'border-slate-200/80 hover:border-slate-300 from-white to-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-indigo-700 font-sans">ពិសោធន៍កញ្ចក់ប្លង់</span>
              <span className="text-[9px] font-bold bg-white text-slate-500 border px-1.5 py-0.5 rounded-md uppercase tracking-wider">PLANE MIRROR</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
              ស្វែងយល់ការបង្កើតរូបភាពនិម្មិត $A'$ សមមូលទៅនឹងវត្ថុពិត $A$ ធៀបនឹងប្លង់កញ្ចក់។ ពន្លឺធ្វើដំណើរចាំងប៉ះហើយចាំងផ្លាតទៅកាន់កែវភ្នែកប្រាប់ពីផលសមកាល។
            </p>
          </div>

          {/* Right card: Convex Mirror Simulation card */}
          <div 
            onClick={() => handleModeChange('convex')}
            className={`p-4 rounded-2xl border transition duration-200 cursor-pointer flex flex-col gap-2 relative overflow-hidden text-left bg-gradient-to-tr ${
              state.mode === 'convex'
                ? 'border-indigo-200 from-indigo-50/30 to-white shadow-xs'
                : 'border-slate-200/80 hover:border-slate-300 from-white to-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-indigo-700 font-sans">ពិសោធន៍កញ្ចក់ប៉ោង</span>
              <span className="text-[9px] font-bold bg-white text-slate-500 border px-1.5 py-0.5 rounded-md uppercase tracking-wider">CONVEX MIRROR</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
              ទោះស្ថិតក្នុងចម្ងាយណា កញ្ចក់ប៉ោងបង្កើតរូបភាពនិម្មិតបញ្ឈរតូចជាងវត្ថុជានិច្ច ព្រោះកំណុំនិម្មិត $f &lt; 0$ ស្ថិតនៅខាងក្នុងកញ្ចក់។ និយមប្រើលើឡាន និងផ្លូវកោង។
            </p>
          </div>
        </div>

      </div>

      {/* RIGHT SIDE PANEL: Parameter Controls, Equations, Sign Conventions reference */}
      <div className="w-full lg:w-80 bg-slate-50 p-5 border-l border-slate-200 shrink-0 flex flex-col gap-6" id="mirrors_controls">
        
        <div>
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5 mb-4 border-b border-slate-200/50 pb-2">
            <Sliders className="w-4 h-4 text-indigo-600" />
            <span>កែសម្រួលប៉ារ៉ាម៉ែត្រពិសោធន៍</span>
          </h3>

          <div className="space-y-5">
            {/* Object Distance slider d */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[13px] font-black">
                <span className="text-slate-800 font-sans">ចម្ងាយវត្ថុ d (cm):</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="20"
                    max="300"
                    value={state.d}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      if (!isNaN(val)) {
                        setState(prev => ({ ...prev, d: Math.min(600, val) }));
                      }
                    }}
                    onBlur={(e) => {
                      const val = parseInt(e.target.value);
                      const clamped = isNaN(val) ? 100 : Math.max(20, Math.min(300, val));
                      setState(prev => ({ ...prev, d: clamped }));
                    }}
                    className="w-[70px] text-center font-black text-indigo-900 font-mono bg-indigo-50 border border-indigo-200 rounded px-1 py-0.5 text-[13.5px] focus:outline-none focus:ring-2 focus:ring-indigo-550"
                  />
                  <span className="text-slate-600 text-xs font-bold">cm</span>
                </div>
              </div>
              <input
                type="range"
                min="20"
                max="300"
                step="5"
                value={state.d}
                onChange={(e) => setState(prev => ({ ...prev, d: parseInt(e.target.value) }))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Object Height slider h */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[13px] font-black">
                <span className="text-slate-800 font-sans">កម្ពស់វត្ថុ h (cm):</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="10"
                    max="110"
                    value={state.h}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      if (!isNaN(val)) {
                        setState(prev => ({ ...prev, h: Math.min(250, val) }));
                      }
                    }}
                    onBlur={(e) => {
                      const val = parseInt(e.target.value);
                      const clamped = isNaN(val) ? 50 : Math.max(10, Math.min(110, val));
                      setState(prev => ({ ...prev, h: clamped }));
                    }}
                    className="w-[70px] text-center font-black text-indigo-900 font-mono bg-indigo-50 border border-indigo-200 rounded px-1 py-0.5 text-[13.5px] focus:outline-none focus:ring-2 focus:ring-indigo-550"
                  />
                  <span className="text-slate-600 text-xs font-bold">cm</span>
                </div>
              </div>
              <input
                type="range"
                min="10"
                max="110"
                step="5"
                value={state.h}
                onChange={(e) => setState(prev => ({ ...prev, h: parseInt(e.target.value) }))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 "
              />
            </div>

            {/* Focal Length slider f (only if not plane mirror) */}
            {state.mode !== 'plane' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px] font-black">
                  <span className="text-slate-800 font-sans">ចម្ងាយកំណុំ f (cm):</span>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold text-slate-500">{state.mode === 'convex' ? '-' : '+'}</span>
                    <input
                      type="number"
                      min="30"
                      max="180"
                      value={Math.abs(state.f)}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        if (!isNaN(val)) {
                          const absVal = Math.min(400, val);
                          setState(prev => ({ ...prev, f: prev.mode === 'convex' ? -absVal : absVal }));
                        }
                      }}
                      onBlur={(e) => {
                        const val = parseInt(e.target.value);
                        const absVal = isNaN(val) ? 80 : Math.max(30, Math.min(180, val));
                        setState(prev => ({ ...prev, f: state.mode === 'convex' ? -absVal : absVal }));
                      }}
                      className={`w-[70px] text-center font-black font-mono border rounded px-1 py-0.5 text-[13.5px] focus:outline-none focus:ring-2 ${
                        f > 0 
                          ? 'text-emerald-900 bg-emerald-50 border-emerald-200 focus:ring-emerald-500' 
                          : 'text-blue-900 bg-blue-50 border-blue-200 focus:ring-blue-500'
                      }`}
                    />
                    <span className="text-slate-600 text-xs font-bold">cm</span>
                  </div>
                </div>
                <input
                  type="range"
                  min="30"
                  max="180"
                  step="5"
                  value={Math.abs(state.f)}
                  onChange={(e) => {
                    const absVal = parseInt(e.target.value);
                    setState(prev => ({ ...prev, f: prev.mode === 'convex' ? -absVal : absVal }));
                  }}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>
            ) : (
              // Standard message for Plane mirror focal
              <div className="bg-slate-200/70 text-slate-800 border border-slate-300/60 rounded-xl p-3 text-center text-[12px] font-black font-sans shadow-xs">
                កញ្ចក់ប្លង់មានចម្ងាយកំណុំ f = ∞ (អនន្ត)
              </div>
            )}

            {/* Read-only output slider for calculated Image Height h' as requested */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-[13px] font-black">
                <span className="text-slate-800 font-sans">កម្ពស់រូបភាព h' (cm):</span>
                <span className="font-extrabold text-rose-800 font-mono bg-rose-100 border border-rose-200 px-2 py-0.5 rounded text-[14px]">
                  {isInfinite ? 'អនន្ត' : `${Math.abs(hPrime).toFixed(1)} cm`}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="200"
                disabled
                value={isInfinite ? 200 : Math.min(200, Math.round(Math.abs(hPrime)))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none opacity-50 cursor-not-allowed accent-rose-600 shadow-xs"
              />
            </div>
          </div>
        </div>

        {/* RED BOX OUTPUTS: Calculated values and key formulas in Khmer as requested */}
        <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 flex flex-col gap-3 font-sans text-left" id="red_formulas_box">
          <span className="text-xs font-extrabold text-rose-800 uppercase tracking-wider flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            តម្លៃគណនាតាមរូបមន្តរូបវិទ្យា
          </span>

          <div className="text-[11px] text-rose-950 space-y-2 leading-relaxed">
            {/* Equation 1 */}
            <div className="p-2 bg-white rounded-lg border border-rose-100/55 font-mono text-[11px]">
              <span className="font-bold text-rose-700 block mb-0.5 font-sans">១. រូបមន្តកញ្ចក់ (Mirror Eq.)</span>
              <div className="font-black text-[12px] my-1">1/f = 1/d + 1/d'</div>
              <div>ចម្ងាយរូបភាព d' : <strong className="text-indigo-700 text-xs">{isInfinite ? 'អនន្ត' : `${dPrime.toFixed(1)} cm`}</strong></div>
            </div>

            {/* Equation 2 */}
            <div className="p-2 bg-white rounded-lg border border-rose-100/55 font-mono text-[11px]">
              <span className="font-bold text-rose-700 block mb-0.5 font-sans">២. ទំនាក់ទំនងទីតាំងនិងទំហំ</span>
              <div className="font-black text-[12px] my-1">|h'/h| = |-d'/d|</div>
              <div>កម្រិតពង្រីក M = <strong className="text-rose-700">{isInfinite ? 'អនន្ត' : M.toFixed(2)}</strong></div>
            </div>

            {/* Equation 3 */}
            <div className="p-2 bg-white rounded-lg border border-rose-100/55 font-mono text-[11px]">
              <span className="font-bold text-rose-700 block mb-0.5 font-sans">៣. ទំហំរូបភាពលទ្ធផល</span>
              <div className="font-black text-[12px] my-1">h' = M × h</div>
              <div>កម្ពស់រូបភាព h' : <strong className="text-rose-700 text-xs">{isInfinite ? 'អនន្ត' : `${hPrime.toFixed(1)} cm`}</strong></div>
            </div>
          </div>
        </div>

        {/* SIGN CONVENTIONS REFERENCE BOX in Khmer as requested */}
        <div className="bg-slate-100 border border-slate-200/60 rounded-2xl p-4 flex flex-col gap-2 font-sans text-left" id="sign_conventions_box">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
            សញ្ញាសន្និបាត (Sign Conventions)
          </span>
          <div className="space-y-1 text-[11px] text-slate-600 leading-snug">
            <div className="flex items-center gap-1.5">• <strong>d &gt; 0</strong> : វត្ថុពិត (Real Object)</div>
            <div className="flex items-center gap-1.5">• <strong>d &lt; 0</strong> : វត្ថុមិនពិត (Virtual Object)</div>
            <div className="flex items-center gap-1.5">• <strong>d' &gt; 0</strong> : រូបភាពពិត (រូបភាពឆ្លុះមុខកញ្ចក់)</div>
            <div className="flex items-center gap-1.5">• <strong>d' &lt; 0</strong> : រូបភាពនិម្មិត (ក្រោយកញ្ចក់)</div>
            <div className="flex items-center gap-1.5">• <strong>f &gt; 0</strong> : កញ្ចក់ផត (Concave Mirror, F មុខ)</div>
            <div className="flex items-center gap-1.5">• <strong>f &lt; 0</strong> : កញ្ចក់ប៉ោង (Convex Mirror, F' ក្រោយ)</div>
          </div>
        </div>

      </div>

    </div>
  );
}
