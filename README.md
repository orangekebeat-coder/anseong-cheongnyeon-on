# 안성청년ON — 안성 청년 커뮤니티 (PWA)

정적 웹앱입니다. GitHub Pages로 서빙됩니다.

- 커뮤니티(스레드) · 홍보게시판 · 일자리(청년정책/공식 채용정보 + 동네 구인·구직) · 청년소식 4개 탭
- 글·댓글·좋아요는 브라우저 localStorage(`cheongnyeon-on.user.v2`)에 저장됩니다.
- 일자리 탭의 공식 링크는 2026-11-30 기준 HTTP 200과 내용을 확인한 주소만 넣었습니다.

## 지역 확장 메모

다른 지역(예: 평택청년ON)으로 넓힐 때 손대는 곳:

1. `app.js` 상단 `BRAND = { region, name }`
2. `app.js`의 `REGIONS`(읍·면·동 목록)
3. `index.html`의 브랜드 표기(제목·상단 로고·온보딩), `manifest.webmanifest`의 `name`/`short_name`
4. `app.js`의 `JOB_LINKS`·`NEWS`(지역 공식 링크), 예시 글
