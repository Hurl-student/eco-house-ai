// 「나만의 워크플로우」 장면의 자료: 봇 아홉, 벽 속 길, 카메라, 예시 대화.
// 좌표는 192×108 화면 기준이며 film/sarang.py 가 Blender 카메라로 투영해 얻은 값이다.
export type Pt = [number, number];
export type Bot = { id: string; job: string; kind: "source" | "role" | "chair"; low: string; high: string; size: number; home: string; seat: Pt; say?: string; card?: string; tag: Pt };

export const NODES: Record<string, Pt> = {
  WB: [72.9, 94.1], W0: [72.9, 85.5], W1: [72.9, 75], WM: [72.9, 64.8], W2: [72.9, 51.3], WT: [72.9, 42],
  S1: [88.4, 64.8], S2: [112.9, 64.8], UM: [134.5, 64.8], PM: [143.6, 64.8], S4: [163, 64.8], EM: [176.7, 64.8],
  U2: [134.5, 51.3], UT: [134.5, 42], P1: [143.6, 79], PB: [143.6, 94.1], G1: [88.4, 94.1], G2: [108.4, 94.1], G3: [165, 94.1], EB: [176.7, 94.1],
  R1: [103.9, 42], RE: [176.7, 42],
};
export const EDGES: [string, string][] = [
  ["WB", "W0"], ["W0", "W1"], ["W1", "WM"], ["WM", "W2"], ["W2", "WT"], ["WT", "R1"], ["R1", "UT"], ["UT", "RE"],
  ["WM", "S1"], ["S1", "S2"], ["S2", "UM"], ["UM", "PM"], ["PM", "S4"], ["S4", "EM"], ["UM", "U2"], ["U2", "UT"],
  ["PM", "P1"], ["P1", "PB"], ["WB", "G1"], ["G1", "G2"], ["G2", "PB"], ["PB", "G3"], ["G3", "EB"],
];

/** 벽 속 길에서 가장 짧은 경로 */
export function route(from: string, to: string): string[] {
  const dist: Record<string, number> = { [from]: 0 }, prev: Record<string, string> = {}, open = new Set([from]);
  while (open.size) {
    const u = [...open].sort((a, b) => dist[a] - dist[b])[0];
    if (u === to) break;
    open.delete(u);
    for (const [a, b] of EDGES) {
      const v = a === u ? b : b === u ? a : null;
      if (!v) continue;
      const d = dist[u] + Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]);
      if (d < (dist[v] ?? Infinity)) { dist[v] = d; prev[v] = u; open.add(v); }
    }
  }
  const out = [to];
  while (out[0] !== from && prev[out[0]]) out.unshift(prev[out[0]]);
  return out;
}

export const BOTS: Bot[] = [
  { id: "해담", job: "태양광 발전", kind: "source", low: "#d98200", high: "#ffe27a", size: 6.4, home: "R1", seat: [84, 50.5], tag: [0, 6] },
  { id: "온기", job: "열 은행", kind: "source", low: "#d2341a", high: "#ffab6b", size: 6.4, home: "G2", seat: [94.6, 49.4], tag: [0, -6] },
  { id: "사계", job: "냉난방", kind: "source", low: "#00808a", high: "#7ff0e4", size: 6.4, home: "PB", seat: [117, 49.4], tag: [-1, 0] },
  { id: "숨결", job: "환기", kind: "source", low: "#7f93a8", high: "#ffffff", size: 6.4, home: "S1", seat: [127.6, 50.5], tag: [1, 0] },
  { id: "푸름", job: "탄소", kind: "role", low: "#1f8a34", high: "#b6f08a", size: 5.2, home: "W0", seat: [89, 60], tag: [1, 0], say: "깨끗한 시간", card: "깨끗한 시간에" },
  { id: "알뜰", job: "지갑", kind: "role", low: "#6b2fd0", high: "#d3a8ff", size: 5.2, home: "W1", seat: [100.3, 60], tag: [1, 0], say: "싼 시간", card: "싼 시간에" },
  { id: "아늑", job: "쾌적", kind: "role", low: "#d02a78", high: "#ffb0d2", size: 5.2, home: "P1", seat: [111.6, 60], tag: [-1, 0], say: "가족의 쾌적", card: "따뜻하게" },
  { id: "튼튼", job: "집 건강", kind: "role", low: "#6a4a2c", high: "#d9b48a", size: 5.2, home: "G3", seat: [122.9, 60], tag: [0, -5.6], say: "기계의 건강", card: "기계는 쉬게" },
  { id: "좌장", job: "의장", kind: "chair", low: "#2852f5", high: "#7ec9ff", size: 8.6, home: "U2", seat: [105.8, 47.6], tag: [0, 7.2] },
];

export const PROJECTOR: Pt = [112.9, 67.4];
export const EYE: Pt = [112.9, 77.5];

/** 화면마다 한 번 움직이는 카메라: 집의 점 p 를 화면의 점 q 에 놓고 s 배 */
export const CAMERA: { p: Pt; q: Pt; s: number }[] = [
  { p: [120, 60], q: [120, 60], s: 1 },
  { p: [120, 60], q: [120, 60], s: 1 },
  { p: [120, 60], q: [120, 60], s: 1 },
  { p: [72.9, 80], q: [70, 73.6], s: 1.24 },
  { p: [120, 60], q: [120, 60], s: 1 },
  { p: [112.9, 77.5], q: [125, 63], s: 1.5 },
  { p: [112.9, 77.5], q: [125, 63], s: 1.5 },
  { p: [105.8, 55], q: [126, 44], s: 1.7 },
  { p: [120, 60], q: [120, 60], s: 1 },
  { p: [120, 60], q: [120, 60], s: 1 },
];

export const COPY: [string, string][] = [
  ["사랑방 회의", "벽 속에 사는 AI 가족"],
  ["벽 속에 사는 봇 아홉", "에너지원을 맡은 봇 넷, 관점을 맡은 봇 넷, 그리고 회의를 이끄는 좌장"],
  ["집이 곧 열 은행", "해담이 찾은 남는 태양광 전기를 온기가 온돌 바닥에 열로 저금한다"],
  ["냉난방과 환기", "사계는 계절에 맞춰 냉난방을, 숨결은 미세먼지를 보며 환기를 맡는다"],
  ["관점을 맡은 봇 넷", "서로 원하는 게 달라서 회의를 한다"],
  ["톡톡, 또는 짝짝", "벽을 두 번 두드리거나 박수를 두 번 치면 봇이 눈앞에 나타난다"],
  ["궁금하면 물어본다", ""],
  ["매일 아침,\n사랑방 회의", "부딪히는 제안을 좌장이 가족의 우선순위로 하나로 합친다"],
  ["데일리 리포트", "회의 결과가 매일 아침 가족의 메일로 온다"],
  ["AI 고리 그대로", ""],
];

export const TALK: [string, string][] = [
  ["지금 집 상태 어때?", "모두 괜찮아요. 낮에 남은 태양광 전기는 온돌에 저금해 뒀고, 저녁에 꺼내 쓸 거예요."],
  ["오늘 저녁은 언제 따뜻해져?", "가족 일정에 맞춰서 귀가 전에 바닥을 데워 둘게요."],
  ["환기는 언제 해?", "바깥 미세먼지가 낮아지는 시간에 맞춰 할게요."],
];

export const MAIL: [string, string][] = [
  ["어제 한 일", "낮에 남은 태양광 전기로 온돌을 데워 저녁 난방에 썼어요."],
  ["오늘 계획", "오후에 햇빛이 좋을 예정이라 그때 온수 탱크에 열을 저금할게요. 환기는 미세먼지가 낮은 오전에 할게요."],
  ["집 건강", "환기 필터 교체 시기가 다가오고 있어요."],
  ["가족에게", "귀가 시간이 바뀌면 벽을 두 번 톡톡 쳐서 알려 주세요."],
];

export const PLAN = [["환기", 36, 10, "#bfe3ee"], ["열 저금", 50, 15, "#f2b45c"], ["난방", 74, 20, "#e58a5f"]] as const;

export const MAPPING: [string, string][] = [
  ["측정", "벽 속 봇들"], ["판단·예측", "사랑방 회의"], ["자동 제어", "에너지원 봇"], ["사람 확인", "호출, 데일리 리포트"], ["학습", "가족의 피드백을 다음 회의에 반영"],
];
export const REAL = ["여러 AI 에이전트가 나눠서 판단하기", "박수·노크 소리 인식", "스마트홈 기기 제어", "매일 자동으로 보내는 메일 리포트"];
export const DREAM = ["벽 속을 실제로 이동하는 봇", "공중에 입체로 뜨는 3D 프로젝터 영상"];
export const CLOSING = "집이 스스로 회의하고, 사람은 물어보기만 하면 된다.";
