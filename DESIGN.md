# DESIGN: v2

## 색
숲 `#2C5F2D` · 이끼 `#97BC62` · 크림 `#F7F7F2` · 글자 `#1F2D1F` / `#5A6B5A`.
이끼색은 면과 선에만 쓴다. 크림 위의 글자색으로는 대비가 모자란다.
배경은 forest / cream / sage 세 톤이며 `[data-tone]`이 `--bg` 등을 바꾼다.

## 글자
Pretendard Variable, 숫자 라벨만 JetBrains Mono. 1920×1080에서 본문 28px 이상, 출처 20px 이상. `word-break: keep-all`.

## 집
- 장면 1, 7, 8, 10: 선으로 그린 단면 집 (`components/House.tsx`).
- 장면 4~6: 같은 구성의 집을 걸으며 보는 필름 (`components/ui/house-walk.tsx`). 비트마다 설비 하나 앞에 멈추고 이름표 하나가 붙는다.
- 필름의 색 규칙: 이끼색은 그 비트에서 설명하는 부품에만. 패시브와 액티브는 낮, AI는 해 질 녘.

## 움직임
뜻이 있을 때만. 숫자 세기, 자라는 막대, 일괄 떠오르기, 무한 반복, 패럴랙스는 쓰지 않는다.
전환은 0.25~0.5초. 필름 걷기만 예외로 0.5~1.9초다.
`prefers-reduced-motion`이면 필름 대신 정지 사진이 바뀐다.
