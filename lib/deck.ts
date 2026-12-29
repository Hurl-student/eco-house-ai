// 발표의 단일 원본: 장면, 비트, 대본. 화면과 발표자 창이 모두 이 파일을 읽는다.

export type Tone = "forest" | "cream" | "sage";

export type SceneDef = {
  id: number;
  name: string;
  tone: Tone;
  /** 대본. 문장 단위로 나눠 두고 비트마다 지금 말할 문장을 가리킨다. */
  script: string[];
  /** cue: 이 비트에서 화면에 보이는 것 / say: 지금 말할 문장 번호 */
  beats: { cue: string; say: number[]; weight?: number }[];
};

export const PASSIVE = [
  ["남향 배치", "겨울 햇빛은 받고 여름 햇빛은 차단"],
  ["고단열 · 고기밀", "열이 새는 틈을 최소화"],
  ["열교 차단", "구조체를 타고 빠지는 열 손실 제거"],
  ["3중 유리창", "창을 통한 손실 대폭 감소"],
  ["외부 차양", "여름 냉방 부하 저감"],
] as const;

export const ACTIVE = [
  ["히트펌프", "적은 전기로 많은 열 (높은 COP)"],
  ["전열교환기", "버리는 열을 회수하는 환기"],
  ["태양광 발전", "지붕에서 직접 전기 생산"],
  ["ESS (에너지저장장치)", "남는 전기를 저장해 자립률 향상"],
] as const;

export const LOOP = ["센서 측정", "데이터 수집", "AI 판단·예측", "자동 제어", "사람 확인·학습"] as const;

export const TECH = [
  ["예측형 냉난방 제어", "날씨·재실을 예측해 미리 가동", "MPC·강화학습"],
  ["HEMS (가정 에너지관리)", "전력 사용을 실시간 분석하고 최적 배분", ""],
  ["가전 AI 절약모드", "사용 패턴을 학습해 소비전력 자동 절감", ""],
  ["자동 수요반응(DR)", "전력이 비쌀 때 사용을 자동으로 줄임", ""],
  ["재실·행동 감지 제어", "사람 유무에 맞춰 냉난방·조명 자동 조절", ""],
] as const;

export const EFFECTS = [
  ["8~20%", "", "예측형 냉난방 제어", "난방 에너지 절감", "현장 실증"],
  ["30%", "약", "가전 AI 절약모드", "세탁기 소비전력", "Carbon Trust 검증"],
  ["20.9%", "최대", "강화학습 기반 제어", "냉난방 에너지 절감", "연구"],
] as const;

export const STEPS = [
  ["무료 서비스부터", "에너지캐시백 · 국민DR · 가전 AI 절약모드", "0원"],
  ["스마트·예측형 온도 제어", "스마트 온도조절기 등 운전 최적화", "수십만 원"],
  ["태양광 + HEMS", "직접 생산 + 가정 에너지관리 시스템", "수백만 원~"],
] as const;

export const REFERENCES = [
  "UNEP · GlobalABC (2024/2025). Global Status Report for Buildings and Construction.",
  "김낙현 (2023). 공동주택 생애주기별 탄소배출량 평가. 그린줌.",
  "Applied Energy (2024) — 예측형 냉난방(MPC) 제어 현장 실증.",
  "삼성전자 (2025). SmartThings AI 절약모드 (Carbon Trust 검증).",
  "arXiv (2025) — 강화학습 기반 건물 에너지 제어.",
  "국토교통부 (2019). 임대형 제로에너지 단독주택 298가구 입주.",
  "사례 사진: 매일신문 · Wikimedia Commons · 전자신문",
];

export const SCENES: SceneDef[] = [
  {
    id: 1, name: "인트로", tone: "forest",
    script: [
      "집을 지을 때와 살 때, 언제 탄소가 더 많이 나올까요?",
      "오늘은 그 답과 함께, 집이 탄소를 줄이는 세 단계를 보여드리겠습니다.",
    ],
    beats: [
      { cue: "제목과 주인공 집", say: [] },
      { cue: "질문: 우리 집의 탄소는 언제 가장 많이 나올까?", say: [0, 1] },
    ],
  },
  {
    id: 2, name: "왜 건물인가", tone: "cream",
    script: [
      "전 세계 에너지의 32%, 이산화탄소의 34%가 건물과 건설에서 나옵니다.",
      "거의 세 칸 중 한 칸이 건물의 몫입니다.",
    ],
    beats: [{ cue: "점 100개 중 32개, 34개", say: [0, 1] }],
  },
  {
    id: 3, name: "71%는 운영에서", tone: "cream",
    script: [
      "답은 '살 때'입니다.",
      "짓는 건 한 번이지만 냉난방과 전기는 50년 내내 쓰기 때문에, 탄소의 71%가 운영 단계에서 나옵니다.",
    ],
    beats: [
      { cue: "0년: 생산 탄소가 한 번에 생긴다", say: [0] },
      { cue: "25년: 운영 탄소가 해마다 쌓인다", say: [1], weight: 2.4 },
      { cue: "50년: 생산 29%, 운영 71%", say: [1], weight: 2.4 },
    ],
  },
  {
    id: 4, name: "패시브", tone: "cream",
    script: [
      "첫 단계는 설비 없이 수요 자체를 줄이는 것입니다.",
      "건물의 껍데기를 튼튼하게 만들면 애초에 필요한 에너지가 줄어듭니다.",
    ],
    beats: [
      { cue: "집 앞에 도착", say: [0] },
      { cue: "남향 배치", say: [1], weight: 1.8 },
      { cue: "고단열 · 고기밀", say: [1], weight: 1.8 },
      { cue: "열교 차단", say: [1], weight: 1.8 },
      { cue: "3중 유리창", say: [1], weight: 1.8 },
      { cue: "외부 차양", say: [1], weight: 1.8 },
    ],
  },
  {
    id: 5, name: "액티브", tone: "sage",
    script: [
      "줄어든 수요는 효율 높은 설비와 재생에너지로 채웁니다.",
      "히트펌프는 적은 전기로 많은 열을 만들고, 태양광과 ESS로 집이 직접 전기를 만들고 저장합니다.",
    ],
    beats: [
      { cue: "액티브 단계 시작", say: [0], weight: 1.8 },
      { cue: "히트펌프", say: [1], weight: 1.8 },
      { cue: "전열교환기", say: [1], weight: 1.8 },
      { cue: "태양광 발전", say: [1], weight: 1.8 },
      { cue: "ESS (에너지저장장치)", say: [1], weight: 1.8 },
    ],
  },
  {
    id: 6, name: "AI", tone: "forest",
    script: [
      "마지막으로 AI가 이 집을 운전합니다.",
      "측정하고, 예측해서 자동으로 제어하고, 사람이 확인한 결과로 다시 학습하는 고리입니다.",
      "스마트팜이 작물을 키우는 원리와 같습니다.",
    ],
    beats: [
      { cue: "AI 고리 등장", say: [0], weight: 1.8 },
      { cue: "센서 측정", say: [1], weight: 1.8 },
      { cue: "데이터 수집", say: [1], weight: 1.8 },
      { cue: "AI 판단·예측", say: [1], weight: 1.8 },
      { cue: "자동 제어", say: [1], weight: 1.8 },
      { cue: "사람 확인·학습 (고리가 닫힌다)", say: [1, 2], weight: 1.8 },
    ],
  },
  {
    id: 7, name: "나만의 워크플로우", tone: "forest",
    script: [
      "지금까지는 이미 있는 기술이었습니다. 이제부터는 제가 직접 설계한 집을 보여드리겠습니다.",
      "이 집의 벽 속에는 에너지원과 역할을 하나씩 맡은 AI 봇 아홉이 삽니다. 봇들은 벽 속의 길을 따라 집 곳곳을 돌아다닙니다.",
      "해담이 낮에 남는 태양광 전기를 찾으면, 온기가 그 전기로 온돌 바닥에 열을 저금해 둡니다. 비싼 배터리 대신 집 자체가 배터리가 되는 셈입니다.",
      "사계는 계절에 맞춰 냉난방을, 숨결은 미세먼지를 보면서 환기를 맡습니다.",
      "그리고 에너지원이 아니라 '관점'을 맡은 봇들도 있습니다. 탄소, 요금, 쾌적, 집 건강. 서로 원하는 게 달라서, 이들이 회의를 합니다.",
      "봇이 필요하면 벽을 두 번 두드리거나 박수를 두 번 치면 됩니다. 그러면 벽 속의 봇이 천장 프로젝터를 통해 눈앞에 나타납니다.",
      "궁금한 건 그냥 물어보면 됩니다. 집이 지금 무엇을 하고 있는지 사람이 언제든 알 수 있어야 믿고 맡길 수 있으니까요.",
      "매일 아침 봇들은 사랑방에 모여 회의를 합니다. 싼 시간과 깨끗한 시간이 다르면 서로 의견이 부딪히는데, 의장인 좌장이 가족이 정한 우선순위로 하루 계획을 정합니다.",
      "회의 결과는 매일 아침 가족의 Gmail로 데일리 리포트가 되어 옵니다. 집이 어제 무엇을 했고 오늘 무엇을 할지 한눈에 알 수 있습니다.",
      "이 설계는 앞에서 본 AI 고리를 그대로 따릅니다. 여러 에이전트, 소리 인식, 자동 리포트는 지금도 만들 수 있는 기술이고, 벽 속을 다니는 봇과 공중의 입체 영상은 제 상상입니다.",
    ],
    beats: ["사랑방 회의: 집 안으로", "벽 속의 길과 봇 아홉", "해담과 온기: 열 은행", "사계와 숨결", "역할 봇 넷", "호출: 톡톡 또는 박수 (C 키)", "대화 (숫자 1·2·3)", "아침 사랑방 회의", "데일리 리포트", "고리 완성, 현실과 상상"]
      .map((cue, k) => ({ cue, say: [k] })),
  },
  {
    id: 8, name: "대표 AI 기술", tone: "cream",
    script: [
      "실제로 집에 들어가는 AI 기술은 이 다섯 가지입니다.",
      "하나씩 보면, 결국 모두 '측정하고 예측해서 제어하는' 같은 고리를 쓰고 있습니다.",
    ],
    beats: [
      { cue: "기술 5가지 목록", say: [0] },
      ...TECH.map((t) => ({ cue: t[0], say: [1] })),
    ],
  },
  {
    id: 9, name: "최적화 효과", tone: "sage",
    script: [
      "예측형 냉난방 제어는 실제 현장에서 난방 에너지를 8~20% 줄였고,",
      "가전 AI 절약모드는 세탁기 소비전력을 약 30% 줄였습니다.",
      "강화학습 제어는 아직 연구 단계지만 최대 20.9%까지 보고됐습니다.",
    ],
    beats: [
      { cue: "효과 수치 세 가지", say: [] },
      { cue: "8~20% 예측형 냉난방 제어", say: [0] },
      { cue: "약 30% 가전 AI 절약모드", say: [1] },
      { cue: "최대 20.9% 강화학습 기반 제어", say: [2] },
    ],
  },
  {
    id: 10, name: "실제 사례", tone: "cream",
    script: [
      "실제로 이런 집들이 있습니다.",
      "로렌하우스는 앞에서 본 단열·3중 창호·열회수 환기·태양광을 그대로 적용해 같은 규모 아파트보다 에너지를 약 60% 덜 씁니다.",
      "영국 BedZED는 전기 45%, 난방 열 81%를 줄였고,",
      "부산 에코델타 스마트빌리지는 쓰는 것보다 많은 에너지를 만든다고 보도됐습니다.",
    ],
    beats: [
      { cue: "사례 사진 3장", say: [0] },
      { cue: "로렌하우스 (한국)", say: [1] },
      { cue: "BedZED (영국)", say: [2] },
      { cue: "에코델타 스마트빌리지 (부산)", say: [3] },
    ],
  },
  {
    id: 11, name: "어디부터 시작할까", tone: "forest",
    script: [
      "시작은 돈이 들지 않는 것부터입니다.",
      "에너지캐시백과 가전 AI 절약모드로 시작하고,",
      "다음은 스마트 온도 제어,",
      "여유가 되면 태양광과 HEMS로 넓혀 가면 됩니다.",
      "정리하면, 먼저 줄이고, 깨끗하게 채우고, 똑똑하게 돌린다.",
      "감사합니다.",
    ],
    beats: [
      { cue: "도입 우선순위 제목", say: [0] },
      { cue: "1단 무료 서비스부터", say: [1] },
      { cue: "2단 스마트·예측형 온도 제어", say: [2] },
      { cue: "3단 태양광 + HEMS, 보류 항목", say: [3] },
      { cue: "마무리 문장과 완성된 집", say: [4, 5] },
    ],
  },
];

export type Beat = { scene: number; local: number; cue: string; say: number[]; at: number };

/** at: 스크롤 위치(비트 간격 단위). 50년 타임라인 구간만 더 길다. */
export const BEATS: Beat[] = (() => {
  let at = -1;
  return SCENES.flatMap((s, scene) =>
    s.beats.map((b, local) => ({ scene, local, cue: b.cue, say: b.say, at: (at += b.weight ?? 1) })),
  );
})();

export const LAST = BEATS.length - 1;
export const firstBeatOf = (scene: number) => BEATS.findIndex((b) => b.scene === scene);
export const clampBeat = (i: number) => Math.min(LAST, Math.max(0, i));

export const CHANNEL = "eco-house-deck";
export type Msg = { type: "beat"; i: number } | { type: "go"; i: number } | { type: "hello" }
  /** 사랑방 데모: call 호출, mic 마이크, 1~3 질문 */
  | { type: "demo"; key: string } | { type: "sense"; v: number };

/** 발표 키 → 이동할 비트. 해당 없으면 null */
export function keyToBeat(e: KeyboardEvent, now: number): number | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  switch (e.key) {
    case "ArrowRight": case "ArrowDown": case "PageDown": return clampBeat(now + 1);
    case " ": return clampBeat(now + (e.shiftKey ? -1 : 1));
    case "ArrowLeft": case "ArrowUp": case "PageUp": return clampBeat(now - 1);
    case "Home": return 0;
    case "End": return LAST;
    default: return null;
  }
}
