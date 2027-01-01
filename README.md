# RISUNG Company - Render 배포

1. GitHub에서 새 저장소를 만들고 이 폴더 안의 파일 4개 (`server.js`, `index.html`, `package.json`, `start-host.bat`)를 업로드합니다.
2. https://dashboard.render.com/ 에 로그인하고 New > Web Service를 선택합니다.
3. GitHub 저장소를 연결하고 Language: Node, Build Command: `npm install`, Start Command: `npm start`, Instance Type: Free로 설정합니다.
4. Deploy Web Service를 누릅니다.
5. 배포가 끝나면 https://이름.onrender.com 에서 게임에 접속합니다.

방당 최대 16명입니다. 방 코드를 공유하면 같은 웹 주소에서 참가할 수 있습니다.
무료 서버는 유휴 상태에서 잠들거나 재시작될 수 있으며, 방 정보는 서버 메모리에만 저장되어 재시작하면 사라집니다.
현재 서버는 방 생성, 입장, 플레이어 위치·모습 동기화를 지원합니다. 마피아 역할 배정·투표 등은 별도로 구현되어야 합니다.

## 코드 구성

- `index.html`: 화면 요소와 진입점
- `game.css`, `settings.css`: 게임 화면과 개인 설정 스타일
- `game.js`: 게임 상태, 입력, 장면 전환과 서버 이벤트 연결
- `world.js`: 벽·캐릭터 가림 계산과 그리기 순서
- `settings.js`: 개인 설정 저장, 음량과 설정 창 조작
- `media.js`, `mission-art.js`: 기존 이미지·음원 데이터
- `mission-data.js`: 일반 맵·테스트맵·서버가 공유하는 미션 ID, 장소, 완료 횟수와 감전 확률
- `missions.js`: 미션 선택, 윤곽선, 시작·완료·정리와 목록 표시
- `missions/`: 재활용통, 그림, 배선, 분수, 걸레의 개별 조작과 상태
- `mission-server.js`: 서버의 미션 거리 확인과 완료 처리. 봇과 플레이어가 같은 완료 처리를 사용합니다.
- `server.js`: 방, 통신, 게임 진행과 정적 파일 제공

테스트맵은 미션 종류마다 한 곳씩 배치하며 같은 미션 화면을 무제한 다시 열 수 있습니다. 배선 미션을 완료한 순간에만 10% 확률로 감전됩니다. 일반 배선 연결에는 `wire-connect.mp3`, 감전 사망에는 `electric-shock.mp3`를 사용합니다.

## 마을 배경음악

[Kevin MacLeod](https://incompetech.com/)의 다음 곡을 사용합니다. 게임 진행에 맞춰 재생 음량을 조절하고 곡을 교차 전환합니다.

- Scheming Weasel (faster version)
- The Builder
- Crusade
- Sneaky Snitch
