# RISUNG Company - Render 배포

1. GitHub에서 새 저장소를 만들고 이 폴더 안의 파일 4개 (`server.js`, `index.html`, `package.json`, `start-host.bat`)를 업로드합니다.
2. https://dashboard.render.com/ 에 로그인하고 New > Web Service를 선택합니다.
3. GitHub 저장소를 연결하고 Language: Node, Build Command: `npm install`, Start Command: `npm start`, Instance Type: Free로 설정합니다.
4. Deploy Web Service를 누릅니다.
5. 배포가 끝나면 https://이름.onrender.com 에서 게임에 접속합니다.

방당 최대 16명입니다. 방 코드를 공유하면 같은 웹 주소에서 참가할 수 있습니다.
무료 서버는 유휴 상태에서 잠들거나 재시작될 수 있으며, 방 정보는 서버 메모리에만 저장되어 재시작하면 사라집니다.
현재 서버는 방 생성, 입장, 플레이어 위치·모습 동기화를 지원합니다. 마피아 역할 배정·투표 등은 별도로 구현되어야 합니다.
