"use client";
/* 나만의 워크플로우: 사랑방 회의.
   집은 앞 장면과 같은 Blender 모델의 단면이고, 봇은 그 위에서 벽 속 길을 따라 움직이는 SignalOrb 다. */
import { BASE } from "@/lib/base";
import { useCallback, useEffect, useRef, useState, type ComponentType, type MouseEvent } from "react";
import { BOTS, CAMERA, CLOSING, COPY, DREAM, EDGES, EYE, MAIL, MAPPING, NODES, PLAN, PROJECTOR, REAL, TALK, route, type Pt } from "@/lib/sarang";
import { CHANNEL, type Msg } from "@/lib/deck";
import type { ViewProps } from "./Scenes";
import RawOrb from "./ui/SignalOrb";

const Orb = RawOrb as unknown as ComponentType<{ state: string; size: string; color: string; highlight: string; paused: boolean; followPointer: boolean; speed?: number; ariaLabel: string }>;
const REDUCED = "(prefers-reduced-motion: reduce)";
const CALLED = "아늑";
const LABEL = "나만의 워크플로우 · 나의 구상";

/** 벽 속 길을 따라 봇을 옮긴다. 도중에 다시 불리면 향하던 갈림길에서 새 길을 잡는다. */
function useBots(view: number, on: boolean, replay: number, who: string) {
  const els = useRef<Record<string, HTMLDivElement | null>>({});
  const st = useRef<Record<string, { at: Pt; node: string; k: number }>>({});
  const raf = useRef(0);
  const seen = useRef(false);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    if (!on) { seen.current = false; return; }
    const instant = matchMedia(REDUCED).matches || !seen.current && view > 1;
    const first = !seen.current;
    seen.current = true;
    const trips = BOTS.map((b) => {
      const s = (st.current[b.id] ??= { at: NODES.UM, node: "UM", k: 0.5 });
      if (first && view <= 1) { s.at = NODES.UM; s.node = "UM"; }
      const called = b.id === who && (view === 5 || view === 6);
      if (called && replay) { s.at = NODES[b.home]; s.node = b.home; s.k = 0.5; }
      const meet = view === 7 || view === 8;
      const goal = view === 0 ? "UM" : called ? "S2" : meet ? "S2" : b.home;
      const pts: Pt[] = [s.at, ...route(s.node, goal).map((n) => NODES[n])];
      if (called) pts.push(PROJECTOR, EYE);
      if (meet) pts.push(b.seat);
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      s.node = goal;
      return { b, s, pts, cum, len: cum[cum.length - 1], k0: s.k, k1: called ? 1 : b.id === "좌장" && meet ? 0.6 : 0.5 };
    });
    const far = Math.max(...trips.map((t) => t.len));
    const dur = instant ? 0 : far < 0.5 ? 0 : Math.min(1700, 500 + far * 12);
    const delay = dur && (view === 5 && !replay) ? 900 : dur && replay ? 500 : 0;
    const t0 = performance.now() + delay;
    setMoving(dur > 0);
    cancelAnimationFrame(raf.current);
    const step = (now: number) => {
      const p = dur ? Math.min(1, Math.max(0, (now - t0) / dur)) : 1;
      const e = p * p * (3 - 2 * p);
      for (const { b, s, pts, cum, len, k0, k1 } of trips) {
        const d = e * len;
        let i = 1;
        while (i < cum.length - 1 && cum[i] < d) i++;
        const span = cum[i] - cum[i - 1] || 1;
        const f = len ? Math.min(1, (d - cum[i - 1]) / span) : 1;
        s.at = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
        s.k = k0 + (k1 - k0) * Math.max(0, (e - 0.8) / 0.2);
        const el = els.current[b.id];
        if (el) {
          el.style.transform = `translate(${s.at[0]}rem, ${s.at[1]}rem)`;
          (el.firstElementChild as HTMLElement).style.transform = `translate(-50%, -50%) scale(${s.k})`;
        }
      }
      if (p < 1) raf.current = requestAnimationFrame(step);
      else setMoving(false);
    };
    step(performance.now());
    return () => cancelAnimationFrame(raf.current);
  }, [view, on, replay, who]);

  return { els, st, moving };
}

const line = (names: string[], extra: Pt[] = []) => "M" + [...names.map((n) => NODES[n]), ...extra].map((p) => p.join(" ")).join("L");

export function Sarang({ b, flow, on = false, near = false }: ViewProps) {
  if (flow) return <SarangFlow />;
  return near ? <SarangStage b={b} on={on} /> : null;
}

function SarangStage({ b, on }: { b: number; on: boolean }) {
  const [demo, setDemo] = useState({ beat: -1, n: 0, who: CALLED });
  const [knock, setKnock] = useState<Pt | null>(null);
  const [answer, setAnswer] = useState(-1);
  const [talking, setTalking] = useState(false);
  const [mic, setMic] = useState(false);
  const [zoom, setZoom] = useState(1);
  const sense = useRef(0.5);
  const world = useRef<HTMLDivElement>(null);

  const demoing = demo.beat === b;
  const view = demoing && b !== 6 ? 5 : b;
  const calling = view === 5 || view === 6;
  const { els, moving } = useBots(view, on, demoing ? demo.n : 0, demoing ? demo.who : CALLED);
  const who = demoing ? demo.who : CALLED;

  const call = useCallback((at?: Pt) => {
    setKnock(at ?? null);
    setAnswer(-1);
    const near = at && [...BOTS].sort((x, y) => Math.hypot(NODES[x.home][0] - at[0], NODES[x.home][1] - at[1]) - Math.hypot(NODES[y.home][0] - at[0], NODES[y.home][1] - at[1]))[0].id;
    setDemo((d) => ({ beat: b, n: d.n + 1, who: near || CALLED }));
  }, [b]);
  const ask = useCallback((k: number) => {
    if (b !== 6 && !demoing) return;
    setAnswer(k);
  }, [b, demoing]);

  // 비트를 떠나면 데모는 사라지고 비트의 상태로 돌아간다
  useEffect(() => { setDemo({ beat: -1, n: 0, who: CALLED }); setAnswer(-1); setKnock(null); }, [b, on]);

  // 말하는 동안에만 밝기가 변한다
  useEffect(() => {
    if (!on || matchMedia(REDUCED).matches) { setTalking(false); return; }
    const t0 = setTimeout(() => setTalking(true), view === 5 ? 2500 : view === 7 ? 1900 : 300);
    const t1 = setTimeout(() => setTalking(false), view === 5 ? 5000 : view === 7 ? 4800 : 3300);
    return () => { clearTimeout(t0); clearTimeout(t1); setTalking(false); };
  }, [view, on, answer, demo.n]);

  // 화면 비율이 달라도 집이 화면을 꽉 채운다
  useEffect(() => {
    const fit = () => { const r = Math.min(innerWidth / 192, innerHeight / 108); setZoom(Math.max(innerWidth / 192, innerHeight / 108) / r); };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    if (!on) return;
    const act = (key: string) => {
      if (key === "c") call();
      else if (key === "m") setMic((v) => !v);
      else if (/^[123]$/.test(key)) ask(Number(key) - 1);
    };
    const key = (e: KeyboardEvent) => { if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) act(e.code === "KeyC" ? "c" : e.code === "KeyM" ? "m" : e.key); };
    addEventListener("keydown", key);
    const ch = new BroadcastChannel(CHANNEL);
    ch.onmessage = (e: MessageEvent<Msg>) => {
      if (e.data.type === "demo") act(e.data.key);
      if (e.data.type === "sense") sense.current = e.data.v;
    };
    return () => { removeEventListener("keydown", key); ch.close(); };
  }, [on, call, ask]);

  // 박수 두 번: 짧고 큰 소리가 0.6초 안에 두 번
  const callRef = useRef(call);
  callRef.current = call;
  useEffect(() => {
    if (!on) { setMic(false); return; }
    if (!mic) return;
    let gone = false, timer = 0, stream: MediaStream | undefined, ctx: AudioContext | undefined;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        if (gone) { stream.getTracks().forEach((t) => t.stop()); return; }
        ctx = new AudioContext();
        const an = ctx.createAnalyser();
        an.fftSize = 1024;
        ctx.createMediaStreamSource(stream).connect(an);
        const buf = new Float32Array(an.fftSize);
        let last = 0, loud = false;
        timer = window.setInterval(() => {
          an.getFloatTimeDomainData(buf);
          let peak = 0;
          for (const v of buf) peak = Math.max(peak, Math.abs(v));
          const limit = 0.75 - 0.6 * sense.current;
          const now = performance.now();
          if (peak > limit && !loud && now - last > 110) {
            if (now - last < 600) { last = 0; callRef.current(); } else last = now;
          }
          loud = peak > limit * 0.6;
        }, 15);
      } catch { if (!gone) setMic(false); }
    })();
    return () => { gone = true; clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); ctx?.close(); };
  }, [mic, on]);

  const tap = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("button, .sr-panel") || view === 9) return;
    const box = world.current!.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 192, y = ((e.clientY - box.top) / box.height) * 108;
    if (x > 69 && x < 180 && y > 12 && y < 97) call([x, y]);
  };

  const cam = CAMERA[view];
  const show = (...v: number[]) => (v.includes(view) ? "is-on" : "");
  const speaker = (id: string) => talking && (calling ? id === who : view === 4 ? ["푸름", "알뜰", "아늑", "튼튼"].includes(id) : view === 7 ? id === "좌장" : false);
  const answerText = answer >= 0 ? TALK[answer][1] : view === 6 ? "" : "네, 부르셨어요?";
  const title = COPY[view];

  return (
    <div className="sr" onClick={tap} data-view={view} data-on={on}>
      <div className="sr-fit" style={{ transform: `scale(${zoom})` }}>
        <div
          className={`sr-world ${view === 9 ? "is-dim" : ""}`} ref={world}
          style={{ transform: `translate(${cam.q[0] - cam.s * cam.p[0]}rem, ${cam.q[1] - cam.s * cam.p[1]}rem) scale(${cam.s})` }}
        >
          <img src={`${BASE}/walk/sarang-in.jpg`} alt="남쪽 벽을 연 집의 단면. 위층은 낮은 상이 놓인 사랑방, 아래층은 거실" />
          <img src={`${BASE}/walk/sarang-out.jpg`} alt="" className="sr-out" />
          <svg viewBox="0 0 192 108" className="sr-art" aria-hidden>
            <defs>
              <linearGradient id="sr-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd9ea" stopOpacity=".75" /><stop offset="1" stopColor="#ffd9ea" stopOpacity=".05" /></linearGradient>
              <linearGradient id="sr-warm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff9a4a" stopOpacity=".35" /><stop offset="1" stopColor="#ff6a2a" stopOpacity=".85" /></linearGradient>
            </defs>
            <g className={`sr-net ${view > 0 ? "is-on" : ""}`}>
              {EDGES.map(([a, c]) => <path key={a + c} d={line([a, c])} />)}
              {Object.entries(NODES).map(([n, p]) => <circle key={n} cx={p[0]} cy={p[1]} r=".55" />)}
            </g>
            <g className={`sr-flow sr-bank ${show(2)}`}>
              <polygon className="sr-floor" points="74.7,92.9 142.9,92.9 139.1,79.6 85.2,79.6" fill="url(#sr-warm)" />
              <path className="sun" pathLength="1" d="M124.8 24.6L103.9 24.6L103.9 42" />
              <path className="sun late" pathLength="1" d={line(route("R1", "G2"))} />
            </g>
            <g className={`sr-flow sr-air ${show(3)}`}>
              <path className="warm" pathLength="1" d={line(["PB"], [[124, 94.1], [124, 84]])} />
              <path className="tip warm-tip" d="M122.6 84.6L124 82L125.4 84.6z" />
              <path className="warm" pathLength="1" d="M99 70.5L66 70.5" /><path className="tip warm-tip" d="M66.6 69.1L64 70.5L66.6 71.9z" />
              <path className="cool" pathLength="1" d="M65 77L98 77" /><path className="tip cool-tip" d="M97.4 75.6L100 77L97.4 78.4z" />
              {[80, 84, 88].map((x) => <path key={x} className="tip heat" d={`M${x - .25} 71.4h.5v3h.9l-1.15 1.9l-1.15-1.9h.9z`} />)}
            </g>
            <g className={`sr-call ${calling ? "is-on" : ""}`} key={`call${demo.n}`}>
              <polygon className="beam" points="112.3,67.4 113.5,67.4 120,84 105.8,84" fill="url(#sr-beam)" />
              <g className="man" transform="translate(134 89.4)">
                <circle cx="0" cy="-13.6" r="1.35" />
                <path d="M-1.9 -11.8Q0 -12.6 1.9 -11.8L2.2 -6.2L1.5 -6L1.4 0H.2L0 -5L-.2 0H-1.4L-1.6 -6z" />
                <path className="arm" d="M1.6 -11.2L4.4 -9.6L7.6 -11.2" />
              </g>
              {[0, 1].flatMap((k) => { const p = knock ?? [142.4, 78.4]; return <circle key={k} className="ripple" style={{ animationDelay: `${0.25 + k * 0.3}s` }} cx={p[0]} cy={p[1]} r="5" />; })}
            </g>
          </svg>
          {BOTS.map((bot) => {
            const talk = speaker(bot.id);
            const named = view === 1 || (view === 7) || (view === 2 && ["해담", "온기"].includes(bot.id)) || (view === 3 && ["사계", "숨결"].includes(bot.id)) || (view === 4 && bot.kind === "role");
            const lit = view === 1 || view >= 5 || named;
            const tag: Pt = view === 7 ? [0, bot.kind === "role" ? 0 : bot.id === "좌장" ? -6.6 : -4.2] : bot.tag;
            return (
              <div key={bot.id} ref={(el) => { els.current[bot.id] = el; }} className={`sr-bot is-${bot.kind} ${view > 0 ? "is-on" : ""} ${lit && !(calling && bot.id !== who) ? "" : "is-quiet"} ${view > 7 ? "is-away" : ""}`}>
                <div className="sr-orb">
                  <Orb state={talk ? "speaking" : "idle"} size={`${bot.size * 2}rem`} color={bot.low} highlight={bot.high} paused={!on || !(talk || moving)} followPointer={false} ariaLabel={`${bot.id}, ${bot.job} 담당 봇`} />
                </div>
                {!(view === 7 && bot.kind === "role") && (
                  <p className={`sr-tag ${named && !moving ? "is-on" : ""}`} style={{ left: `${tag[0] * (bot.size / 2 + 1.4)}rem`, top: `${tag[1]}rem`, transformOrigin: `${50 - tag[0] * 50}% 50%`, transform: `translate(${tag[0] * 50 - 50}%, -50%) scale(${1 / cam.s})` }}>
                    <b>{bot.id}</b> {view === 4 ? bot.say : bot.job}
                  </p>
                )}
              </div>
            );
          })}
          {view === 3 && <><p className="sr-note" style={{ left: "82rem", top: "67.6rem" }}>나가는 공기</p><p className="sr-note" style={{ left: "82rem", top: "80.2rem" }}>들어오는 공기</p></>}
        </div>
      </div>
      <div className="sr-shade" />

      <p className="sr-label">{LABEL}</p>
      <div className={`sr-copy ${view === 9 ? "is-wide" : ""}`} key={view}>
        <h2>{title[0]}</h2>
        {title[1] && <p className="lead">{title[1]}</p>}
        {view === 8 && <p className="lead">Gmail로 매일 아침 발송</p>}
        {(view === 6 || demoing) && (
          <ol className="sr-ask">
            {TALK.map(([q], k) => (
              <li key={q}><button aria-pressed={answer === k} onClick={(e) => { ask(k); if (e.detail) e.currentTarget.blur(); }}><i>{k + 1}</i>{q}</button></li>
            ))}
          </ol>
        )}
        {(view === 6 || demoing || view === 7) && <p className="source">예시 시나리오</p>}
      </div>

      {calling && answerText && !moving && (
        <p className="sr-say" key={`${answer}-${demo.n}`} aria-live="polite">{answerText}</p>
      )}

      {view === 7 && (
        <>
          <div className="sr-cards">
            {BOTS.filter((x) => x.card).map((x) => <p key={x.id} style={{ borderColor: x.high }}><small>{x.id}</small>{x.card}</p>)}
            <svg viewBox="0 0 80 8" aria-hidden><path d="M9.5 0C9.5 5 29.5 5 29.5 0" /><path d="M50.5 0C50.5 5 70.5 5 70.5 0" /></svg>
          </div>
          <div className="sr-plan sr-panel">
            <p><b>오늘의 계획</b><span>좌장이 정리 · 예시</span></p>
            <div className="sr-day">{PLAN.map(([n, x, w, c]) => <span key={n} style={{ left: `${x}%`, width: `${w}%`, background: c }}>{n}</span>)}</div>
            <div className="sr-hours"><span>밤</span><span>아침</span><span>낮</span><span>저녁</span></div>
          </div>
        </>
      )}

      {view === 8 && (
        <>
          <svg className="sr-letter" viewBox="0 0 24 16" aria-hidden><rect x=".5" y=".5" width="23" height="15" /><path d="M.5 .5L12 9L23.5 .5" /></svg>
          <article className="sr-mail sr-panel">
            <header><p><b>좌장</b> (우리 집 AI)</p><h3>[사랑방 회의] 오늘의 데일리 리포트</h3></header>
            <dl>{MAIL.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <footer>예시 리포트 · 나의 구상</footer>
          </article>
        </>
      )}

      {view === 9 && (
        <div className="sr-end">
          <ol className="sr-map">{MAPPING.map(([a, c], k) => <li key={a}><i>{k + 1}</i><b>{a}</b><span>{c}</span></li>)}</ol>
          <div className="sr-two">
            <section><h3>지금도 가능한 것</h3><ul>{REAL.map((x) => <li key={x}>{x}</li>)}</ul></section>
            <section><h3>제가 상상한 것</h3><ul>{DREAM.map((x) => <li key={x}>{x}</li>)}</ul></section>
          </div>
          <p className="sr-close">{CLOSING}</p>
        </div>
      )}
      {mic && <p className="sr-mic">마이크 켜짐 · 박수 두 번</p>}
    </div>
  );
}

/** 휴대폰: 같은 내용을 세로로 */
function SarangFlow() {
  return (
    <div className="sr-flowview">
      <p className="sr-label">{LABEL}</p>
      <h2>사랑방 회의</h2>
      <p className="lead">벽 속에 사는 AI 가족</p>
      <img src={`${BASE}/walk/sarang-in.jpg`} alt="남쪽 벽을 연 집의 단면. 위층은 사랑방, 아래층은 거실" loading="lazy" />
      <h3>{COPY[1][0]}</h3>
      <ul className="sr-who">{BOTS.map((x) => <li key={x.id}><i style={{ background: `radial-gradient(circle at 35% 30%, ${x.high}, ${x.low} 75%)` }} /><b>{x.id}</b> {x.job}</li>)}</ul>
      {[2, 3, 4, 5].map((k) => <div key={k}><h3>{COPY[k][0]}</h3><p>{COPY[k][1]}</p></div>)}
      <h3>{COPY[6][0]}</h3>
      {TALK.map(([q, a]) => <p key={q} className="sr-qa"><b>{q}</b>{a}</p>)}
      <h3>{COPY[7][0]}</h3><p>{COPY[7][1]}</p>
      <ul>{BOTS.filter((x) => x.card).map((x) => <li key={x.id}><b>{x.id}</b> {x.card}</li>)}</ul>
      <h3>{COPY[8][0]}</h3><p>Gmail로 매일 아침 발송 (예시 리포트 · 나의 구상)</p>
      {MAIL.map(([k, v]) => <p key={k} className="sr-qa"><b>{k}</b>{v}</p>)}
      <h3>{COPY[9][0]}</h3>
      <ul>{MAPPING.map(([a, c]) => <li key={a}><b>{a}</b> {c}</li>)}</ul>
      <h3>지금도 가능한 것</h3><ul>{REAL.map((x) => <li key={x}>{x}</li>)}</ul>
      <h3>제가 상상한 것</h3><ul>{DREAM.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="sr-close">{CLOSING}</p>
    </div>
  );
}
