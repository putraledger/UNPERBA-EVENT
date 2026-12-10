"use client";

import React, {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  CSSProperties,
} from "react";

export type GlassMaterial = "regular" | "clear" | "prism";

export interface LiquidGlassProps {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  style?: CSSProperties;
  /** Material preset inspired by Apple iOS 26 / liqui.design / Glass-HQ */
  material?: GlassMaterial;
  /** Enable real Canvas-baked SDF Meniscus edge refraction (Blink/Chromium) */
  refract?: boolean;
  /** Enable subtle RGB edge dispersion (heavy 3-pass GPU; keep false for 60fps UI) */
  dispersion?: boolean;
  /** Enable zero-rerender mouse-tracking directional specular rim */
  interactive?: boolean;
  /** Optical bezel width in px for SDF edge bending */
  bezelWidth?: number;
  /** Refraction displacement strength */
  strength?: number;
  /** Override corner radius in px (auto-read from computed borderRadius if omitted) */
  radius?: number;
  as?: "div" | "section" | "nav" | "aside" | "header" | "article";
}

// Cache baked half-res SDF meniscus maps by geometry key
const mapCache = new Map<string, string>();

/**
 * Generates a Half-Resolution (0.5x) Quadrant-Mirrored Rounded-Rect SDF + Meniscus Lip
 * displacement map (samasante/liquid-glass physics).
 *
 * Baking at 0.5x uses 4x fewer pixels and 4x faster GPU texture sampling while remaining
 * optically smooth when stretched across the filter region.
 */
function generateMeniscusDisplacementMap(
  width: number,
  height: number,
  borderRadius: number,
  bezelWidth: number
): string {
  const scale = 0.5;
  const w = Math.max(16, Math.min(Math.round(width * scale), 480));
  const h = Math.max(16, Math.min(Math.round(height * scale), 480));
  const r = Math.max(0, Math.min(borderRadius * scale, Math.min(w, h) / 2));
  const bz = Math.max(5, Math.min(bezelWidth * scale, Math.min(w, h) * 0.42));

  const cacheKey = `${w}x${h}_r${Math.round(r)}_b${Math.round(bz)}`;
  const cached = mapCache.get(cacheKey);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const imgData = ctx.createImageData(w, h);
  const data = imgData.data;

  // Fill neutral base (R=128, G=128, B=128, A=255)
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 128;
    data[i + 1] = 128;
    data[i + 2] = 128;
    data[i + 3] = 255;
  }

  const halfW = w / 2;
  const halfH = h / 2;
  const innerW = Math.max(0, halfW - r);
  const innerH = Math.max(0, halfH - r);

  const qW = Math.ceil(halfW);
  const qH = Math.ceil(halfH);

  for (let y = 0; y < qH; y++) {
    const py = halfH - (y + 0.5);
    const dyBox = py - innerH;
    const clampedDy = dyBox > 0 ? dyBox : 0;

    for (let x = 0; x < qW; x++) {
      const px = halfW - (x + 0.5);
      const dxBox = px - innerW;
      const clampedDx = dxBox > 0 ? dxBox : 0;

      let sdf: number;
      let nx = 0;
      let ny = 0;

      if (clampedDx > 0 || clampedDy > 0) {
        const cornerDist = Math.hypot(clampedDx, clampedDy);
        sdf = cornerDist - r;
        if (cornerDist > 0.0001) {
          nx = clampedDx / cornerDist;
          ny = clampedDy / cornerDist;
        }
      } else {
        const distX = innerW - px + r;
        const distY = innerH - py + r;
        if (distX < distY) {
          sdf = -distX;
          nx = 1;
          ny = 0;
        } else {
          sdf = -distY;
          nx = 0;
          ny = 1;
        }
      }

      const d = -sdf;
      if (d <= 0 || d >= bz) continue;

      const s = d / bz;
      // Smooth meniscus curve: 0 at outer border, peaks at 1/3 inside bezel, 0 at inner edge
      const meniscus = 6.75 * s * s * (1 - s);
      const magnitude = Math.min(1, meniscus * 0.92);

      const dispX = -nx * magnitude;
      const dispY = -ny * magnitude;

      const rTL = Math.round(128 + dispX * 127);
      const gTL = Math.round(128 + dispY * 127);
      const rTR = Math.round(128 - dispX * 127);
      const gBL = Math.round(128 - dispY * 127);

      const mx = w - 1 - x;
      const my = h - 1 - y;

      const idxTL = (y * w + x) * 4;
      data[idxTL] = rTL;
      data[idxTL + 1] = gTL;

      const idxTR = (y * w + mx) * 4;
      data[idxTR] = rTR;
      data[idxTR + 1] = gTL;

      const idxBL = (my * w + x) * 4;
      data[idxBL] = rTL;
      data[idxBL + 1] = gBL;

      const idxBR = (my * w + mx) * 4;
      data[idxBR] = rTR;
      data[idxBR + 1] = gBL;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const url = canvas.toDataURL("image/png");

  if (mapCache.size > 60) {
    const firstKey = mapCache.keys().next().value;
    if (firstKey) mapCache.delete(firstKey);
  }
  mapCache.set(cacheKey, url);
  return url;
}

/**
 * SSR-safe Blink feature detection for `backdrop-filter: url(#svg-filter)`.
 */
function useSupportsBackdropUrl(): boolean {
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const ua = navigator.userAgent;
    const isIOS =
      /iP(ad|hone|od)/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isChromium =
      /Chrome|Chromium|Edg|OPR/.test(ua) && !/Firefox/.test(ua) && !isIOS;
    if (isChromium) {
      setSupported(true);
    }
  }, []);

  return supported;
}

export default function LiquidGlass({
  children,
  className = "",
  contentClassName = "",
  style,
  material = "regular",
  refract = false,
  dispersion = false,
  interactive = true,
  bezelWidth = 22,
  strength = 18,
  radius,
  as = "div",
}: LiquidGlassProps) {
  const rawId = useId();
  const filterId = useMemo(
    () => `lq-refract-${rawId.replace(/[^a-zA-Z0-9]/g, "")}`,
    [rawId]
  );

  const hostRef = useRef<HTMLElement | null>(null);
  const rimRef = useRef<HTMLSpanElement | null>(null);
  const rafMoveRef = useRef<number>(0);

  const supportsBackdropUrl = useSupportsBackdropUrl();
  const [dims, setDims] = useState<{ w: number; h: number; r: number } | null>(
    null
  );
  const [mapUrl, setMapUrl] = useState<string>("");

  // Measure host size & computed border-radius via ResizeObserver (quantized to 4px)
  useEffect(() => {
    if (!refract || !supportsBackdropUrl) return;
    const el = hostRef.current;
    if (!el) return;

    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        if (rect.width < 12 || rect.height < 12) return;
        const computedR =
          radius !== undefined
            ? radius
            : parseFloat(getComputedStyle(el).borderTopLeftRadius) || 20;
        const nw = Math.round(rect.width / 4) * 4;
        const nh = Math.round(rect.height / 4) * 4;
        const nr = Math.round(Math.min(computedR, Math.min(nw, nh) / 2));
        setDims((prev) => {
          if (prev && prev.w === nw && prev.h === nh && prev.r === nr) {
            return prev;
          }
          return { w: nw, h: nh, r: nr };
        });
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [refract, supportsBackdropUrl, radius]);

  // Bake half-res SDF meniscus displacement PNG when geometry changes
  useEffect(() => {
    if (!dims || !refract || !supportsBackdropUrl) return;
    const url = generateMeniscusDisplacementMap(
      dims.w,
      dims.h,
      dims.r,
      bezelWidth
    );
    setMapUrl(url);
  }, [dims, refract, supportsBackdropUrl, bezelWidth]);

  // Cleanup any pending mousemove rAF on unmount
  useEffect(() => {
    return () => cancelAnimationFrame(rafMoveRef.current);
  }, []);

  // ZERO-RERENDER Imperative Specular Rim Light Tracking (locked 60/120fps)
  function handleMouseMove(e: React.MouseEvent<HTMLElement>) {
    if (!interactive || !rimRef.current) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    const target = e.currentTarget;

    cancelAnimationFrame(rafMoveRef.current);
    rafMoveRef.current = requestAnimationFrame(() => {
      if (!rimRef.current) return;
      const rect = target.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((clientY - rect.top) / rect.height - 0.5) * 2;
      const angle = Math.round(135 + nx * 36 + ny * 16);
      rimRef.current.style.setProperty("--lq-rim-angle", `${angle}deg`);
      rimRef.current.style.opacity = "1";
    });
  }

  function handleMouseLeave() {
    if (!interactive || !rimRef.current) return;
    cancelAnimationFrame(rafMoveRef.current);
    rimRef.current.style.setProperty("--lq-rim-angle", "135deg");
    rimRef.current.style.opacity = "0.84";
  }

  const Tag = as;
  const activeRefract =
    refract && supportsBackdropUrl && Boolean(mapUrl) && Boolean(dims);

  const dispSpread = strength * 0.14;

  return (
    <Tag
      ref={hostRef as React.RefObject<never>}
      onMouseMove={interactive ? handleMouseMove : undefined}
      onMouseLeave={interactive ? handleMouseLeave : undefined}
      style={style}
      className={`lq-glass lq-glass--${material} ${className}`}
    >
      {/* Hidden Single-Pass Fast Optical SVG Filter */}
      {activeRefract && dims && (
        <svg
          aria-hidden="true"
          width="0"
          height="0"
          className="pointer-events-none absolute w-0 h-0 overflow-hidden"
        >
          <defs>
            <filter
              id={filterId}
              x="0"
              y="0"
              width={dims.w}
              height={dims.h}
              filterUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
            >
              <feFlood floodColor="rgb(128,128,128)" result="neutral" />
              <feImage
                href={mapUrl}
                x="0"
                y="0"
                width={dims.w}
                height={dims.h}
                preserveAspectRatio="none"
                result="dispMapRaw"
              />
              <feComposite
                in="dispMapRaw"
                in2="neutral"
                operator="over"
                result="dispMap"
              />

              {dispersion ? (
                <>
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="dispMap"
                    scale={strength + dispSpread}
                    xChannelSelector="R"
                    yChannelSelector="G"
                    result="dispR"
                  />
                  <feColorMatrix
                    in="dispR"
                    type="matrix"
                    values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
                    result="chanR"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="dispMap"
                    scale={strength}
                    xChannelSelector="R"
                    yChannelSelector="G"
                    result="dispG"
                  />
                  <feColorMatrix
                    in="dispG"
                    type="matrix"
                    values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
                    result="chanG"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="dispMap"
                    scale={Math.max(0, strength - dispSpread)}
                    xChannelSelector="R"
                    yChannelSelector="G"
                    result="dispB"
                  />
                  <feColorMatrix
                    in="dispB"
                    type="matrix"
                    values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
                    result="chanB"
                  />
                  <feComposite
                    in="chanR"
                    in2="chanG"
                    operator="arithmetic"
                    k2="1"
                    k3="1"
                    result="chanRG"
                  />
                  <feComposite
                    in="chanRG"
                    in2="chanB"
                    operator="arithmetic"
                    k2="1"
                    k3="1"
                  />
                </>
              ) : (
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="dispMap"
                  scale={strength}
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              )}
            </filter>
          </defs>
        </svg>
      )}

      {/* Layer 0A: Universal Frost Backdrop */}
      <span aria-hidden="true" className="lq-layer lq-layer--frost" />

      {/* Layer 0B: Fast Single-Pass Optical Edge Refraction (Blink only) */}
      {activeRefract && (
        <span
          aria-hidden="true"
          className="lq-layer lq-layer--refract"
          style={{
            backdropFilter: `url(#${filterId})`,
            WebkitBackdropFilter: `url(#${filterId})`,
          }}
        />
      )}

      {/* Layer 1: Neutral Crystal Tint Veil */}
      <span aria-hidden="true" className="lq-layer lq-layer--tint" />

      {/* Layer 2: Zero-Rerender Directional Mask-Composite Specular Rim */}
      <span
        ref={rimRef}
        aria-hidden="true"
        className="lq-layer lq-layer--rim"
        style={{ opacity: 0.84 }}
      />

      {/* Layer 3: Crisp Foreground Content */}
      <div className={`relative z-10 ${contentClassName}`}>{children}</div>
    </Tag>
  );
}
