import React, { useEffect, useRef, useState, useCallback } from 'react';
import type { CelestialNode, CosmicThemeId } from '../types';
import { COSMIC_THEMES } from '../data/themes';
import { audio } from '../audio/AudioEngine';
import { ZoomIn, ZoomOut, Plus, Sparkles, Compass, Check } from 'lucide-react';

interface CosmicCanvasProps {
  nodes: CelestialNode[];
  selectedNodeId: string | null;
  onSelectNode: (node: CelestialNode) => void;
  onUpdateNodePosition: (id: string, x: number, y: number) => void;
  onAddNodeAtPosition: (x: number, y: number) => void;
  activeCategoryFilter: string | null;
  themeId: CosmicThemeId;
  onViewportCenterChange?: (center: { x: number; y: number }) => void;
}

interface Particle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  alpha: number;
  baseAlpha: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export const CosmicCanvas: React.FC<CosmicCanvasProps> = ({
  nodes,
  selectedNodeId,
  onSelectNode,
  onUpdateNodePosition,
  onAddNodeAtPosition,
  activeCategoryFilter,
  themeId,
  onViewportCenterChange
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Camera Pan and Zoom state
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1.0);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [isAddMode, setIsAddMode] = useState<boolean>(false);
  const [showNavHint, setShowNavHint] = useState<boolean>(true);
  const [ghostWorldPos, setGhostWorldPos] = useState<{ x: number; y: number } | null>(null);

  // Interaction tracking refs
  const panRef = useRef(pan);
  const zoomRef = useRef(zoom);
  panRef.current = pan;
  zoomRef.current = zoom;

  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  
  const draggingNodeRef = useRef<{ id: string; offsetWorldX: number; offsetWorldY: number; hasMoved: boolean } | null>(null);
  const panningRef = useRef<{ isPanning: boolean; startScreenX: number; startScreenY: number; startPanX: number; startPanY: number; hasMoved: boolean } | null>(null);
  const touchStateRef = useRef<{
    mode: 'none' | 'dragNode' | 'pan' | 'pinch';
    initialDist: number;
    initialZoom: number;
    midScreenX: number;
    midScreenY: number;
    startPanX: number;
    startPanY: number;
    lastTapTime: number;
    longPressTimer: ReturnType<typeof setTimeout> | null;
    startTouchX: number;
    startTouchY: number;
  }>({
    mode: 'none',
    initialDist: 0,
    initialZoom: 1.0,
    midScreenX: 0,
    midScreenY: 0,
    startPanX: 0,
    startPanY: 0,
    lastTapTime: 0,
    longPressTimer: null,
    startTouchX: 0,
    startTouchY: 0,
  });

  const theme = COSMIC_THEMES[themeId] || COSMIC_THEMES.void;

  // Convert screen coordinates to world coordinates
  const screenToWorld = useCallback((screenX: number, screenY: number, currentPan = panRef.current, currentZoom = zoomRef.current) => {
    return {
      x: (screenX - currentPan.x) / currentZoom,
      y: (screenY - currentPan.y) / currentZoom
    };
  }, []);

  // Center camera on nodes
  const centerOnCosmos = useCallback(() => {
    if (nodes.length === 0) {
      setPan({ x: 0, y: 0 });
      setZoom(1.0);
      return;
    }

    const minX = Math.min(...nodes.map(n => n.x));
    const maxX = Math.max(...nodes.map(n => n.x));
    const minY = Math.min(...nodes.map(n => n.y));
    const maxY = Math.max(...nodes.map(n => n.y));

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    const canvasWidth = window.innerWidth;
    const canvasHeight = window.innerHeight;

    const spanX = Math.max(maxX - minX + 240, 500);
    const spanY = Math.max(maxY - minY + 240, 400);

    const fitZoom = Math.min(
      Math.max(0.45, Math.min(canvasWidth / spanX, canvasHeight / spanY)),
      1.35
    );

    setZoom(fitZoom);
    setPan({
      x: canvasWidth / 2 - centerX * fitZoom,
      y: canvasHeight / 2 - centerY * fitZoom
    });
    audio.playCelestialChime(528);
  }, [nodes]);

  // Center viewport on mount if first time
  const hasAutoCenteredRef = useRef(false);
  useEffect(() => {
    if (!hasAutoCenteredRef.current && nodes.length > 0) {
      hasAutoCenteredRef.current = true;
      centerOnCosmos();
    }
  }, [nodes.length, centerOnCosmos]);

  // Notify parent of viewport world center
  useEffect(() => {
    if (onViewportCenterChange) {
      const centerWorld = screenToWorld(window.innerWidth / 2, window.innerHeight / 2);
      onViewportCenterChange(centerWorld);
    }
  }, [pan, zoom, screenToWorld, onViewportCenterChange]);

  // Initialize stardust particles
  useEffect(() => {
    const particles: Particle[] = [];
    const count = 180;
    const w = window.innerWidth;
    const h = window.innerHeight;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: Math.random() * 2.2 + 0.5,
        speedX: (Math.random() - 0.5) * 0.25,
        speedY: (Math.random() - 0.5) * 0.25,
        alpha: Math.random() * 0.7 + 0.2,
        baseAlpha: Math.random() * 0.7 + 0.2
      });
    }
    particlesRef.current = particles;
  }, []);

  // Main 60 FPS Render loop with World Transforms & Audio Reactivity
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let time = 0;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    const render = () => {
      time += 0.02;
      const { width, height } = canvas;
      const currentPan = panRef.current;
      const currentZoom = zoomRef.current;

      // Audio frequency reactivity
      const freqData = audio.getFrequencyData();
      const bassEnergy = freqData[2] ? freqData[2] / 255 : 0;
      const trebleEnergy = freqData[12] ? freqData[12] / 255 : 0;

      // 1. Theme-Driven Cosmic Radial Background (Screen Space)
      const bgGrad = ctx.createRadialGradient(
        width / 2, height / 2, 60,
        width / 2, height / 2, Math.max(width, height) * 0.95
      );
      bgGrad.addColorStop(0, theme.bgGradStart);
      bgGrad.addColorStop(0.5, theme.bgGradMid);
      bgGrad.addColorStop(1, theme.bgGradEnd);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Audio-pulsating Nebula Clouds with Parallax Pan Offset
      const nebulaRadius = 460 + bassEnergy * 80;
      const nebulaX = width * 0.4 + Math.sin(time * 0.3) * 60 + (currentPan.x * 0.05);
      const nebulaY = height * 0.4 + Math.cos(time * 0.4) * 40 + (currentPan.y * 0.05);

      const nebulaGrad = ctx.createRadialGradient(
        nebulaX, nebulaY, 20,
        nebulaX, nebulaY, nebulaRadius
      );
      nebulaGrad.addColorStop(0, theme.nebulaColor1);
      nebulaGrad.addColorStop(0.6, theme.nebulaColor2);
      nebulaGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = nebulaGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Parallax Stardust Particles (Infinite Parallax wrap)
      particlesRef.current.forEach(p => {
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        // Apply smooth parallax shift from panning
        const drawX = ((p.x + currentPan.x * 0.12) % width + width) % width;
        const drawY = ((p.y + currentPan.y * 0.12) % height + height) % height;

        const currentAlpha = p.baseAlpha + Math.sin(time + p.x) * 0.25 + trebleEnergy * 0.2;
        ctx.fillStyle = theme.stardustColor.replace('0.7', `${Math.max(0.1, Math.min(1, currentAlpha))}`);
        ctx.beginPath();
        ctx.arc(drawX, drawY, p.size + trebleEnergy * 0.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // ==========================================
      // 3. WORLD SPACE LAYER (Scaled & Translated)
      // ==========================================
      ctx.save();
      ctx.translate(currentPan.x, currentPan.y);
      ctx.scale(currentZoom, currentZoom);

      // 3a. Subtle Cosmic Coordinate Grid (World Space)
      const gridSize = 160;
      const worldTopLeft = screenToWorld(0, 0, currentPan, currentZoom);
      const worldBottomRight = screenToWorld(width, height, currentPan, currentZoom);

      const startX = Math.floor(worldTopLeft.x / gridSize) * gridSize;
      const endX = Math.ceil(worldBottomRight.x / gridSize) * gridSize;
      const startY = Math.floor(worldTopLeft.y / gridSize) * gridSize;
      const endY = Math.ceil(worldBottomRight.y / gridSize) * gridSize;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1 / currentZoom;
      ctx.beginPath();
      for (let gx = startX; gx <= endX; gx += gridSize) {
        ctx.moveTo(gx, startY);
        ctx.lineTo(gx, endY);
      }
      for (let gy = startY; gy <= endY; gy += gridSize) {
        ctx.moveTo(startX, gy);
        ctx.lineTo(endX, gy);
      }
      ctx.stroke();

      // Coordinate cross markers at grid intersections
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      for (let gx = startX; gx <= endX; gx += gridSize * 2) {
        for (let gy = startY; gy <= endY; gy += gridSize * 2) {
          ctx.fillRect(gx - 2 / currentZoom, gy - 2 / currentZoom, 4 / currentZoom, 4 / currentZoom);
        }
      }

      // 3b. Render Shockwaves in World Space
      shockwavesRef.current = shockwavesRef.current.filter(sw => {
        sw.radius += 4.0;
        sw.alpha *= 0.94;
        if (sw.alpha < 0.02) return false;

        ctx.save();
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.lineWidth = 2.5 / currentZoom;
        ctx.strokeStyle = `rgba(255, 255, 255, ${sw.alpha})`;
        ctx.stroke();
        ctx.restore();
        return true;
      });

      // 3c. Render Gravitational Beams (Connections)
      const visibleNodes = activeCategoryFilter
        ? nodes.filter(n => n.category === activeCategoryFilter)
        : nodes;

      const nodeMap = new Map(nodes.map(n => [n.id, n]));

      visibleNodes.forEach(node => {
        node.connections.forEach(targetId => {
          const target = nodeMap.get(targetId);
          if (target && (target.id > node.id || activeCategoryFilter)) {
            const isConnectionActive = selectedNodeId === node.id || selectedNodeId === target.id;
            const grad = ctx.createLinearGradient(node.x, node.y, target.x, target.y);
            
            if (isConnectionActive) {
              grad.addColorStop(0, node.color);
              grad.addColorStop(1, target.color);
              ctx.strokeStyle = grad;
              ctx.lineWidth = (2.5 + bassEnergy * 2) / Math.sqrt(currentZoom);
            } else {
              grad.addColorStop(0, `${node.color}33`);
              grad.addColorStop(1, `${target.color}33`);
              ctx.strokeStyle = grad;
              ctx.lineWidth = 1 / Math.sqrt(currentZoom);
            }

            // Draw link beam
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(target.x, target.y);
            ctx.stroke();

            // Energy Particle traveling down the link
            const pulseT = (time * 0.8 + parseInt(node.id.replace(/\D/g, '') || '1')) % 1;
            const px = node.x + (target.x - node.x) * pulseT;
            const py = node.y + (target.y - node.y) * pulseT;
            ctx.fillStyle = isConnectionActive ? '#ffffff' : 'rgba(255, 255, 255, 0.7)';
            ctx.beginPath();
            ctx.arc(px, py, (isConnectionActive ? 3.5 : 2) / currentZoom, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      });

      // 3d. Render Celestial Nodes in World Space
      visibleNodes.forEach(node => {
        const isSelected = selectedNodeId === node.id;
        const isHovered = hoveredNodeId === node.id;
        
        const subtasksDone = node.subtasks ? node.subtasks.filter(s => s.done).length : 0;
        const isPulsar = subtasksDone >= 2 || node.content.length > 250;
        const isRadiant = node.connections.length >= 2 || subtasksDone >= 1;

        const pulse = Math.sin(time * 2.2 + node.frequency * 0.05) * 3 + (bassEnergy * 8);
        const currentRadius = node.radius + (isSelected ? 5 : isHovered ? 2.5 : 0) + pulse * 0.4;

        // Outer Aura
        const glow = ctx.createRadialGradient(
          node.x, node.y, currentRadius * 0.4,
          node.x, node.y, currentRadius * 2.8
        );
        glow.addColorStop(0, `${node.color}99`);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(node.x, node.y, currentRadius * 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Pulsar Rays for advanced stars
        if (isPulsar) {
          ctx.save();
          ctx.translate(node.x, node.y);
          ctx.rotate(time * 0.8);
          ctx.strokeStyle = `${node.color}44`;
          ctx.lineWidth = 1.5 / currentZoom;
          for (let r = 0; r < 4; r++) {
            ctx.rotate(Math.PI / 2);
            ctx.beginPath();
            ctx.moveTo(0, -currentRadius - 3);
            ctx.lineTo(0, -currentRadius - 16 - (bassEnergy * 10));
            ctx.stroke();
          }
          ctx.restore();
        }

        // Celestial Core
        const coreGrad = ctx.createRadialGradient(
          node.x - currentRadius * 0.3, node.y - currentRadius * 0.3, 2,
          node.x, node.y, currentRadius
        );
        coreGrad.addColorStop(0, '#ffffff');
        coreGrad.addColorStop(0.3, node.color);
        coreGrad.addColorStop(1, '#0b0f19');

        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(node.x, node.y, currentRadius, 0, Math.PI * 2);
        ctx.fill();

        // Orbital Ring if selected or radiant
        if (isSelected || isRadiant) {
          ctx.strokeStyle = isSelected ? '#ffffff' : `${node.color}55`;
          ctx.lineWidth = (isSelected ? 1.8 : 1) / currentZoom;
          ctx.beginPath();
          ctx.arc(node.x, node.y, currentRadius + 8, 0, Math.PI * 2);
          ctx.stroke();

          // Satellite orb orbiting
          const satAngle = time * (isSelected ? 3.5 : 1.5);
          const satX = node.x + Math.cos(satAngle) * (currentRadius + 8);
          const satY = node.y + Math.sin(satAngle) * (currentRadius + 8);
          ctx.fillStyle = isSelected ? '#38bdf8' : node.color;
          ctx.beginPath();
          ctx.arc(satX, satY, (isSelected ? 3 : 2) / currentZoom, 0, Math.PI * 2);
          ctx.fill();
        }

        // Title Label
        const fontSize = Math.max(10, Math.min(15, 12 / currentZoom));
        ctx.font = `${isSelected ? 'bold ' : ''}${fontSize}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = isSelected ? '#ffffff' : 'rgba(226, 232, 240, 0.9)';
        ctx.fillText(node.title, node.x, node.y + currentRadius + (16 / currentZoom));

        // Subtitle: Category & Tier
        const subFontSize = Math.max(8, Math.min(12, 10 / currentZoom));
        ctx.font = `${subFontSize}px monospace`;
        ctx.fillStyle = `${node.color}dd`;
        const tierTag = isPulsar ? ' ★ PULSAR' : isRadiant ? ' • RADIANT' : '';
        ctx.fillText(`[${node.category.toUpperCase()}${tierTag}]`, node.x, node.y + currentRadius + (28 / currentZoom));
      });

      // 3e. Ghost placement indicator when in Add Mode
      if (ghostWorldPos && isAddMode) {
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5 / currentZoom;
        ctx.setLineDash([4 / currentZoom, 4 / currentZoom]);
        ctx.beginPath();
        ctx.arc(ghostWorldPos.x, ghostWorldPos.y, 22, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(56, 189, 248, 0.3)';
        ctx.beginPath();
        ctx.arc(ghostWorldPos.x, ghostWorldPos.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      // ==========================================
      // END WORLD SPACE LAYER
      // ==========================================

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [nodes, selectedNodeId, hoveredNodeId, activeCategoryFilter, theme, isAddMode, ghostWorldPos, screenToWorld]);

  // ==========================================
  // MOUSE & WHEEL HANDLERS (Desktop / EXE)
  // ==========================================
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
    const newZoom = Math.max(0.25, Math.min(3.5, zoomRef.current * zoomFactor));

    const newPanX = mouseX - (mouseX - panRef.current.x) * (newZoom / zoomRef.current);
    const newPanY = mouseY - (mouseY - panRef.current.y) * (newZoom / zoomRef.current);

    setZoom(newZoom);
    setPan({ x: newPanX, y: newPanY });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const world = screenToWorld(screenX, screenY);

    // If Add Star mode is active, directly place a star!
    if (isAddMode && e.button === 0) {
      onAddNodeAtPosition(world.x, world.y);
      setIsAddMode(false);
      setGhostWorldPos(null);
      return;
    }

    // Check if clicked a node
    const hitRadiusPadding = 12 / zoomRef.current;
    const clickedNode = nodes.find(node => {
      const dist = Math.hypot(node.x - world.x, node.y - world.y);
      return dist <= node.radius + hitRadiusPadding;
    });

    if (clickedNode && e.button === 0) {
      // Node Drag
      draggingNodeRef.current = {
        id: clickedNode.id,
        offsetWorldX: world.x - clickedNode.x,
        offsetWorldY: world.y - clickedNode.y,
        hasMoved: false
      };
      onSelectNode(clickedNode);
      audio.playCelestialChime(clickedNode.frequency);

      shockwavesRef.current.push({
        x: clickedNode.x,
        y: clickedNode.y,
        radius: clickedNode.radius,
        maxRadius: 130,
        alpha: 0.9,
        color: clickedNode.color
      });
    } else {
      // Background Pan Drag
      panningRef.current = {
        isPanning: true,
        startScreenX: screenX,
        startScreenY: screenY,
        startPanX: panRef.current.x,
        startPanY: panRef.current.y,
        hasMoved: false
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const world = screenToWorld(screenX, screenY);

    if (isAddMode) {
      setGhostWorldPos(world);
    }

    // Handle Node Dragging
    if (draggingNodeRef.current) {
      draggingNodeRef.current.hasMoved = true;
      onUpdateNodePosition(
        draggingNodeRef.current.id,
        world.x - draggingNodeRef.current.offsetWorldX,
        world.y - draggingNodeRef.current.offsetWorldY
      );
      return;
    }

    // Handle Map Panning
    if (panningRef.current && panningRef.current.isPanning) {
      const dx = screenX - panningRef.current.startScreenX;
      const dy = screenY - panningRef.current.startScreenY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        panningRef.current.hasMoved = true;
      }
      setPan({
        x: panningRef.current.startPanX + dx,
        y: panningRef.current.startPanY + dy
      });
      return;
    }

    // Hover detection in world space
    const hitRadiusPadding = 8 / zoomRef.current;
    const hoverNode = nodes.find(node => {
      const dist = Math.hypot(node.x - world.x, node.y - world.y);
      return dist <= node.radius + hitRadiusPadding;
    });
    setHoveredNodeId(hoverNode ? hoverNode.id : null);
  };

  const handleMouseUp = () => {
    draggingNodeRef.current = null;
    panningRef.current = null;
  };

  // Double Click: Quickly spawn star at world position
  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const world = screenToWorld(screenX, screenY);

    // Make sure we didn't double click an existing star
    const hitRadiusPadding = 16 / zoomRef.current;
    const clickedNode = nodes.find(node => {
      const dist = Math.hypot(node.x - world.x, node.y - world.y);
      return dist <= node.radius + hitRadiusPadding;
    });

    if (!clickedNode) {
      onAddNodeAtPosition(world.x, world.y);
    }
  };

  // Right Click: Quick Star Creation context
  const handleContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const world = screenToWorld(screenX, screenY);

    const hitRadiusPadding = 16 / zoomRef.current;
    const clickedNode = nodes.find(node => {
      const dist = Math.hypot(node.x - world.x, node.y - world.y);
      return dist <= node.radius + hitRadiusPadding;
    });

    if (!clickedNode) {
      onAddNodeAtPosition(world.x, world.y);
    }
  };

  // ==========================================
  // TOUCH HANDLERS (Android / Mobile)
  // ==========================================
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const screenX = touch.clientX - rect.left;
      const screenY = touch.clientY - rect.top;
      const world = screenToWorld(screenX, screenY);

      // Handle Add Mode tap
      if (isAddMode) {
        onAddNodeAtPosition(world.x, world.y);
        setIsAddMode(false);
        setGhostWorldPos(null);
        return;
      }

      // Check double tap
      const now = Date.now();
      const timeSinceLastTap = now - touchStateRef.current.lastTapTime;
      const distFromLastTap = Math.hypot(screenX - touchStateRef.current.startTouchX, screenY - touchStateRef.current.startTouchY);

      if (timeSinceLastTap < 320 && distFromLastTap < 30) {
        // Double tap confirmed: add node!
        if (touchStateRef.current.longPressTimer) {
          clearTimeout(touchStateRef.current.longPressTimer);
        }
        onAddNodeAtPosition(world.x, world.y);
        touchStateRef.current.lastTapTime = 0;
        return;
      }
      touchStateRef.current.lastTapTime = now;
      touchStateRef.current.startTouchX = screenX;
      touchStateRef.current.startTouchY = screenY;

      // Hit test node
      const hitRadiusPadding = 24 / zoomRef.current; // Large mobile hit target
      const clickedNode = nodes.find(node => {
        const dist = Math.hypot(node.x - world.x, node.y - world.y);
        return dist <= node.radius + hitRadiusPadding;
      });

      if (clickedNode) {
        touchStateRef.current.mode = 'dragNode';
        draggingNodeRef.current = {
          id: clickedNode.id,
          offsetWorldX: world.x - clickedNode.x,
          offsetWorldY: world.y - clickedNode.y,
          hasMoved: false
        };
        onSelectNode(clickedNode);
        audio.playCelestialChime(clickedNode.frequency);

        shockwavesRef.current.push({
          x: clickedNode.x,
          y: clickedNode.y,
          radius: clickedNode.radius,
          maxRadius: 140,
          alpha: 0.9,
          color: clickedNode.color
        });
      } else {
        // Empty space: Start Pan & start Long Press Timer for adding star
        touchStateRef.current.mode = 'pan';
        touchStateRef.current.startPanX = panRef.current.x;
        touchStateRef.current.startPanY = panRef.current.y;

        // Long press: 550ms triggers node creation
        if (touchStateRef.current.longPressTimer) {
          clearTimeout(touchStateRef.current.longPressTimer);
        }
        touchStateRef.current.longPressTimer = setTimeout(() => {
          if (touchStateRef.current.mode === 'pan') {
            onAddNodeAtPosition(world.x, world.y);
            touchStateRef.current.mode = 'none';
          }
        }, 550);
      }
    } else if (e.touches.length === 2) {
      // Cancel long press
      if (touchStateRef.current.longPressTimer) {
        clearTimeout(touchStateRef.current.longPressTimer);
      }
      draggingNodeRef.current = null;

      // Pinch to Zoom init
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const midX = (t1.clientX + t2.clientX) / 2 - rect.left;
      const midY = (t1.clientY + t2.clientY) / 2 - rect.top;

      touchStateRef.current.mode = 'pinch';
      touchStateRef.current.initialDist = dist;
      touchStateRef.current.initialZoom = zoomRef.current;
      touchStateRef.current.midScreenX = midX;
      touchStateRef.current.midScreenY = midY;
      touchStateRef.current.startPanX = panRef.current.x;
      touchStateRef.current.startPanY = panRef.current.y;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    if (e.touches.length === 1 && touchStateRef.current.mode === 'dragNode') {
      const touch = e.touches[0];
      const screenX = touch.clientX - rect.left;
      const screenY = touch.clientY - rect.top;
      const world = screenToWorld(screenX, screenY);

      if (draggingNodeRef.current) {
        draggingNodeRef.current.hasMoved = true;
        onUpdateNodePosition(
          draggingNodeRef.current.id,
          world.x - draggingNodeRef.current.offsetWorldX,
          world.y - draggingNodeRef.current.offsetWorldY
        );
      }
    } else if (e.touches.length === 1 && touchStateRef.current.mode === 'pan') {
      const touch = e.touches[0];
      const screenX = touch.clientX - rect.left;
      const screenY = touch.clientY - rect.top;
      const dx = screenX - touchStateRef.current.startTouchX;
      const dy = screenY - touchStateRef.current.startTouchY;

      // If moved, cancel long press
      if (Math.hypot(dx, dy) > 10 && touchStateRef.current.longPressTimer) {
        clearTimeout(touchStateRef.current.longPressTimer);
        touchStateRef.current.longPressTimer = null;
      }

      setPan({
        x: touchStateRef.current.startPanX + dx,
        y: touchStateRef.current.startPanY + dy
      });
    } else if (e.touches.length === 2 && touchStateRef.current.mode === 'pinch') {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const currentMidX = (t1.clientX + t2.clientX) / 2 - rect.left;
      const currentMidY = (t1.clientY + t2.clientY) / 2 - rect.top;

      if (touchStateRef.current.initialDist > 0) {
        const scaleFactor = dist / touchStateRef.current.initialDist;
        const newZoom = Math.max(0.25, Math.min(3.5, touchStateRef.current.initialZoom * scaleFactor));

        // Pan adjustment to keep pinch center anchored
        const panDx = currentMidX - touchStateRef.current.midScreenX;
        const panDy = currentMidY - touchStateRef.current.midScreenY;

        const newPanX = currentMidX - (touchStateRef.current.midScreenX - touchStateRef.current.startPanX) * (newZoom / touchStateRef.current.initialZoom) + panDx;
        const newPanY = currentMidY - (touchStateRef.current.midScreenY - touchStateRef.current.startPanY) * (newZoom / touchStateRef.current.initialZoom) + panDy;

        setZoom(newZoom);
        setPan({ x: newPanX, y: newPanY });
      }
    }
  };

  const handleTouchEnd = () => {
    if (touchStateRef.current.longPressTimer) {
      clearTimeout(touchStateRef.current.longPressTimer);
      touchStateRef.current.longPressTimer = null;
    }
    touchStateRef.current.mode = 'none';
    draggingNodeRef.current = null;
  };

  // Zoom button triggers
  const handleZoomIn = () => {
    const canvas = canvasRef.current;
    const midX = canvas ? canvas.width / 2 : window.innerWidth / 2;
    const midY = canvas ? canvas.height / 2 : window.innerHeight / 2;
    const newZoom = Math.min(3.5, zoomRef.current * 1.3);
    const newPanX = midX - (midX - panRef.current.x) * (newZoom / zoomRef.current);
    const newPanY = midY - (midY - panRef.current.y) * (newZoom / zoomRef.current);
    setZoom(newZoom);
    setPan({ x: newPanX, y: newPanY });
    audio.playCelestialChime(659);
  };

  const handleZoomOut = () => {
    const canvas = canvasRef.current;
    const midX = canvas ? canvas.width / 2 : window.innerWidth / 2;
    const midY = canvas ? canvas.height / 2 : window.innerHeight / 2;
    const newZoom = Math.max(0.25, zoomRef.current / 1.3);
    const newPanX = midX - (midX - panRef.current.x) * (newZoom / zoomRef.current);
    const newPanY = midY - (midY - panRef.current.y) * (newZoom / zoomRef.current);
    setZoom(newZoom);
    setPan({ x: newPanX, y: newPanY });
    audio.playCelestialChime(392);
  };

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onDoubleClick={handleDoubleClick}
        onContextMenu={handleContextMenu}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`absolute inset-0 w-full h-full block touch-none ${
          isAddMode
            ? 'cursor-crosshair'
            : hoveredNodeId
            ? 'cursor-pointer'
            : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Map Navigation & Node Creation HUD (Floating on bottom right) */}
      <div className="absolute top-20 right-6 z-20 flex flex-col items-end gap-2.5 pointer-events-none">
        {/* Navigation Toolbar */}
        <div className="glass-panel p-1.5 rounded-2xl border border-white/10 shadow-2xl flex flex-col gap-1.5 pointer-events-auto backdrop-blur-xl">
          {/* Drop Star Mode Toggle */}
          <button
            onClick={() => {
              setIsAddMode(!isAddMode);
              if (!isAddMode) audio.playCelestialChime(528);
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
              isAddMode
                ? 'bg-sky-500 text-slate-950 font-bold shadow-lg shadow-sky-500/30 animate-pulse'
                : 'text-sky-300 hover:text-white hover:bg-white/10'
            }`}
            title="Click anywhere on the map to add a star"
          >
            {isAddMode ? <Check className="w-4 h-4 stroke-[2.5]" /> : <Plus className="w-4 h-4" />}
            <span className="hidden sm:inline">{isAddMode ? 'Drop Active' : 'Add Star'}</span>
          </button>

          <div className="w-full h-px bg-white/10 my-0.5" />

          {/* Zoom In */}
          <button
            onClick={handleZoomIn}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition"
            title="Zoom In (Scroll up / Pinch)"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          {/* Zoom Percentage / Reset */}
          <button
            onClick={() => {
              setZoom(1.0);
              audio.playCelestialChime(440);
            }}
            className="px-2 py-1 rounded-lg text-[10px] font-mono font-semibold text-slate-400 hover:text-white hover:bg-white/10 transition text-center"
            title="Click to reset zoom to 100%"
          >
            {Math.round(zoom * 100)}%
          </button>

          {/* Zoom Out */}
          <button
            onClick={handleZoomOut}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition"
            title="Zoom Out (Scroll down / Pinch)"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <div className="w-full h-px bg-white/10 my-0.5" />

          {/* Center Cosmos / Recenter */}
          <button
            onClick={centerOnCosmos}
            className="p-2 rounded-xl text-slate-300 hover:text-sky-300 hover:bg-white/10 transition"
            title="Center View on Constellations"
          >
            <Compass className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Helper Pill */}
        {showNavHint && (
          <div className="glass-panel px-3 py-1.5 rounded-xl border border-white/10 text-[11px] text-slate-300 flex items-center gap-2 pointer-events-auto shadow-lg animate-in fade-in duration-300">
            <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>
              {isAddMode
                ? 'Click/tap anywhere to place your star'
                : 'Drag map to explore • Double-click/tap to add star'}
            </span>
            <button
              onClick={() => setShowNavHint(false)}
              className="text-slate-400 hover:text-white ml-1 text-xs"
            >
              ×
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
