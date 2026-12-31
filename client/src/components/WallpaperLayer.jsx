import React, { useEffect, useRef } from 'react';
import { WallpaperEngine } from '../core/wallpaperEngine.js';
import { getBlobRecord } from '../core/indexedDb.js';
import { useDesktop } from '../context/DesktopContext.jsx';

export function WallpaperLayer() {
  const { prefs } = useDesktop();
  const gradientRef = useRef(null);
  const imageRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const objectUrlRef = useRef(null);

  useEffect(() => {
    const engine = new WallpaperEngine({
      gradientEl: gradientRef.current,
      imageEl: imageRef.current,
      canvasEl: canvasRef.current
    });
    engine.init();
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function sync() {
      const engine = engineRef.current;
      if (!engine) return;
      const wp = { ...(prefs.wallpaper || {}) };
      if (wp.type === 'image' && wp.imageId) {
        const rec = await getBlobRecord(wp.imageId);
        if (cancelled) return;
        if (rec?.blob) {
          if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
          objectUrlRef.current = URL.createObjectURL(rec.blob);
          wp.imageSrc = objectUrlRef.current;
        } else {
          wp.type = 'preset';
          wp.presetId = wp.presetId || 'nebula';
        }
      } else if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      const animate = prefs.animations !== false && !prefs.reducedMotion;
      engine.apply(wp, { animate, intensity: prefs.animationIntensity ?? 1 });
    }
    sync();
    return () => {
      cancelled = true;
    };
  }, [prefs.wallpaper, prefs.animations, prefs.reducedMotion, prefs.animationIntensity]);

  return (
    <div id="wallpaper-layer" className="wallpaper-layer" aria-hidden="true">
      <div id="wallpaper-gradient" ref={gradientRef} className="wallpaper-gradient" />
      <div id="wallpaper-image" ref={imageRef} className="wallpaper-image" />
      <canvas id="wallpaper-canvas" ref={canvasRef} className="wallpaper-canvas" />
      <div className="ambient-orb ambient-orb-1" />
      <div className="ambient-orb ambient-orb-2" />
      <div className="ambient-orb ambient-orb-3" />
      <div className="wallpaper-vignette" />
    </div>
  );
}
