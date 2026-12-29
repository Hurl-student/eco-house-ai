# 친환경 주택과 AI 워크플로우: 웹 발표 자료 (v2)

Next.js 16 정적 출력 + React 19 + TypeScript + Tailwind 4 + motion. 실행은 README, 디자인은 DESIGN.md.
루트의 `index.html`과 `assets/`는 v1이다. v2는 쓰지 않는다.

## 구조
- `lib/deck.ts`: 장면 11개, 비트 52개, 대본, 키 규칙. 발표 화면과 발표자 창이 함께 읽는다.
- `components/Deck.tsx`: 고정 무대. 스크롤 위치 ↔ 비트, 해시, BroadcastChannel.
- `components/Scenes.tsx`: 장면별 내용. `flow`는 휴대폰용 세로 배치.
- `components/ui/house-walk.tsx`: 장면 4~6 필름. 프레임과 이름표 좌표는 `lib/walk.json`, 영상과 정지 사진은 `public/walk/`.
- `film/house.py`: 필름 원본(Blender 5.2, EEVEE, 441프레임). Poly Haven 에셋 폴더가 따로 있어야 다시 렌더된다.

- `components/Sarang.tsx` + `lib/sarang.ts` + `app/sarang.css`: 장면 7 사랑방 회의. 배경은 `film/sarang.py`로 렌더한 단면 사진, 봇은 `components/ui/SignalOrb.jsx`(원본 그대로). 봇은 말하거나 이동할 때만 움직인다. 데모는 비트를 바꾸지 않고, 비트가 바뀌면 사라진다.

## 함정
- 무대는 `1rem = min(100vw/192, 100vh/108)`. 크기는 전부 rem으로.
- 클래스 이름이 Tailwind 유틸리티와 겹치면 조용히 깨진다 (`ring` → `loop`).
- STAGE 미디어쿼리는 `Deck.tsx`와 `globals.css`가 같아야 한다.
- 영상은 짧은 GOP로 인코딩해야 뒤로 스크롤해도 끊기지 않는다. 탐색은 앞선 탐색이 끝난 뒤에만.
- 필름에서 유리는 그림자를 끈다. 켜 두면 겨울 햇빛이 방에 들지 않는다.
- 대본은 발표 화면에 절대 나오면 안 된다.
