import { useEffect, useRef, useState } from "react";
import { geoOrthographic, geoPath, geoGraticule10 } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/land-50m.json";
import { api, isTauri } from "../../services/tauri";
import styles from "../../pages/HomePage.module.css";

/** Frame lines, rails and small markers behind the panels (1536 x 1024 canvas). */
export function Frame() {
  const lines = [
    "M20 120V40L42 20H196L214 38", "M214 38H548L562 52", "M990 52L1004 38H1300L1318 20H1500L1518 40V130",
    "M562 66H600L612 74H928L940 66H975", "M20 140V640", "M1518 150V720",
    "M300 98H430L446 82H520", "M1020 98H1100", "M180 586L196 570H330", "M510 700L540 730V790",
    "M1030 560L1014 576V720", "M400 908L420 890H640L652 902H884L896 890H1110L1130 908",
    "M360 960L392 996H1150L1182 960", "M470 1008H640", "M900 1008H1070", "M230 1000H330L346 1012",
    "M520 776L548 758H640", "M890 758H976L1004 776",
  ];
  return (
    <svg className={styles.frame} viewBox="0 0 1536 1024" preserveAspectRatio="none" aria-hidden>
      {lines.map((d) => <path key={d} d={d} />)}
      {lines.filter((_, i) => i % 3 === 0).map((d, i) => (
        <path key={`r${d}`} d={d} className={styles.runner} pathLength={100} style={{ animationDelay: `${i * 0.7}s` }} />
      ))}
      {[0, 1, 2].flatMap((x) => [0, 1].map((y) => (
        <circle key={`${x}${y}`} cx={868 + x * 28} cy={112 + y * 20} r="7" className={styles.blinkDot} style={{ animationDelay: `${(x + y) * 0.3}s` }} />
      )))}
      {Array.from({ length: 34 }, (_, i) => (
        <rect key={i} x={(i * 263) % 1500 + 14} y={(i * 419) % 990 + 16} width="3" height="3" className={styles.spark} style={{ animationDelay: `${(i % 11) * 0.45}s` }} />
      ))}
      <path d="M636 199V214M1000 210l24-24h60M500 210l-24-24h-30M762 162v34M762 744v26" />
    </svg>
  );
}

const ring = (r: number) => ({ cx: 260, cy: 260, r });
const arc = (r: number, from: number, to: number) => {
  const p = (deg: number) => `${260 + r * Math.cos((deg * Math.PI) / 180)} ${260 + r * Math.sin((deg * Math.PI) / 180)}`;
  return `M${p(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${p(to)}`;
};

export function Core() {
  return (
    <svg viewBox="0 0 520 520" aria-hidden>
      <circle {...ring(258)} className={styles.spin} strokeDasharray="1 11" strokeWidth="4" />
      <circle {...ring(244)} opacity=".35" />
      <g className={styles.spinBack}>
        <path d={arc(232, 10, 70)} /><path d={arc(232, 130, 150)} /><path d={arc(232, 200, 300)} />
        <circle cx="492" cy="260" r="4" className={styles.dot} /><circle cx="28" cy="260" r="3" className={styles.dot} />
      </g>
      <g className={styles.glowRing}>
        <path d={arc(214, 195, 262)} /><path d={arc(214, 280, 355)} /><path d={arc(214, 38, 82)} /><path d={arc(214, 112, 170)} />
      </g>
      <circle {...ring(204)} opacity=".5" />
      <g className={styles.spinFast}><path d={arc(196, 0, 34)} strokeWidth="5" /><path d={arc(196, 180, 214)} strokeWidth="5" /></g>
      <circle {...ring(182)} className={styles.spinBack} strokeDasharray="2 4" strokeWidth="10" opacity=".35" />
      <circle {...ring(166)} className={styles.spin} strokeDasharray="70 14 4 14" strokeWidth="2" />
      <circle {...ring(150)} opacity=".25" />
      <g className={styles.spinSlowBack}>
        <path d={arc(140, 20, 110)} strokeWidth="6" opacity=".55" /><path d={arc(140, 200, 250)} strokeWidth="6" opacity=".55" />
      </g>
      <circle {...ring(126)} className={styles.spin} strokeDasharray="1 6" strokeWidth="7" opacity=".45" />
      <circle {...ring(112)} opacity=".3" />
      <circle {...ring(112)} className={styles.pulse} />
      <circle {...ring(112)} className={styles.pulse} style={{ animationDelay: "1.6s" }} />
      <path d="M260 2v30M260 488v30M2 260h30M488 260h30" opacity=".6" />
    </svg>
  );
}

const LAND = feature(world as any, (world as any).objects.land) as any;
const HOME: [number, number] = [2.3522, 48.8566];

/** The real world (Natural Earth map, bundled so it works offline), turning slowly. */
export function Globe() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const projection = geoOrthographic().translate([220, 220]).scale(214).clipAngle(90);
    const path = geoPath(projection, ctx);
    const grid = geoGraticule10();
    const ocean = ctx.createRadialGradient(150, 140, 20, 220, 220, 214);
    ocean.addColorStop(0, "#2b2b2b");
    ocean.addColorStop(1, "#050505");
    let frame = 0;
    let last = 0;
    const draw = (t: number) => {
      frame = requestAnimationFrame(draw);
      if (t - last < 40) return; // 25 frames a second is plenty for a slow turn
      last = t;
      // one full turn every 80 seconds, starting over Europe
      projection.rotate([-HOME[0] + t * 0.0045, -20]);
      ctx.clearRect(0, 0, 440, 440);
      ctx.beginPath(); path({ type: "Sphere" }); ctx.fillStyle = ocean; ctx.fill();
      ctx.beginPath(); path(grid); ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); path(LAND); ctx.fillStyle = "#a8a8a8"; ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); path({ type: "Sphere" }); ctx.strokeStyle = "#e6e6e6"; ctx.lineWidth = 2.5; ctx.stroke();
      // Paris marker, hidden while on the far side
      ctx.beginPath();
      if (path({ type: "Point", coordinates: HOME }) !== undefined) {
        ctx.fillStyle = "#fff"; ctx.shadowColor = "#fff"; ctx.shadowBlur = 14 + 8 * Math.sin(t / 250); ctx.fill();
        ctx.shadowBlur = 0;
      }
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={ref} width={440} height={440} />;
}

/** Sweeping radar: one blip per device seen on the local network, plus live ping. */
export function NetworkRadar() {
  const [devices, setDevices] = useState<number | null>(null);
  const [ping, setPing] = useState<number | null>(null);

  useEffect(() => {
    const scan = () => {
      if (isTauri())
        api
          .runPowershell("@(Get-NetNeighbor -AddressFamily IPv4 | Where-Object { $_.State -in 'Reachable','Stale' }).Count")
          .then((out) => setDevices(Number(out) || 0))
          .catch(() => setDevices(null));
    };
    const measure = () => {
      const start = performance.now();
      fetch("https://api.open-meteo.com/v1/forecast?latitude=0&longitude=0", { cache: "no-store" })
        .then(() => setPing(Math.round(performance.now() - start)))
        .catch(() => setPing(null));
    };
    scan();
    measure();
    const a = setInterval(scan, 30000);
    const b = setInterval(measure, 30000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, []);

  const link = (navigator as any).connection?.downlink;
  // spread the blips evenly; a blip lights up as the sweep passes its angle
  const blips = Array.from({ length: Math.min(devices ?? 0, 16) }, (_, i) => {
    const angle = (i * 137.5) % 360;
    const r = 30 + ((i * 29) % 58);
    const rad = ((angle - 90) * Math.PI) / 180;
    return { x: 100 + r * Math.cos(rad), y: 100 + r * Math.sin(rad), delay: (angle / 360) * 4 - 4 };
  });

  return (
    <>
      <b className={styles.radarTitle} style={{ left: 1180, top: 724 }}>NETWORK RADAR</b>
      <dl className={styles.netStats} style={{ left: 1200, top: 744 }}>
        <dt>DEVICES</dt><dd>{devices ?? "--"}</dd>
        <dt>PING</dt><dd>{ping === null ? "--" : `${ping} MS`}</dd>
        <dt>LINK</dt><dd>{link ? `${link} MB/S` : "--"}</dd>
      </dl>
      <div className={styles.radar} style={{ left: 1366, top: 716, width: 146, height: 146 }}>
        <div className={styles.sweep} />
        <svg viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="97" strokeDasharray="1 7.45" strokeWidth="6" />
          {[92, 68, 44, 20].map((r) => <circle key={r} cx="100" cy="100" r={r} />)}
          <path d="M8 100H192M100 8V192M35 35L165 165M165 35L35 165" opacity=".35" />
          {blips.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3.5" className={styles.blip} style={{ animationDelay: `${p.delay}s` }} />)}
          <circle cx="100" cy="100" r="4" className={styles.blipCore} />
        </svg>
      </div>
    </>
  );
}
