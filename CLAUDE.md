# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the Project

No build step required. Open directly in a browser:

```
index.html   → 랜딩 페이지 (진입점)
game.html    → 게임 화면
```

WSL 경로: `\\wsl.localhost\Ubuntu-22.04\home\ubuntu\work\kosa-vibecoding-2026-1st\src\exercise\nompaeng\day02\tetris\index.html`

## Architecture

순수 바닐라 HTML/CSS/JS 프로젝트. 빌드 도구, 번들러, 프레임워크 없음.

### 파일 역할

| 파일 | 역할 |
|---|---|
| `css/tokens.css` | Material Design 3 컬러 토큰 + 게임 전용 CSS 변수. 두 페이지가 공유. |
| `css/landing.css` | 랜딩 페이지 전용 스타일 (MD3 기반). `html { font-size: 110% }` 로 전체 rem 기준 +10%. |
| `css/game.css` | 게임 화면 전용 스타일. `--game-*` 변수 사용 (빨강/핑크 계열). |
| `js/audio.js` | `TetrisAudio` 클래스. Web Audio API로 Korobeiniki 멜로디를 스케줄러 패턴으로 재생. `game.html`에서 `game.js` 보다 먼저 로드해야 함. |
| `js/game.js` | 게임 전체 로직. `TetrisAudio` 인스턴스(`music`)를 직접 사용. 페이지 로드 시 `startGame()` 자동 실행. |
| `js/landing.js` | 테마 토글 + START GAME 버튼(`window.location.href = 'game.html'`). |

### 테마 시스템

- `localStorage('tetris-theme')` 로 `index.html` ↔ `game.html` 간 테마 유지.
- `body.light` 클래스 토글로 전환. `tokens.css`의 `:root` (다크) / `body.light` (라이트) 두 블록이 모든 변수를 정의.
- 랜딩: `--md-*` 변수 사용 (Material Design 3 퍼플).
- 게임: `--game-*` 변수 사용 (레드/핑크 `#e94560` 다크, 인디고 `#4361ee` 라이트).

### 게임 루프

`requestAnimationFrame` 기반. `lastDrop` 타임스탬프와 `dropInterval`(ms)을 비교해 블록 낙하 주기 결정. 레벨업마다 `dropInterval = Math.max(100, 1000 - (level-1) * 90)`.

### 오디오 스케줄러

`TetrisAudio._scheduler()`는 25ms 간격 `setTimeout`으로 반복 호출되며, `audioCtx.currentTime + 0.12초` 앞까지의 노트를 미리 스케줄링(look-ahead). `play()` 호출 시 `noteIdx`가 0으로 리셋됨.
