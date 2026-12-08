# What falls? What stays? — 웹 버전 (Teletext)

## 열어 보기
index.html 더블클릭 → 브라우저에서 열려요.
전시용 라이브 화면만 띄우려면 주소 끝에 ?live 를 붙여요. (예: https://내사이트.netlify.app/?live)

## 화면 순서
표지 → 인사 → 참여자 정보 → 라운드 5개 → 결과 → (Step 2) → 라이브 모래시계

## 파일
- index.html      화면 7개
- style.css       색, 위치, 크기. 맨 위 :root 의 색만 바꾸면 전체 색이 바뀌어요
- items.js        캡슐 항목(긴 이름 / 짧은 이름), 라운드 질문 5개, Step 2 질문 5개
- app.js          설문 동작. 맨 위 API = "" 에 Apps Script 주소를 넣으면 답이 저장돼요
- live.js         라이브 모래시계 (데이터 → 모래알 위치, 움직임, 15초마다 새로고침)
- titles.js       Figma 픽셀 그림들 (제목, 모래시계 선)
- hourglass-spin.js  노란 픽셀 모래시계
- apps-script.gs  Google Sheets 저장/집계 코드 (웹사이트에는 안 올려도 돼요)

## 모래알 위치 규칙 (live.js / items.js)
업무마다 모든 참여자의 답을 합쳐 점수를 내요.
stays 0 · with AI 0.25 · changing 0.5 · fading 0.75 · replaced 1
→ 0이면 맨 위, 1이면 맨 아래. 답한 사람이 적은 업무는 흐리게 보여요.
API가 비어 있으면 연습용 가짜 데이터(36명 + 15초마다 1명)로 움직여요.

## 답 저장 켜기
1. Google Sheets 새로 만들기 → 탭 이름 responses, 첫 줄: time | role | country | feeling | answers | step2 | credit
2. 확장 프로그램 → Apps Script → apps-script.gs 내용 붙여넣기 → 배포 → 새 배포 → 웹 앱
   (실행: 나, 액세스: 모든 사용자)
3. 나온 주소를 app.js 맨 위 API = "여기" 에 넣기

## 온라인에 올리기
폴더 통째로 Netlify Drop (app.netlify.com/drop) 에 끌어다 놓으면 주소가 생겨요.
