"use client";
/* 집을 걸으며 둘러보는 필름. 스크롤 위치가 재생 헤드다.
   Stone House Scroll Hero(21st.dev, @systra-tools)의 방식을 따랐다:
   - 탐색은 프레임 한가운데로 맞추고, 앞선 탐색이 끝난 뒤에만 다음을 요청한다.
   - 이름표는 창이 아니라 필름의 좌표에 붙어서, 화면 비율이 달라져도 물체를 따라간다. */
import { BASE } from "@/lib/base";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import walk from "@/lib/walk.json";

const FPS = 24;
const W = 1600, H = 900;
/** 좌우가 잘리는 화면에서 어느 쪽을 남길지 (0 왼쪽, 1 오른쪽) */
const FOCUS_X = 0.7;

export type WalkHandle = {
  /** 키보드: 지금 자리에서 그 프레임까지 걸어간다 */
  play: (frame: number) => void;
  /** 스크롤: 스크롤이 가리키는 프레임을 부드럽게 따라간다 */
  scrub: (frame: number) => void;
  /** 곧바로 그 프레임으로 */
  cut: (frame: number) => void;
};

type Stop = keyof typeof walk.at;
type Track = Record<string, Record<string, number[]>>;
export const frameOf = (stop: string) => walk.at[stop as Stop] ?? 0;

/** 이름표 문구와 놓을 방향(물체 기준, rem) */
const TAGS: Record<string, [string, number, number]> = {
  "4-1": ["남쪽으로 낸 큰 창", 8, -17],
  "4-2": ["집을 감싼 단열층", 24, 9],
  "4-3": ["열교 차단재", 14, 15],
  "4-4": ["유리 세 겹", 14, 14],
  "4-5": ["햇빛을 가리는 차양", 6, -20],
  "5-1": ["히트펌프 실외기", 12, -17],
  "5-2": ["열을 회수하는 소자", 10, 15],
  "5-3": ["태양광 패널", 8, -22],
  "5-4": ["저장된 전기", 13, -12],
  "6-1": ["천장 센서", 10, 13],
  "6-2": ["한곳으로 모이는 데이터", 0, 33],
  "6-3": ["AI의 예측", 5, -21],
  "6-4": ["설비로 나가는 명령", -22, 14],
  "6-5": ["사람이 확인", 14, -15],
};

export function HouseWalk({ ref, shown, stop, tone, reduced }: { ref: Ref<WalkHandle>; shown: boolean; stop: string; tone: string; reduced: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string>();
  const [ready, setReady] = useState(false);
  const head = useRef({ now: 0, goal: 0, from: 0, t0: 0, dur: 0 });
  const wake = useRef(() => {});
  const live = useRef({ stop, shown });
  live.current = { stop, shown };

  // 필름을 통째로 받아 두면 서버가 부분 요청을 지원하지 않아도 어디로든 바로 이동한다
  useEffect(() => {
    if (reduced) return;
    const v = document.createElement("video");
    const file = v.canPlayType('video/mp4; codecs="avc1.640028"') ? `${BASE}/walk/walk.mp4` : `${BASE}/walk/walk.webm`;
    let url = "";
    let gone = false;
    fetch(file)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) => { if (!gone) setSrc((url = URL.createObjectURL(b))); })
      .catch(() => {}); // 필름이 없으면 정지 사진이 대신 보인다
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [reduced]);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const place = () => {
      const el = tag.current;
      if (!el) return;
      const { stop: s, shown: on } = live.current;
      const point = (walk.track as Track)[s]?.[String(Math.round(head.current.now))];
      const near = on && !!point && Math.abs(head.current.now - frameOf(s)) < 5;
      el.dataset.on = String(near);
      if (!point) return;
      const k = Math.max(innerWidth / W, innerHeight / H);
      const x = (innerWidth - W * k) * FOCUS_X + point[0] * W * k;
      const y = (innerHeight - H * k) / 2 + point[1] * H * k;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    };
    const tick = (t: number) => {
      raf = 0;
      const h = head.current;
      const dt = last ? Math.min(64, t - last) : 16.7;
      last = t;
      if (h.dur) {
        const k = Math.min(1, (t - h.t0) / h.dur);
        h.now = h.from + (h.goal - h.from) * k;
        if (k === 1) h.dur = 0;
      } else {
        h.now += (h.goal - h.now) * (1 - Math.pow(0.86, dt / 16.7));
        if (Math.abs(h.goal - h.now) < 0.3) h.now = h.goal;
      }
      const v = video.current;
      let pending = false;
      if (v && v.readyState >= 1) {
        const time = (Math.min(walk.frames - 1, Math.round(h.now)) + 0.5) / FPS;
        if (Math.abs(v.currentTime - time) > 0.02) {
          pending = true;
          if (!v.seeking) v.currentTime = time;
        }
      }
      place();
      if (h.dur || h.now !== h.goal || pending) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    // 움직일 것이 있을 때만 돈다
    wake.current = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const again = () => wake.current();
    const v = video.current;
    v?.addEventListener("loadeddata", again);
    v?.addEventListener("seeked", again);
    addEventListener("resize", again);
    again();
    return () => {
      cancelAnimationFrame(raf);
      v?.removeEventListener("loadeddata", again);
      v?.removeEventListener("seeked", again);
      removeEventListener("resize", again);
    };
  }, []);

  useEffect(() => wake.current(), [stop, shown, src]);

  useImperativeHandle(ref, () => ({
    play(frame) {
      const h = head.current;
      const far = Math.abs(frame - h.now);
      if (far < 0.5) return;
      h.from = h.now; h.goal = frame; h.t0 = performance.now();
      h.dur = Math.min(1900, Math.max(500, (far / FPS) * 1150)); // 연달아 누르면 그만큼 빨리 걷는다
      wake.current();
    },
    scrub(frame) { const h = head.current; h.dur = 0; h.goal = frame; wake.current(); },
    cut(frame) { const h = head.current; h.dur = 0; h.now = h.goal = frame; wake.current(); },
  }), []);

  const info = TAGS[stop];
  return (
    <div className={`walk ${shown ? "is-on" : ""}`} data-tone={tone} aria-hidden={!shown}>
      <img src={`${BASE}/walk/${stop}.jpg`} alt="" className="walk-film" />
      <video
        ref={video} src={src} className="walk-film" style={{ opacity: ready && !reduced ? 1 : 0 }}
        muted playsInline preload="auto" disablePictureInPicture tabIndex={-1}
        onLoadedData={() => setReady(true)}
      />
      <div className="walk-shade" />
      <div className="walk-tag" ref={tag} data-on="false">
        {info && (
          <>
            <svg className="walk-lead" viewBox="-40 -40 80 80" aria-hidden>
              <line className="under" x1="0" y1="0" x2={info[1]} y2={info[2]} />
              <line x1="0" y1="0" x2={info[1]} y2={info[2]} />
              <circle r="1.1" />
            </svg>
            <span style={{ left: `${info[1]}rem`, top: `${info[2]}rem` }}>{info[0]}</span>
          </>
        )}
      </div>
    </div>
  );
}
