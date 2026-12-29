"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BEATS, CHANNEL, LAST, SCENES, clampBeat, keyToBeat, type Msg } from "@/lib/deck";

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function Presenter() {
  const [i, setI] = useState(0);
  const [linked, setLinked] = useState(false);
  const [sec, setSec] = useState(0);
  const start = useRef(0);
  const now = useRef(0);
  const ch = useRef<BroadcastChannel | null>(null);

  const go = useCallback((n: number) => {
    now.current = clampBeat(n);
    setI(now.current);
    ch.current?.postMessage({ type: "go", i: now.current } satisfies Msg);
  }, []);

  useEffect(() => {
    start.current = Date.now();
    const c = new BroadcastChannel(CHANNEL);
    ch.current = c;
    c.onmessage = (e: MessageEvent<Msg>) => {
      if (e.data.type !== "beat") return;
      now.current = e.data.i;
      setI(e.data.i);
      setLinked(true);
    };
    c.postMessage({ type: "hello" } satisfies Msg);
    const t = setInterval(() => setSec(Math.floor((Date.now() - start.current) / 1000)), 250);
    const key = (e: KeyboardEvent) => {
      if (e.key === " " && e.target instanceof HTMLButtonElement) return;
      if (SCENES[BEATS[now.current].scene].id === 7 && /^[cm123]$/i.test(e.key)) {
        ch.current?.postMessage({ type: "demo", key: e.key.toLowerCase() } satisfies Msg);
        return;
      }
      const n = keyToBeat(e, now.current);
      if (n === null) return;
      e.preventDefault();
      go(n);
    };
    window.addEventListener("keydown", key);
    return () => { c.close(); clearInterval(t); window.removeEventListener("keydown", key); };
  }, [go]);

  const beat = BEATS[i];
  const scene = SCENES[beat.scene];
  const next = i < LAST ? BEATS[i + 1] : null;
  const btn = "rounded-sm border border-[#5f8a60] px-4 py-2 text-base font-semibold hover:bg-[#2C5F2D]";

  return (
    <main className="flex min-h-dvh flex-col gap-6 bg-[#1F2D1F] p-6 text-base text-[#F7F7F2] md:p-10">
      <header className="flex flex-wrap items-baseline justify-between gap-4">
        <p className="text-lg text-[#DDE6D3]">
          <b className="text-[#F7F7F2]">{scene.id}. {scene.name}</b> · {beat.cue}
        </p>
        <p className="font-mono text-4xl font-bold" aria-label="경과 시간">{clock(sec)}</p>
      </header>

      <section aria-live="polite" className="flex-1 text-3xl leading-relaxed">
        {scene.script.map((line, n) => (
          <p key={n} className={beat.say.includes(n) ? "mb-4 font-bold text-[#F7F7F2]" : "mb-4 text-[#9DAF9A]"}>{line}</p>
        ))}
      </section>

      <section className="border-t border-[#4d684d] pt-5">
        <p className="mb-1 text-[#DDE6D3]">다음 화면</p>
        <p className="text-2xl font-semibold">
          {next ? <>{next.scene !== beat.scene && `${SCENES[next.scene].id}. ${SCENES[next.scene].name} · `}{next.cue}</> : "끝"}
        </p>
      </section>

      {scene.id === 7 && (
        <label className="flex flex-wrap items-center gap-4 text-[#DDE6D3]">
          C 호출 · 1 2 3 질문 · 발표 화면에서 M 마이크. 박수 감도
          <input type="range" min="0" max="1" step="0.05" defaultValue="0.5" onChange={(e) => ch.current?.postMessage({ type: "sense", v: Number(e.target.value) } satisfies Msg)} />
        </label>
      )}

      <footer className="flex flex-wrap items-center gap-3">
        <button className={btn} onClick={() => go(i - 1)}>이전</button>
        <button className={btn} onClick={() => go(i + 1)}>다음</button>
        <button className={btn} onClick={() => { start.current = Date.now(); setSec(0); }}>시간 다시 재기</button>
        <span className="ml-auto font-mono">{i + 1} / {LAST + 1}</span>
        {!linked && <span className="w-full text-[#DDE6D3]">본 화면과 연결을 기다리는 중입니다. 본 화면에서 P 키로 이 창을 여세요.</span>}
      </footer>
    </main>
  );
}
