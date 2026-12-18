# 안성청년ON — 안성 청년 커뮤니티 (PWA)

정적 웹앱입니다. **짧은 주소: <https://anseongon.vercel.app>** (Vercel Hobby 무료 플랜, GitHub `main` 브랜치 연동 자동 배포).
GitHub Pages(<https://orangekebeat-coder.github.io/anseong-cheongnyeon-on/>)도 그대로 열립니다.

- 가입을 마치면 "짧게 한마디 인사 남겨볼까요?" 시트가 떠서 추천 문구 3개 중 하나를 누르거나 직접 한 줄을 적어 `#가입인사` 글로 올릴 수 있습니다(건너뛰기 가능).
- 커뮤니티(스레드) · 로컬(티맵 순위 관광명소 + 동네 맛집 추천) · 홍보게시판 · 일자리(청년정책/공식 채용정보 + 동네 구인·구직) · 청년소식 5개 탭
- **로컬 탭(v23)**: DB 스키마는 그대로 두고 글의 `board`·`tag`·`meta` 로 나눕니다. 관광명소 = 커뮤니티 글 중 `meta.place` 가 있는 글(+ `tag='관광명소'` 홍보글), 맛집 = `tag='맛집 추천'` 홍보글. 필터는 `전체`·`관광명소`·`맛집` 이고 최신순입니다. 맛집 추천을 쓰면 로컬 탭으로, 사장님 홍보를 쓰면 홍보게시판으로 들어갑니다.
- **관리자 탭(v24)**: `?admin=<운영자 토큰>` 으로 한 번 들어온 기기(=`localStorage` `cheongnyeon-on.admin.v1`)에만 하단 6번째 탭 `관리자` 가 생깁니다. 일반 방문자에게는 탭 버튼도 패널도 없습니다. 탭을 열 때마다 `get_admin_stats` 로 최신 숫자를 받아오고, 통계 카드는 '내 프로필' 시트에서 빼서 이 탭 하나로 모았습니다. `운영자 모드 끄기` 를 누르면 탭이 사라집니다.
- **많이 본 글 TOP(v28)**: 관리자 탭에 `🔥 많이 본 글 TOP` 10건(순위·구분 뱃지·제목/장소명·작성자·누적 조회수·오늘 조회수)이 추가됐습니다. `page_views.view_type='post'` 를 글별로 집계하며 운영자 기기(`is_admin`)와 검색봇(`pv_human`)은 뺍니다. 일자리(`job`)·청년소식(`news`) 카드 클릭도 따로 쌓아 클릭이 있으면 `top_items` 로 함께 보여 줍니다.
- 홍보게시판 글에는 **사진 1장(선택)** 을 붙일 수 있습니다. 폰 사진은 올리기 전에 canvas로 긴 변 900px·JPEG(목표 200KB)로 줄이고, Supabase Storage `promo-images` 버킷에 올려 공개 URL을 `posts.image_url` 에 저장합니다. Storage가 막힌 환경에서는 작은 data URL로 대신 저장하고, 피드 카드에서 사진을 누르면 라이트박스로 크게 볼 수 있습니다.
- 상단 `공유` 버튼: 모바일에서는 기본 공유 시트(카톡·인스타 등), 그 외에는 링크 복사 + 토스트
- 청년소식의 마감 있는 공고는 카드에 D-day 칩(D-3, D-1, 오늘 마감)이 자동으로 표시됩니다.
- 일자리·청년소식의 공식 링크는 2026-12-01 기준 HTTP 200과 내용을 확인한 주소만 넣었습니다.
  - 2026 안성시 청년 역량강화 기회지원(응시료 지원): 안성시 공고 제2026-2266호, 접수 ~2026.12.4(금) 18:00
  - 2026 안성청년 네트워킹 데이「우리 사이, 플러스+」: 안성시 공고 제2026-3055호, 모집 ~2026.12.2(수)
  - 안성사랑카드 12월 혜택(인센티브 10% 상향 · 누적 100만 원 충전 시 3,000명 추첨): 안성시 공지사항 2026-12-01, 월 충전한도 200만 원 · 1인 최대 20만 원
  - 안성미디어센터(안성맞춤아트홀 주민편의동 2층): 공식 홈페이지 www.asmedia.or.kr 4건 — 센터 이용안내(운영시간·회원제), 12월 시네마랜드 가족 원데이 클래스(~12.4 12:00), 시네마 테라피 <겨울왕국2>(~12.4 10:00), 12월 아날로그-디지털 변환(~12.5 18:00)
    - 참고: 이 사이트는 브라우저에서는 정상(200)이고, `curl` 같은 단순 요청에는 호스팅사 404 페이지가 돌아옵니다. 내용 확인은 실제 브라우저로 했습니다.

## 공용 DB (Supabase)

v6부터 글·댓글·답글·좋아요는 기기(localStorage)가 아니라 **모두가 함께 쓰는 Supabase DB**에 저장됩니다.

- 프로젝트: `anseong-cheongnyeon-on` (ref `tsxkskpchbldfwvdtuoz`, 리전 `ap-northeast-2` 서울, Free 플랜)
- 프론트엔드는 공개용 publishable 키(`sb_publishable_…`)만 사용합니다. **service_role 키는 절대 넣지 마세요.**
- 테이블: `posts` · `comments` · `post_likes` (스키마·RLS 전문은 `supabase/schema.sql`)
- Storage: 공개 버킷 `promo-images` (누구나 업로드·공개 읽기, 한 장 512KB, JPEG/PNG/WebP). 글에는 공개 URL만 남기고 파일 삭제 권한은 열지 않았습니다.
- RLS: 읽기/쓰기는 누구나, 삭제는 요청 헤더 `x-client-id` 가 글의 `client_id` 와 같을 때만(본인 글만).
  기기 고유 id는 처음 실행할 때 만들어 `localStorage` 의 `cheongnyeon-on.client.v1` 에 남습니다.
- `likes_count` 는 `post_likes` 를 원본으로 트리거가 자동 집계합니다.
- 실시간: `supabase_realtime` publication 구독 + 앱 포커스/탭 전환/1분 주기 재조회로 맞춥니다.
- 오프라인이거나 CDN이 막히면 게시판 자리에 연결 실패 안내가 뜨고, 글쓰기·좋아요는 저장되지 않습니다.

## 에셋 버전

앱을 고칠 때는 `index.html`의 `app.css?v=`, `app.js?v=`와 `sw.js`의 `CACHE`(`cheongnyeon-on-vN`), `app.js`의 `CHEONGNYEON_ON_VERSION`을 함께 올립니다. 현재 v24 / `app.js?v=27` · `app.css?v=27` (캐시 `cheongnyeon-on-v24`).
외부 CDN(`@supabase/supabase-js`)과 Supabase API 요청은 서비스 워커가 가로채지 않습니다(다른 출처는 그대로 통과).

## 지역 확장 메모

다른 지역(예: 평택청년ON)으로 넓힐 때 손대는 곳:

1. `app.js` 상단 `BRAND = { region, name }`
2. `app.js`의 `REGIONS`(읍·면·동 목록)
3. `index.html`의 브랜드 표기(제목·상단 로고·온보딩), `manifest.webmanifest`의 `name`/`short_name`
4. `app.js`의 `JOB_LINKS`·`NEWS`(지역 공식 링크)
5. 공유 링크(`SHARE_URL`)와 `index.html`의 메타 태그
6. 지역별로 DB를 따로 두려면 Supabase 프로젝트를 새로 만들고 `SUPABASE_URL`·`SUPABASE_KEY`를 바꿉니다.
