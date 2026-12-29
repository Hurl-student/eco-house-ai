// 주인공 집. 발표 전체가 이 SVG 하나를 상태값으로 켜고 끄며 다시 쓴다.
// 좌표는 1100 x 720 단면. 왼쪽이 남쪽이다.

export type Part =
  | "sun" | "heatpump" | "erv" | "pv" | "ess" | "washer" | "person" | "sensors" | "core" | "graph";

export type HouseState = {
  /** 0 골조만, 1~5 패시브 항목까지 완성 */
  passive: number;
  /** 0 없음, 1~4 액티브 항목까지 완성 */
  active: number;
  /** 0 없음, 1~5 AI 고리 단계까지 완성 */
  ai: number;
  /** 열 손실 화살표를 보일지 (장면 4) */
  leaks?: boolean;
  /** 지금 막 바뀐 부분. 설명용 주석(빛, 확대 그림)을 또렷하게 보여준다 */
  now?: string;
  /** 지정하면 나머지는 흐려지고 이 부분만 남는다 */
  focus?: Part[];
  /** 예측 그래프 종류 */
  graph?: "temp" | "price" | null;
  /** 사람이 있는 방만 밝힌다 */
  occupied?: boolean;
  draw?: boolean;
};

export const COMPLETE: HouseState = { passive: 5, active: 4, ai: 5, graph: null };

const SLOPE = 180 / 340;
const roofY = (x: number, drop = 0) => 140 + drop + SLOPE * Math.abs(640 - x);
const p = (...pts: [number, number][]) => pts.map(([x, y]) => `${x},${y}`).join(" ");

/** 벽에서 안쪽으로 d만큼 들어간 단면 윤곽 */
const shell = (d: number, floor: number): [number, number][] => {
  const drop = d / Math.cos(Math.atan(SLOPE));
  const l = 300 + d, r = 800 - d;
  return [[l, floor], [l, roofY(l, drop)], [640, 140 + drop], [r, roofY(r, drop)], [r, floor]];
};

const OUT = 16; // 구조체 두께
const INS = 36; // 구조체 + 단열
const mid = (OUT + INS) / 2;
const midDrop = mid / Math.cos(Math.atan(SLOPE));

const WIN = [
  { y: 388, h: 66 }, // 2층 남쪽 창
  { y: 500, h: 112 }, // 1층 남쪽 창
];

const SENSORS: [number, number][] = [[455, 300], [618, 400], [455, 494], [604, 494]];
const CORE: [number, number] = [640, 566];

const RL = Math.hypot(340, 180);
const ANG = (-Math.atan(SLOPE) * 180) / Math.PI;

export function House({ s, label, crop }: { s: HouseState; label?: string; crop?: string }) {
  const { passive: P, active: A, ai: I, focus, now } = s;
  const on = (v: boolean) => `h-part ${v ? "is-on" : ""}`;
  const dim = (...parts: Part[]) =>
    focus ? (parts.some((x) => focus.includes(x)) ? "h-focus is-hot" : "h-focus is-dim") : "h-focus";
  const base = focus ? "h-focus is-soft" : "h-focus";

  return (
    <svg
      viewBox={crop ?? "0 0 1100 720"}
      className={`house ${s.draw ? "is-drawing" : ""}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* 해와 빛 */}
      <g className={dim("sun")}>
        <g className={`h-rays ${on(P >= 1)} ${now === "sun" ? "is-now" : ""}`}>
          <circle cx="74" cy="330" r="27" className="h-sun" />
          {[404, 520, 604].map((y) => (
            <path key={y} className="h-ray" d={`M118 ${y - 0.554 * 182}L292 ${y - 4}`} />
          ))}
          <text x="74" y="386" className="h-text" textAnchor="middle">겨울 해</text>
        </g>
        <g className={`h-rays ${on(P >= 1)} ${now === "sun" || now === "shade" ? "is-now" : ""}`}>
          <circle cx="186" cy="50" r="27" className="h-sun is-high" />
          <path className="h-ray is-high" d="M206 92L262 322" />
          <path className="h-ray is-high" d="M232 88L286 306" />
          <text x="142" y="58" className="h-text" textAnchor="end">여름 해</text>
          <path className={`h-ray is-high ${on(P >= 5)}`} d="M182 96L272 474" />
        </g>
      </g>

      {/* 땅 */}
      <path className={`h-line h-draw ${base}`} d="M24 640H300M800 640H1076" />
      <g className={`h-thin h-draw ${base}`}>
        <path d="M968 640c-14-34 2-58 24-62 20 6 32 30 18 62M1010 640c-4-22 10-40 26-42 16 4 22 24 12 42" />
        <path d="M992 640v-34M1032 640v-22" />
      </g>

      {/* 방 */}
      <g className={base}>
        <polygon className="h-room" points={p(...shell(OUT, 624))} />
      </g>
      <g className={dim("sun")}>
        <g className={on(P >= 1)}>
          <polygon className="h-light" points={p([316, 400], [316, 452], [349, 470], [443, 470])} />
          <polygon className="h-light" points={p([316, 516], [316, 610], [341, 624], [511, 624])} />
        </g>
      </g>
      <g className={`h-occupied ${s.occupied ? "is-on" : ""}`}>
        <rect x="336" y="484" width="242" height="140" />
      </g>

      {/* 가구: 늘 같은 자리에 있다 */}
      <g className={`h-thin h-draw ${base}`}>
        <path d="M456 470v-34M456 456h108v14M456 446h26q8 0 8 10" />
        <path d="M366 624v-30q0-8 8-8h6v20h84v-20h6q8 0 8 8v30M380 592v-14q0-8 8-8h68q8 0 8 8v14" />
        <path d="M580 484v140M580 470V326" />
      </g>
      <g className={dim("washer")}>
        <g className="h-device h-draw">
          <rect x="690" y="416" width="50" height="54" rx="4" />
          <circle cx="715" cy="446" r="15" />
          <path d="M698 425h12" />
        </g>
      </g>

      {/* 구조체 */}
      <g className={base}>
        <polygon className="h-shell h-draw" points={p([300, 640], ...shell(0, 640).slice(1, 4), [800, 640])} />
        <path
          className="h-solid h-fade"
          fillRule="evenodd"
          d={`M300 640L300 320L640 140L800 ${roofY(800)}L800 640ZM${shell(OUT, 624).map((q) => q.join(" ")).join("L")}Z`}
        />
        <rect className="h-solid h-fade" x="300" y="470" width="500" height="14" />
        <path className="h-eave h-draw" d={`M300 ${roofY(300) + 4}L258 ${roofY(258) + 4}M800 ${roofY(800) + 4}L826 ${roofY(826) + 4}`} />
      </g>

      {/* 단열: 껍데기 안쪽이 채워진다 */}
      <g className={base}>
        <g className={`h-insul ${P >= 2 ? "is-on" : ""}`}>
          {[
            `M${300 + mid} 614V494M${300 + mid} 460V${roofY(300 + mid, midDrop)}L640 ${140 + midDrop}L${800 - mid} ${roofY(800 - mid, midDrop)}V460M${800 - mid} 494V614H${300 + mid}`,
          ].map((d) => (
            <g key="i">
              <path className="h-insul-band" d={d} pathLength={1} />
              <path className="h-insul-hatch" d={d} />
            </g>
          ))}
        </g>
        {/* 열교 차단재: 바닥판이 외벽에 닿던 자리 */}
        <g className={on(P >= 3)}>
          <rect className="h-break" x="300" y="466" width="36" height="22" />
          <rect className="h-break" x="764" y="466" width="36" height="22" />
        </g>
        <g className={`h-note ${on(now === "bridge")}`}>
          <circle cx="318" cy="477" r="30" />
          <circle cx="782" cy="477" r="30" />
        </g>
      </g>

      {/* 남쪽 창 */}
      <g className={base}>
        {WIN.map((w) => (
          <g key={w.y}>
            <rect className="h-gap" x="298" y={w.y} width="40" height={w.h} />
            <path className="h-line" d={`M298 ${w.y}h40M298 ${w.y + w.h}h40`} />
            <path className="h-glass" d={`M308 ${w.y}v${w.h}`} />
            <g className={on(P >= 4)}>
              <path className="h-glass" d={`M318 ${w.y}v${w.h}M328 ${w.y}v${w.h}`} />
            </g>
          </g>
        ))}
        <g className={`h-note ${on(now === "glass")}`}>
          <path d="M296 556L214 556" />
          <circle cx="150" cy="556" r="66" className="h-lens" />
          <path className="h-glass is-big" d="M128 508v96M150 502v108M172 508v96" />
        </g>
      </g>

      {/* 외부 차양 */}
      <g className={base}>
        <g className={on(P >= 5)}>
          <path className="h-shade" d="M300 380L258 388M300 492L258 500" />
          <path className="h-thin" d="M300 364L262 386M300 476L262 498" />
        </g>
      </g>

      {/* 열 손실 */}
      <g className={on(!!s.leaks)} style={s.leaks && now === "sun" ? { opacity: 0.3 } : undefined}>
        <g className={on(P < 2)}>
          <Leak d="M440 226q-14-14-6-30t-8-30" tip={[426, 166, -100]} />
          <Leak d="M548 170q-14-14-6-30t-8-30" tip={[534, 110, -100]} />
          <Leak d="M736 178q14-12 8-28t12-28" tip={[756, 122, -70]} />
          <Leak d="M816 390q14-10 28 0t30 0" tip={[874, 390, 0]} />
          <Leak d="M816 556q14-10 28 0t30 0" tip={[874, 556, 0]} />
        </g>
        <g className={on(P < 3)}>
          <Leak d="M812 477q14-10 28 0t44 0" tip={[884, 477, 0]} bold />
          <Leak d="M288 477q-14-10-28 0t-44 0" tip={[216, 477, 180]} bold />
        </g>
        <g className={on(P < 4)}>
          <Leak d="M290 430q-14-10-28 0t-30 0" tip={[232, 430, 180]} />
          <Leak d="M290 560q-14-10-28 0t-30 0" tip={[232, 560, 180]} />
        </g>
      </g>

      {/* 태양광 */}
      <g className={dim("pv")}>
        <g className={on(A >= 3)}>
          <g transform={`translate(300 320) rotate(${ANG})`}>
            {[0, 1, 2, 3].map((i) => {
              const w = 78, x = 18 + i * (w + 8);
              return (
                <g key={i}>
                  <rect className="h-panel" x={x} y={-22} width={w} height={11} rx="1.5" />
                  <path className="h-cell" d={`M${x + w / 3} -22v11M${x + (2 * w) / 3} -22v11`} />
                  <path className="h-line" d={`M${x + 12} -11v9M${x + w - 12} -11v9`} />
                </g>
              );
            })}
            <path className="h-thin" d={`M${RL - 10} -4h-4`} />
          </g>
          <path className="h-wire" d="M590 178V604H698" />
        </g>
      </g>

      {/* 전열교환기 */}
      <g className={dim("erv")}>
        <g className={on(A >= 2)}>
          <path className="h-air-out" d="M604 352V322H660L724 282H862" />
          <path className="h-air-in" d="M862 322H724L660 282H626V262" />
          <path className="h-tip-out" d="M856 272l14 10-14 10z" />
          <path className="h-tip-in" d="M616 268l10-14 10 14z" />
          <rect className="h-box" x="652" y="266" width="80" height="72" rx="4" />
          <path className="h-air-out" d="M660 322L724 282" />
          <path className="h-air-in" d="M724 322L660 282" />
          <path className={`h-swap ${on(now === "erv")}`} d="M676 296v12M708 296v12M671 303l5 6 5-6M703 303l5 6 5-6" />
        </g>
      </g>

      {/* 히트펌프 */}
      <g className={dim("heatpump")}>
        <g className={on(A >= 1)}>
          <rect className="h-box" x="862" y="556" width="84" height="80" rx="5" />
          <circle className="h-device" cx="896" cy="596" r="25" />
          <path className="h-device" d="M896 596q4-16 14-14M896 596q12 10 4 19M896 596q-17 5-20-6M932 570v52" />
          <path className="h-heat" pathLength={1} d="M862 616H350" />
          <path className="h-heat-up" d="M352 604q-7-8 0-16t0-16M491 604q-7-8 0-16t0-16M564 604q-7-8 0-16t0-16" />
        </g>
      </g>

      {/* ESS */}
      <g className={dim("ess")}>
        <g className={on(A >= 4)}>
          <rect className="h-box" x="700" y="516" width="50" height="94" rx="5" />
          <path className="h-line" d="M716 510h18" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} className="h-charge" x="707" y={524 + i * 21} width="36" height="16" rx="1.5" />
          ))}
        </g>
      </g>

      {/* 사람 */}
      <g className={dim("person")}>
        <g className={on(I >= 1 || !!s.occupied)}>
          <circle className="h-person" cx="528" cy="536" r="12" />
          <path className="h-person" d="M508 612V572q0-16 20-16t20 16v40z" />
        </g>
        <g className={on(I >= 5)}>
          <path className="h-cmd" d="M618 566H556" />
          <circle className="h-check" cx="528" cy="582" r="15" />
          <path className="h-check-mark" d="M520.5 582.5l5.500 5.500 10-11" />
        </g>
      </g>

      {/* 센서와 데이터 선 */}
      <g className={dim("sensors")}>
        <g className={on(I >= 2)}>
          <path className="h-data" d="M455 300H566V552H618M618 400V546M455 494V506H566M604 494H618" />
        </g>
        <g className={on(I >= 1)}>
          {SENSORS.map(([x, y]) => (
            <g key={x + "-" + y}>
              <circle className="h-sensor-ring" cx={x} cy={y} r="15" />
              <circle className="h-sensor" cx={x} cy={y} r="7" />
            </g>
          ))}
        </g>
      </g>

      {/* 명령선: 코어 → 히트펌프, 환기, 배터리 */}
      <g className={dim("core")}>
        <g className={on(I >= 4)}>
          <path className="h-cmd" d="M660 548V350M660 360" />
          <path className="h-cmd-tip" d="M650 354l10-13 10 13z" />
          <path className="h-cmd" d="M664 566H690" />
          <path className="h-cmd-tip" d="M686 556l13 10-13 10z" />
          <path className="h-cmd" d="M640 590V606H680V632H838V584H850" />
          <path className="h-cmd-tip" d="M848 574l13 10-13 10z" />
        </g>
        <g className={on(I >= 2)}>
          <rect className="h-core" x={CORE[0] - 24} y={CORE[1] - 24} width="48" height="48" rx="8" />
          <text x={CORE[0]} y={CORE[1] + 9} className="h-core-text" textAnchor="middle">AI</text>
        </g>
      </g>

      {/* 예측 그래프 */}
      <g className={dim("graph")}>
        <g className={on(!!s.graph)}>
          <path className="h-lead" d="M664 552L676 500H806L858 456" />
          <rect className="h-chart" x="858" y="346" width="222" height="150" rx="6" />
          <path className="h-thin" d="M880 466H1058" />
          {s.graph === "price" ? (
            <>
              <path className="h-curve" d="M880 446C920 446 926 440 944 416S972 384 986 384S1012 440 1058 446" />
              <path className="h-cut" d="M944 428H1024" />
              <text x="969" y="374" className="h-text" textAnchor="middle">전력 요금</text>
            </>
          ) : (
            <>
              <path className="h-curve" d="M880 430C900 450 912 452 930 436S962 396 982 396" />
              <path className="h-curve is-next" d="M982 396C1004 396 1014 446 1058 440" />
              <circle className="h-sensor" cx="982" cy="396" r="6" />
              <text x="969" y="376" className="h-text" textAnchor="middle">내일 기온 예측</text>
            </>
          )}
        </g>
      </g>
    </svg>
  );
}

function Leak({ d, tip: [x, y, r], bold }: { d: string; tip: [number, number, number]; bold?: boolean }) {
  return (
    <g className={`h-leak ${bold ? "is-bold" : ""}`}>
      <path d={d} />
      <path className="h-leak-tip" d="M-2 -9L13 0L-2 9z" transform={`translate(${x} ${y}) rotate(${r})`} />
    </g>
  );
}
