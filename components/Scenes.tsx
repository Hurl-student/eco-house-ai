"use client";
import { BASE } from "@/lib/base";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { ACTIVE, EFFECTS, LOOP, PASSIVE, REFERENCES, STEPS, TECH } from "@/lib/deck";
import { Sarang } from "./Sarang";
import { COMPLETE, House, type HouseState } from "./House";

export type ViewProps = { b: number; year: number; flow?: boolean; on?: boolean; near?: boolean };
const EASE = [0.22, 1, 0.36, 1] as const;

/** 겹쳐 둔 사진 가운데 지금 것만 보인다 */
function Photo({ list, now, className, alt }: { list: string[]; now: number; className: string; alt: string }) {
  return (
    <figure className={`photo ${className}`} role="img" aria-label={alt}>
      {list.map((n, k) => <img key={n} src={`${BASE}/walk/${n}.jpg`} alt="" className={k === now ? "is-on" : ""} />)}
    </figure>
  );
}
const TECH_PHOTOS = ["tech-1", "tech-2", "tech-3", "tech-4", "tech-5"];

/* 1 ─ 인트로 */
function Intro({ b, flow }: ViewProps) {
  return (
    <div className={`intro ${b >= 1 ? "is-asking" : ""}`}>
      {!flow && <Photo list={["hero-bare"]} now={0} className="photo-full" alt="해 질 녘, 아직 아무 설비도 없는 집" />}
      <div className="intro-title">
        <h1>친환경 주택과<br />AI 워크플로우</h1>
        <p className="lead">전 생애주기 환경영향 저감 전략<br />패시브 · 액티브 · AI</p>
      </div>
      <div className="intro-ask">
        <p className="ask">우리 집의 탄소는<br />언제 가장 많이 나올까?</p>
        <p className="ask-pair"><span>지을 때?</span><span>살 때?</span></p>
      </div>
      {flow && <House s={{ passive: 0, active: 0, ai: 0 }} />}
    </div>
  );
}

/* 2 ─ 왜 건물인가 */
function Dots({ n, label }: { n: number; label: string }) {
  return (
    <figure className="dots-fig">
      <svg viewBox="0 0 100 100" role="img" aria-label={`점 100개 중 ${n}개`}>
        {Array.from({ length: 100 }, (_, k) => {
          const row = 9 - Math.floor(k / 10);
          return <circle key={k} cx={(k % 10) * 10 + 5} cy={row * 10 + 5} r={3.7} className={k < n ? "dot is-on" : "dot"} />;
        })}
      </svg>
      <figcaption><strong>{n}%</strong><span>{label}</span></figcaption>
    </figure>
  );
}

function Why() {
  return (
    <div className="why">
      <header>
        <h2>왜 건물에<br />주목해야 하나</h2>
        <p className="lead">전 세계 건물·건설 부문이 차지하는 비중 (2023년)</p>
      </header>
      <Dots n={32} label="최종에너지 소비" />
      <Dots n={34} label="에너지 관련 CO₂ 배출" />
      <p className="source">출처: UNEP · GlobalABC, 2024/2025 Global Status Report</p>
    </div>
  );
}

/* 3 ─ 50년 타임라인 */
function Timeline({ year }: ViewProps) {
  const done = year === 50;
  return (
    <div className="time">
      <header>
        <div>
          <h2>탄소의 71%는 ‘운영’에서 나온다</h2>
          <p className="lead">공동주택 50년 전과정평가(LCA) 기준 단위면적당 탄소배출</p>
        </div>
        <p className="year"><b>{year}</b>년</p>
      </header>
      <div className="plot" role="img" aria-label="0년에 생산 단계 탄소 440이 한 번에 생기고, 50년 동안 운영 단계 탄소가 쌓여 1,060이 된다.">
        <div className="bars">
          {Array.from({ length: 51 }, (_, y) => (
            <div key={y} className={`bar ${y <= year ? "is-on" : ""} ${y === year ? "is-now" : ""}`}>
              <i className="op" style={{ height: `${(y / 50) * 70.667}%` }} />
              <i className="pr" />
            </div>
          ))}
        </div>
        <div className="ticks">{[0, 10, 20, 30, 40, 50].map((t) => <span key={t} style={{ left: `${((t + 0.5) / 51) * 100}%` }}>{t}년</span>)}</div>
        <div className={`tag tag-op ${done ? "is-on" : ""}`}><span>운영 단계</span><strong>71%</strong><small>1,060 kgCO₂eq/m²</small></div>
        <div className="tag tag-pr is-on"><span>생산 단계</span><strong>29%</strong><small>440 kgCO₂eq/m²</small></div>
      </div>
      <footer>
        <p className={`point ${done ? "is-on" : ""}`}>저탄소 자재는 생산단계를 줄이지만, 가장 큰 운영 탄소를 줄이는 것이 핵심</p>
        <p className="source">출처: 김낙현(2023), 공동주택 생애주기 탄소배출량 평가 · 운영 탄소는 해마다 같은 양으로 나눠 그림</p>
      </footer>
    </div>
  );
}

/* 4~6 ─ 집 짓기 */
const PHASES = ["PASSIVE", "ACTIVE", "AI"];

export function PhaseBar({ scene, flow }: { scene: number; flow?: boolean }) {
  const at = scene - 3;
  const show = at >= 0 && at <= 2;
  return (
    <ol className={`phases ${show ? "is-on" : ""}`} aria-label="진행 단계" aria-hidden={!show}>
      {PHASES.map((name, k) => (
        <li key={name} className={k === at ? "is-now" : ""}>
          {`0${k + 1} ${name}`}
          {k === at && (flow ? <i /> : <motion.i layoutId="phase" transition={{ duration: 0.4, ease: EASE }} />)}
        </li>
      ))}
    </ol>
  );
}

function BuildList({ items, b, flow, scene }: { items: readonly (readonly [string, string])[]; b: number; flow?: boolean; scene: number }) {
  return (
    <ol className="build-list">
      {items.map(([name, desc], k) => (
        <li key={name} className={flow ? "is-now is-done" : k + 1 === b ? "is-now is-done" : k + 1 < b ? "is-done" : ""}>
          <b>{name}</b>
          <div className="fold"><p>{desc}</p></div>
          {flow && <img src={`${BASE}/walk/${scene}-${k + 1}.jpg`} alt="" loading="lazy" />}
        </li>
      ))}
    </ol>
  );
}

function Passive({ b, flow }: ViewProps) {
  return (
    <div className="build">
      {flow && <PhaseBar scene={3} flow />}
      <h2><small>패시브</small>먼저 수요를 줄인다</h2>
      <p className="lead">설비 없이 건물 자체로 에너지 수요를 낮추는 설계</p>
      {flow && <img src={`${BASE}/walk/4-0.jpg`} alt="낮은 언덕 앞에 선, 경사지붕의 흰 2층집" />}
      <BuildList items={PASSIVE} b={b} flow={flow} scene={4} />
    </div>
  );
}

function Active({ b, flow }: ViewProps) {
  return (
    <div className="build">
      {flow && <PhaseBar scene={4} flow />}
      <h2><small>액티브</small>깨끗하게 공급한다</h2>
      <p className="lead">줄어든 수요를 효율 높은 설비와 재생에너지로 충당</p>
      {flow && <img src={`${BASE}/walk/5-0.jpg`} alt="태양광 지붕과 히트펌프를 갖춘 집. 동쪽 끝은 단면으로 잘려 있다" />}
      <BuildList items={ACTIVE} b={b} flow={flow} scene={5} />
    </div>
  );
}

const RING = { cx: 330, cy: 250, r: 168 };
const at = (deg: number, r = RING.r): [number, number] => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [RING.cx + r * Math.cos(a), RING.cy + r * Math.sin(a)];
};
const arc = (from: number, to: number) => {
  const [x0, y0] = at(from), [x1, y1] = at(to);
  return `M${x0} ${y0}A${RING.r} ${RING.r} 0 0 1 ${x1} ${y1}`;
};

function Ring({ b }: { b: number }) {
  return (
    <svg className="loop" viewBox="0 0 660 480" role="img" aria-label={`AI 고리 5단계: ${LOOP.join(", ")}. 다시 처음으로 이어진다.`}>
      {LOOP.map((name, k) => {
        const deg = k * 72;
        const [x, y] = at(deg);
        const [lx, ly] = at(deg, RING.r + 38);
        const state = k + 1 === b ? "is-now is-done" : k + 1 < b ? "is-done" : "";
        const lit = k < 4 ? b >= k + 2 : b >= 5;
        const [ax, ay] = at(deg + 57);
        return (
          <g key={name} className={`node ${state} ${k === 2 ? "is-key" : ""}`}>
            <path className={`arc ${lit ? "is-on" : ""} ${k === 4 ? "is-close" : ""}`} d={arc(deg + 11, deg + 58)} />
            <path className={`arc-tip ${lit ? "is-on" : ""}`} d="M-7 -9L8 0L-7 9z" transform={`translate(${ax} ${ay}) rotate(${deg + 57})`} />
            <circle cx={x} cy={y} r="22" />
            <text className="num" x={x} y={y + 8} textAnchor="middle">{k + 1}</text>
            <text
              className="name"
              x={k === 0 ? x : lx}
              y={k === 0 ? y - 38 : k === 2 || k === 3 ? y + 56 : ly + 8}
              textAnchor={k === 0 ? "middle" : k === 2 || k === 3 ? "middle" : k < 3 ? "start" : "end"}
            >
              {k === 4 ? <><tspan x={lx} dy="-14">사람 확인·</tspan><tspan x={lx} dy="34">학습</tspan></> : name}
            </text>
          </g>
        );
      })}
      <text className="hub" textAnchor="middle" x={RING.cx} y={RING.cy - 34}>
        {["수집된 데이터로", "모델이 다시", "학습하며 정확도를", "높인다"].map((t, k) => (
          <tspan key={t} x={RING.cx} dy={k ? 34 : 0}>{t}</tspan>
        ))}
      </text>
    </svg>
  );
}

function Ai({ b, flow }: ViewProps) {
  return (
    <div className="build build-ai">
      {flow && <PhaseBar scene={5} flow />}
      <h2><small>AI</small>운전을 최적화한다</h2>
      {flow && <img src={`${BASE}/walk/6-0.jpg`} alt="해 질 녘, 창마다 불이 켜진 집" />}
      <Ring b={b} />
      {flow && (
        <ol className="ai-steps">
          {["센서 측정", "데이터 수집", "AI 판단·예측", "자동 제어", "사람 확인·학습"].map((name, k) => (
            <li key={name}><b>{k + 1}. {name}</b><img src={`${BASE}/walk/6-${k + 1}.jpg`} alt="" loading="lazy" /></li>
          ))}
        </ol>
      )}
      <p className="lead">스마트팜이 작물을 키우는 원리와 같다.</p>
    </div>
  );
}

/* 7 ─ 대표 AI 기술 */
const MINI: { s: HouseState; crop: string }[] = [
  { s: { ...COMPLETE, graph: "temp", focus: ["graph", "core", "heatpump"] }, crop: "560 326 540 324" },
  { s: { ...COMPLETE, focus: ["core", "pv", "ess", "washer", "heatpump"] }, crop: "210 126 880 528" },
  { s: { ...COMPLETE, focus: ["washer", "core"] }, crop: "560 390 370 222" },
  { s: { ...COMPLETE, graph: "price", focus: ["graph", "washer", "heatpump", "core"] }, crop: "560 326 540 324" },
  { s: { ...COMPLETE, occupied: true, focus: ["person", "sensors", "core"] }, crop: "290 280 610 366" },
];

function Tech({ b, flow }: ViewProps) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => setHover(null), [b]);
  const open = hover ?? b - 1;
  const t = { duration: reduce ? 0 : 0.42, ease: EASE };
  return (
    <div className="tech">
      <h2>집에 들어가는 대표 AI 기술</h2>
      <p className="lead">실제로 주택 에너지를 다루는 AI 기술들</p>
      {!flow && <Photo list={TECH_PHOTOS} now={open < 0 ? 1 : open} className="photo-tech" alt={open < 0 ? "집" : TECH[open][0]} />}
      <ol className={open >= 0 ? "has-open" : ""}>
        {TECH.map(([name, desc, tag], k) => {
          const isOpen = flow || k === open;
          return (
            <motion.li key={name} layout={!flow} transition={t} className={isOpen ? "is-open" : ""} onPointerEnter={(e) => { if (!flow && e.pointerType === "mouse" && (e.movementX || e.movementY)) setHover(k); }}>
              <motion.div layout={flow ? false : "position"} transition={t} className="tech-text">
                <b>{name}</b>
                {isOpen && <p>{desc}{tag && <small>{tag}</small>}</p>}
              </motion.div>
              {flow && (
                <motion.div className="tech-fig" layout={flow ? false : "position"} initial={flow ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={t}>
                  <img src={`${BASE}/walk/tech-${k + 1}.jpg`} alt="" loading="lazy" />
                </motion.div>
              )}
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}

/* 8 ─ 효과 */
function Effects({ b, flow }: ViewProps) {
  return (
    <div className="effects">
      <h2>실제 AI 최적화 효과</h2>
      <p className="lead">각 수치는 해당 기술을 적용했을 때 줄어든 에너지·전력량</p>
      {!flow && <Photo list={["5-1", "tech-3", "tech-1"]} now={Math.max(0, b - 1)} className="photo-effects" alt="기술이 작동하는 부분" />}
      <ul className={!flow && b ? "has-now" : ""}>
        {EFFECTS.map(([num, pre, tech, what, proof], k) => (
          <li key={tech} className={k + 1 === b ? "is-now" : ""}>
            <strong>{pre && <em>{pre} </em>}{num}</strong>
            <p><b>{tech}</b>{what}<span>({proof})</span></p>
          </li>
        ))}
      </ul>
      {flow && <House s={{ ...COMPLETE, focus: ["heatpump", "washer", "erv"] }} label="세 기술이 작동하는 부분" />}
      <p className="source">출처: Applied Energy(2024) · 삼성전자 SmartThings · arXiv(2025)</p>
    </div>
  );
}

/* 9 ─ 사례 */
const USED = ["고단열 · 고기밀", "열교 차단", "3중 유리창", "전열교환기", "태양광 발전"];
const CASES = [
  { key: "lauren", src: `${BASE}/assets/lauren-house.jpg`, name: "로렌하우스 (한국)", photo: "매일신문", alt: "지붕마다 태양광 패널을 얹은 2층 단독주택들이 줄지어 있는 단지를 위에서 찍은 사진" },
  { key: "bedzed", src: `${BASE}/assets/bedzed.jpg`, name: "BedZED (영국)", photo: "Wikimedia Commons", alt: "지붕 위에 알록달록한 환기구가 늘어서 있고 남쪽 면이 유리와 태양광 패널로 된 벽돌 공동주택" },
  { key: "eco", src: `${BASE}/assets/ecodelta.jpg`, name: "에코델타 스마트빌리지 (부산)", photo: "전자신문", alt: "넓은 들판 앞, 경사지붕에 태양광 패널을 올린 흰색과 벽돌색 주택 단지를 위에서 찍은 사진" },
];

const box = (left: number, top: number, width: number, height: number) => ({
  left: `${left}rem`, top: `${top}rem`, width: `${width}rem`, height: `${height}rem`,
});
/** 사진 3장의 자리: 나란히 → 하나가 크게, 둘은 오른쪽에 작게 */
function photoBox(k: number, open: number) {
  if (open < 0) return box(k * 59.6, 0, 56.8, 58);
  if (k === open) return box(0, 0, 92, 60);
  const rank = [0, 1, 2].filter((x) => x !== open).indexOf(k);
  return box(153, rank * 31, 23, 29);
}

function CaseText({ k }: { k: number }) {
  if (k === 0) return (
    <>
      <p className="stats"><span><strong><em>약 </em>60%</strong>동일 규모 아파트 대비 에너지 절감</span></p>
      <p>2019년 · 임대형 제로에너지 단독주택<br />세종·김포·오산 3개 단지, 총 298가구</p>
      <ul className="used" aria-label="앞에서 본 항목 중 적용된 것">
        {[...PASSIVE, ...ACTIVE].filter(([n]) => USED.includes(n)).map(([n]) => <li key={n}>{n}</li>)}
      </ul>
      <p className="source">외단열·열교 차단·3중 창호·고기밀(패시브) + 열회수 환기·태양광(액티브)</p>
      <p className="source">출처: 국토교통부(2019)</p>
    </>
  );
  if (k === 1) return (
    <>
      <p className="stats"><span><strong>−45%</strong>전기</span><span><strong>−81%</strong>난방 열 (약 1/5 수준)</span></p>
      <p>2002년 · 런던 근교</p>
    </>
  );
  return (
    <>
      <p className="stats"><span><strong>110%</strong>에너지 자립률 (보도 기준)</span></p>
      <p>56가구 실증단지<br />태양광·ESS·지열·수열</p>
    </>
  );
}

function Cases({ b, flow }: ViewProps) {
  const reduce = useReducedMotion();
  const open = b - 1;
  if (flow) return (
    <div className="cases">
      <h2>실제 사례</h2>
      {CASES.map((c, k) => (
        <article key={c.key}>
          <img src={c.src} alt={c.alt} />
          <p className="source">사진: {c.photo}</p>
          <h3>{c.name}</h3>
          <CaseText k={k} />
        </article>
      ))}
    </div>
  );
  return (
    <div className="cases">
      <h2>실제 사례</h2>
      <div className="case-area">
        {CASES.map((c, k) => (
          <motion.figure key={c.key} className={k === open ? "is-open" : open >= 0 ? "is-small" : ""} initial={false} animate={photoBox(k, open)} transition={{ duration: reduce ? 0 : 0.48, ease: EASE }}>
            <img src={c.src} alt={c.alt} />
            <figcaption>{open < 0 && <b>{c.name}</b>}<span>사진: {c.photo}</span></figcaption>
          </motion.figure>
        ))}
        {CASES.map((c, k) => (
          <div key={c.key} className={`case-text ${k === open ? "is-on" : ""}`} inert={k !== open}>
            <h3>{c.name}</h3>
            <CaseText k={k} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* 10 ─ 결론 */
function Start({ b, flow }: ViewProps) {
  const [refs, setRefs] = useState(false);
  const end = b >= 4;
  useEffect(() => { if (!end) setRefs(false); }, [end]);
  useEffect(() => {
    if (!refs) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setRefs(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [refs]);
  return (
    <div className={`start ${end && !flow ? "is-end" : ""}`}>
      <div className="plan" inert={end && !flow}>
        <h2>어디부터 시작할까<small>도입 우선순위</small></h2>
        <ol className="stairs">
          {STEPS.map(([name, desc, cost], k) => (
            <li key={name} className={b >= k + 1 ? "is-on" : ""}>
              <div className="stair-text"><b>{name}</b><p>{desc}</p></div>
              <div className="stair-block"><strong>{cost}</strong><i>{k + 1}</i></div>
            </li>
          ))}
        </ol>
        <p className={`hold ${b >= 3 ? "is-on" : ""}`}><b>보류</b> ESS · V2H(국내 가정용 미상용) · LLM 자율 에이전트: 아직 비용·성숙도 측면에서 이르다</p>
      </div>
      {!flow && <Photo list={["hero-full"]} now={0} className="photo-full photo-end" alt="모든 것을 갖추고 불을 밝힌 같은 집" />}
      <div className="closing" inert={!end && !flow}>
        <p className="final-line">먼저 줄이고,<br />깨끗하게 채우고,<br />똑똑하게 돌린다.</p>
        {flow && <House s={COMPLETE} label="완성된 주인공 집" />}
        <div className="qa">
          <p>질문 받습니다</p>
          <button aria-expanded={refs} aria-controls="refs" onClick={(e) => { setRefs(!refs); if (e.detail) e.currentTarget.blur(); }}>{refs ? "참고자료 닫기" : "참고자료 펼치기"}</button>
        </div>
        <ol id="refs" className={`refs ${refs ? "is-on" : ""}`} hidden={!refs}>{REFERENCES.map((r) => <li key={r}>{r}</li>)}</ol>
      </div>
    </div>
  );
}

export const SCENE_VIEWS: ((p: ViewProps) => React.ReactNode)[] = [
  Intro, Why, Timeline, Passive, Active, Ai, Sarang, Tech, Effects, Cases, Start,
];
