"use client";
import { BASE } from "@/lib/base";
import { MotionConfig, animate, type AnimationPlaybackControls } from "motion/react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BEATS, CHANNEL, LAST, SCENES, clampBeat, firstBeatOf, keyToBeat, type Msg } from "@/lib/deck";
import { House, COMPLETE, type HouseState } from "./House";
import { PhaseBar, SCENE_VIEWS } from "./Scenes";
import { HouseWalk, frameOf, type WalkHandle } from "./ui/house-walk";

/** 고정 무대를 쓰는 화면 조건. globals.css 의 미디어쿼리와 같아야 한다. */
const STAGE = "(min-width: 900px) and (min-aspect-ratio: 1/1)";
const REDUCED = "(prefers-reduced-motion: reduce)";
const STEP = 0.5; // 비트 하나에 화면 높이의 절반만큼 스크롤

const useMedia = (q: string, server: boolean) =>
  useSyncExternalStore(
    (cb) => { const m = matchMedia(q); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => matchMedia(q).matches,
    () => server,
  );

const Y0 = BEATS[firstBeatOf(2)].at;
const Y1 = BEATS[firstBeatOf(3) - 1].at;
const yearAt = (u: number) => Math.min(50, Math.max(0, ((u - Y0) / (Y1 - Y0)) * 50));

/** 걷는 필름이 나오는 장면 4~6 */
const WALK = BEATS.map((b, i) => ({ i, at: b.at, stop: `${b.scene + 1}-${b.local}` })).filter((w) => /^[456]-/.test(w.stop));
const inWalk = (scene: number) => scene >= 3 && scene <= 5;
/** 스크롤 위치 → 필름 프레임 */
function frameAt(u: number) {
  const n = WALK.findIndex((w) => w.at >= u);
  if (n === 0) return 0;
  if (n < 0) return frameOf(WALK[WALK.length - 1].stop);
  const a = WALK[n - 1], b = WALK[n];
  return frameOf(a.stop) + ((u - a.at) / (b.at - a.at)) * (frameOf(b.stop) - frameOf(a.stop));
}

/** 장면과 비트에 따른 주인공 집의 상태와 자리 */
function stageHouse(scene: number, b: number): { s: HouseState; place: string } {
  switch (scene) {
    case 0: return { s: { passive: 0, active: 0, ai: 0 }, place: "intro off" };
    case 1: case 2: return { s: { passive: 0, active: 0, ai: 0 }, place: "intro off" };
    case 3: case 4: case 5: return { s: COMPLETE, place: "side off" };
    case 6: case 7: return { s: COMPLETE, place: "side off" };
    case 8: return {
      s: { ...COMPLETE, focus: b ? ([["heatpump", "core"], ["washer"], ["heatpump", "erv"]] as const)[b - 1].slice() : undefined },
      place: "side off",
    };
    case 9: return { s: COMPLETE, place: "side off" };
    default: return { s: COMPLETE, place: "final off" };
  }
}

export function Deck() {
  const stage = useMedia(STAGE, true);
  const reduced = useMedia(REDUCED, false);
  const [i, setI] = useState(0);
  const [year, setYear] = useState(0);
  const [draw, setDraw] = useState(true);
  const now = useRef(0);
  const yearNow = useRef(0);
  const jump = useRef(-1);
  const run = useRef<AnimationPlaybackControls | null>(null);
  const ch = useRef<BroadcastChannel | null>(null);
  const film = useRef<WalkHandle>(null);

  const showYear = useCallback((y: number) => { yearNow.current = y; setYear(Math.round(y)); }, []);

  const settle = useCallback((n: number) => {
    if (n === now.current) return;
    now.current = n;
    setI(n);
    setDraw(false);
    history.replaceState(null, "", `#beat-${n + 1}`);
    ch.current?.postMessage({ type: "beat", i: n } satisfies Msg);
  }, []);

  const go = useCallback((to: number, instant = false) => {
    const n = clampBeat(to);
    const walking = inWalk(BEATS[now.current].scene) && inWalk(BEATS[n].scene);
    settle(n);
    film.current?.[walking && !instant && !reduced ? "play" : "cut"](frameAt(BEATS[n].at));
    run.current?.stop();
    const target = yearAt(BEATS[n].at);
    if (instant || reduced || BEATS[n].scene !== 2) showYear(target);
    else run.current = animate(yearNow.current, target, { duration: 0.5, ease: "easeOut", onUpdate: showYear });

    if (matchMedia(STAGE).matches) {
      jump.current = Math.round(BEATS[n].at * STEP * innerHeight);
      scrollTo({ top: jump.current, behavior: "instant" });
    } else {
      document.getElementById(`scene-${SCENES[BEATS[n].scene].id}`)?.scrollIntoView();
    }
  }, [reduced, settle, showYear]);

  // 스크롤 → 비트
  useEffect(() => {
    if (!stage) return;
    const onScroll = () => {
      if (Math.abs(scrollY - jump.current) < 3) return; // 키로 이동한 직후
      jump.current = -1;
      const u = scrollY / (STEP * innerHeight);
      let n = 0;
      BEATS.forEach((b, k) => { if (Math.abs(b.at - u) < Math.abs(BEATS[n].at - u)) n = k; });
      run.current?.stop();
      showYear(yearAt(u));
      film.current?.[reduced ? "cut" : "scrub"](frameAt(u));
      settle(n);
    };
    const onResize = () => go(now.current, true);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onResize); };
  }, [stage, go, settle, showYear, reduced]);

  // 주소의 #beat-번호
  useEffect(() => {
    history.scrollRestoration = "manual";
    const fromHash = () => {
      const m = location.hash.match(/^#beat-(\d+)$/);
      if (m) go(Number(m[1]) - 1, true);
    };
    fromHash();
    addEventListener("hashchange", fromHash);
    return () => removeEventListener("hashchange", fromHash);
  }, [go]);

  // 발표자 화면과 동기화
  useEffect(() => {
    const c = new BroadcastChannel(CHANNEL);
    ch.current = c;
    c.onmessage = (e: MessageEvent<Msg>) => {
      if (e.data.type === "go") go(e.data.i);
      if (e.data.type === "hello") c.postMessage({ type: "beat", i: now.current } satisfies Msg);
    };
    return () => c.close();
  }, [go]);

  // 키보드와 리모컨
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyF") {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => {});
        return;
      }
      if (e.code === "KeyP") { window.open(`${BASE}/presenter/`, "eco-presenter", "width=960,height=720"); return; }
      if (!matchMedia(STAGE).matches) return;
      if (e.key === " " && e.target instanceof HTMLButtonElement) return;
      const n = keyToBeat(e, now.current);
      if (n === null) return;
      e.preventDefault();
      go(n);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [go]);

  const { scene, local } = BEATS[i];
  const house = stageHouse(scene, local);

  if (!stage) {
    return (
      <main className="flow">
        {SCENES.map((sc, k) => {
          const View = SCENE_VIEWS[k];
          return (
            <section key={sc.id} id={`scene-${sc.id}`} className={`scene scene-${sc.id}`} data-tone={sc.tone}>
              <View b={sc.beats.length - 1} flow year={50} />
            </section>
          );
        })}
      </main>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div style={{ height: `${BEATS[LAST].at * STEP * 100 + 100}vh` }} aria-hidden />
      <main className="stage" data-tone={SCENES[scene].tone}>
        <HouseWalk
          ref={film}
          shown={inWalk(scene)}
          stop={inWalk(scene) ? `${scene + 1}-${local}` : scene < 3 ? "4-0" : "6-5"}
          tone={SCENES[Math.min(5, Math.max(3, scene))].tone}
          reduced={reduced}
        />
        <div className="frame">
          <div className={`hero-house at-${house.place}`}>
            <House s={{ ...house.s, draw: draw && !reduced }} label={house.place.includes("off") ? undefined : "주인공 집의 단면 그림"} />
          </div>
          <PhaseBar scene={scene} />
          {SCENES.map((sc, k) => {
            const View = SCENE_VIEWS[k];
            const b = k === scene ? local : k < scene ? sc.beats.length - 1 : 0;
            return (
              <section key={sc.id} className={`scene scene-${sc.id} ${k === scene ? "is-active" : ""}`} inert={k !== scene} aria-label={sc.name}>
                <View b={b} year={year} on={k === scene} near={Math.abs(k - scene) < 2} />
              </section>
            );
          })}
        </div>
      </main>
      <div className="progress" data-tone={SCENES[scene].tone} aria-hidden>
        <i style={{ transform: `scaleX(${i / LAST})` }} />
      </div>
      <nav className="dots" data-tone={SCENES[scene].tone} aria-label="장면 이동">
        {SCENES.map((sc, k) => (
          <button
            key={sc.id}
            aria-label={`${sc.id}. ${sc.name}`}
            aria-current={k === scene ? "step" : undefined}
            onClick={(e) => { go(firstBeatOf(k)); if (e.detail) e.currentTarget.blur(); }}
          >
            <span>{sc.name}</span>
          </button>
        ))}
      </nav>
    </MotionConfig>
  );
}
