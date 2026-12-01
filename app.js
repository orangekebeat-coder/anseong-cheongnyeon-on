/* ============================================================
   안성청년ON — 안성 청년 커뮤니티 PWA · app.js
   스레드형 커뮤니티 + 홍보게시판 + 일자리 (심플 버전, 바닐라 JS)
   ============================================================ */
(function () {
  'use strict';

  // 다른 지역으로 넓힐 때는 이 브랜드 값과 REGIONS, 지역별 데이터만 바꾸면 된다
  const BRAND = { region: '안성', name: '안성청년ON' };

  // 이 스크립트가 새 버전인지 표시 (index.html이 캐시된 구버전을 걸러내는 데 씀)
  window.CHEONGNYEON_ON_VERSION = 'v5';

  /* ────────────────────────── 1. 데이터 ────────────────────────── */
  const REGIONS = ['공도읍','안성1동','안성2동','안성3동','대덕면','미양면','보개면','서운면','양성면','원곡면','일죽면','죽산면','삼죽면','금광면','고삼면','안성 외'];
  const TAGS = ['일상','정보','같이해요','홍보해요','친구구함'];
  const TAG_MAX_LEN = 8;      // 새 태그 한 개의 최대 글자 수
  const TAG_MAX_CUSTOM = 12;  // 내가 추가할 수 있는 태그 개수
  const PROMO_TYPES = ['맛집 추천','사장님 홍보'];

  const AVA_COLORS = ['#00A870','#2F6FEB','#D9773A','#6B4EE6','#D2457F','#0E9F8A','#B98600','#4E5968'];

  const STORE_KEY = 'cheongnyeon-on.user.v2';
  const LEGACY_KEY = 'cheongnyeon-on.user.v1';

  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;
  const T0 = Date.now();

  /* 처음 들어와도 비어 보이지 않게 두는 예시 글 */
  const SAMPLE_JOBS = [
    {
      id:'sj1', kind:'job', type:'구인', title:'공도읍 카페 주말 알바 구합니다', region:'공도읍',
      pay:'시급 12,000원', time:'토·일 10:00~16:00',
      body:'주말 오전에 함께할 분을 찾아요. 음료 제조는 처음이어도 괜찮고 첫 주는 같이 하면서 알려드려요. 이력서 없이 편하게 연락 주세요.',
      author:'온도사장', ts:T0 - 96 * MIN, likes:5, comments:[]
    },
    {
      id:'sj2', kind:'job', type:'구직', title:'안성2동에서 평일 오후 단기 알바 찾아요', region:'안성2동',
      pay:'시급 11,000원 이상', time:'평일 14:00~19:00',
      body:'대학생이고 12월 한 달 동안 평일 오후에 일할 곳을 찾고 있어요. 카페·매장·물류 다 괜찮고 시내면 걸어서 갈 수 있어요.',
      author:'오후반', ts:T0 - 5 * HOUR, likes:2, comments:[]
    }
  ];

  const SAMPLE_THREADS = [
    {
      id:'t1', kind:'thread', tag:'같이해요', author:'런런', region:'공도읍',
      text:'퇴근하고 공도 체육공원에서 5km 천천히 뛰는데, 같이 뛰실 분 있으면 좋겠어요. 시간은 저녁 8시쯤이에요 🏃',
      ts:T0 - 32 * MIN, likes:12,
      comments:[{ id:'c1', who:'밥심', region:'공도읍', text:'저요! 다음 주부터 가능해요', ts:T0 - 20 * MIN }]
    },
    {
      id:'t2', kind:'thread', tag:'정보', author:'라떼', region:'안성2동',
      text:'안성에 밤 10시까지 하는 카페 있을까요? 야근 끝나면 다 닫혀 있어서요 😢',
      ts:T0 - 74 * MIN, likes:4,
      comments:[
        { id:'c2', who:'커피콩', region:'공도읍', text:'공도 카페 온도가 9시 반까지는 해요', ts:T0 - 52 * MIN },
        { id:'c3', who:'주사위', region:'안성2동', text:'금요일만 10시까지예요!', ts:T0 - 40 * MIN, parentId:'c2' }
      ]
    },
    {
      id:'t3', kind:'thread', tag:'일상', author:'달빛', region:'안성1동',
      text:'퇴근길에 안성천 쪽으로 한 바퀴 걸었는데 벌써 겨울 바람이네요. 다들 요즘 퇴근하고 뭐 하면서 지내세요?',
      ts:T0 - 3 * HOUR, likes:7, comments:[]
    },
    {
      id:'t4', kind:'thread', tag:'친구구함', author:'콩이', region:'안성1동',
      text:'이번 주 금요일 저녁에 시내에서 같이 영화 보실 분? 혼자 보기는 아쉬워서요. 두 분 정도면 좋겠어요 🍿',
      ts:T0 - 6 * HOUR, likes:2, comments:[]
    }
  ];

  const SAMPLE_PROMOS = [
    {
      id:'e1', kind:'promo', type:'사장님 홍보', shop:'카페 온도', region:'공도읍',
      benefit:'안성청년ON 보고 오시면 아메리카노 1,500원 할인',
      body:'도보 3분 거리, 조용히 앉아 있기 좋은 카페예요. 평일은 8시까지, 주말은 9시 반까지 해요.',
      author:'카페 온도', ts:T0 - 2 * HOUR, likes:8, comments:[]
    },
    {
      id:'e2', kind:'promo', type:'맛집 추천', shop:'국수집 소담', region:'대덕면',
      benefit:'웨이팅 거의 없고 국물이 진해요',
      body:'지나다가 들른 집인데 8,000원에 이 정도면 혼밥하기 딱이에요. 김치도 직접 담그시는 것 같아요.',
      author:'면러버', ts:T0 - 26 * HOUR, likes:5, comments:[]
    }
  ];

  /* ────────────────────────── 2. 상태 ────────────────────────── */
  const defaultState = () => ({
    nickname:'', region:'', birth:'',
    likes:[], comments:{}, threads:[], promos:[], jobs:[], customTags:[]
  });

  let state = defaultState();

  function loadState () {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) {}
    // 이전 버전(홈·모임·상권)에서 쓰던 닉네임·동네만 그대로 이어받기
    try {
      const old = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null');
      if (old && old.nickname) {
        const s = defaultState();
        s.nickname = old.nickname;
        s.region = old.region || '';
        s.birth = old.birth || '';
        return s;
      }
    } catch (e) {}
    return null;
  }
  function saveState () {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ────────────────────────── 3. 유틸 ────────────────────────── */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const me = () => state.nickname || '청년';
  const myRegion = () => state.region || '안성';

  function avatarColor (name) {
    let h = 0;
    for (let i = 0; i < String(name).length; i++) h = (h * 17 + String(name).charCodeAt(i)) % 997;
    return AVA_COLORS[h % AVA_COLORS.length];
  }
  function initial (name) {
    const s = String(name || '청년');
    return s.slice(0, 1);
  }
  function timeAgo (ts) {
    const d = Math.max(0, Date.now() - ts);
    if (d < MIN) return '방금 전';
    if (d < HOUR) return Math.floor(d / MIN) + '분 전';
    if (d < DAY) return Math.floor(d / HOUR) + '시간 전';
    if (d < 7 * DAY) return Math.floor(d / DAY) + '일 전';
    const t = new Date(ts);
    return (t.getMonth() + 1) + '.' + t.getDate();
  }
  function ava (name, cls) {
    return '<span class="ava ' + (cls || '') + '" style="background:' + avatarColor(name) + '" aria-hidden="true">' + esc(initial(name)) + '</span>';
  }

  /* 마감일까지 남은 날 (한국 시간 기준 날짜 차이) */
  function ddayChip (iso) {
    const end = new Date(iso).getTime();
    if (isNaN(end)) return '';
    const now = Date.now();
    if (end < now) return '<span class="dday is-done">마감</span>';
    const dayNo = (t) => Math.floor((t + 9 * HOUR) / DAY);
    const left = dayNo(end) - dayNo(now);
    if (left <= 0) return '<span class="dday is-urgent">오늘 마감</span>';
    return '<span class="dday' + (left <= 3 ? ' is-urgent' : '') + '">D-' + left + '</span>';
  }

  /* ────────────────────────── 3-c. 공유하기 ────────────────────────── */
  const SHARE_URL = 'https://orangekebeat-coder.github.io/anseong-cheongnyeon-on/';
  const SHARE_TEXT = '안성 청년 커뮤니티·일자리·청년소식, 안성청년ON에서 한 번에 봐요.';

  function copyShareLink () {
    const done = () => toast('링크가 복사됐어요! 친구에게 공유해 보세요');
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = SHARE_URL;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '0';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) done();
        else toast('주소창의 링크를 복사해 친구에게 보내 주세요');
      } catch (e) {
        toast('주소창의 링크를 복사해 친구에게 보내 주세요');
      }
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(SHARE_URL).then(done).catch(fallback);
    } else fallback();
  }

  function shareApp () {
    if (navigator.share) {
      try {
        navigator.share({ title: '안성청년ON', text: SHARE_TEXT, url: SHARE_URL }).catch((err) => {
          if (err && err.name === 'AbortError') return;   // 사용자가 그냥 닫은 경우
          copyShareLink();
        });
      } catch (e) {
        copyShareLink();
      }
      return;
    }
    copyShareLink();
  }

  /* ────────────────────────── 3-b. 태그 ────────────────────────── */
  const tagKey = (t) => String(t || '').trim().toLowerCase();
  function allTags () {
    return TAGS.concat((state.customTags || []).filter((t) => TAGS.indexOf(t) < 0));
  }
  function tagCls (t) {
    const i = TAGS.indexOf(t);
    if (i >= 0) return 'tag-b' + i;
    let h = 0;
    const s = String(t);
    for (let k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) % 997;
    return 'tag-u' + (h % 5);
  }
  function tagPill (t) {
    return '<span class="th-tag ' + tagCls(t) + '">' + esc(t) + '</span>';
  }
  function normalizeTag (raw) {
    return String(raw == null ? '' : raw).replace(/^#+/, '').replace(/\s+/g, '').trim();
  }
  function addCustomTag (raw) {
    const t = normalizeTag(raw);
    if (!t) return { ok:false, msg:'태그 이름을 입력해 주세요' };
    if (t.length > TAG_MAX_LEN) return { ok:false, msg:'태그는 ' + TAG_MAX_LEN + '자까지 쓸 수 있어요' };
    if (!/^[0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]+$/.test(t)) return { ok:false, msg:'한글・영문・숫자만 쓸 수 있어요' };
    if (allTags().some((x) => tagKey(x) === tagKey(t))) return { ok:false, msg:'이미 있는 태그예요' };
    if ((state.customTags || []).length >= TAG_MAX_CUSTOM) return { ok:false, msg:'태그는 ' + TAG_MAX_CUSTOM + '개까지 추가할 수 있어요' };
    if (!state.customTags) state.customTags = [];
    state.customTags.push(t);
    saveState();
    renderTagFilters();
    return { ok:true, tag:t };
  }
  function showTagAdd (row) {
    if (!row) return;
    row.hidden = false;
    const input = row.querySelector('input');
    if (input) setTimeout(() => input.focus(), 40);
  }
  function tagChip (t, on, extra) {
    return '<button type="button" class="pick' + (on ? ' is-on' : '') + '" data-tag="' + esc(t) + '"' +
      (on ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + (extra || '') + esc(t) + '</button>';
  }
  const TAG_ADD_CHIP = '<button type="button" class="pick pick-add" data-tag-add="1">' +
    '<svg class="ic ic-12" aria-hidden="true"><use href="#i-plus"/></svg>태그추가</button>';

  /* ────────────────────────── 4. 글/댓글 ────────────────────────── */
  const allThreads = () => state.threads.concat(SAMPLE_THREADS);
  const allPromos = () => state.promos.concat(SAMPLE_PROMOS);
  const allJobs = () => state.jobs.concat(SAMPLE_JOBS);
  const allPosts = () => allThreads().concat(allPromos()).concat(allJobs());
  const findPost = (id) => allPosts().filter((p) => p.id === id)[0] || null;
  const likesOf = (p) => (p.likes || 0) + (state.likes.indexOf(p.id) >= 0 ? 1 : 0);
  function commentsOf (p) {
    return (p.comments || []).concat(state.comments[p.id] || []);
  }

  let openIds = [];          // 댓글이 펼쳐진 글
  let replyState = {};       // { postId: { cid, who } } 답글 대상

  /* ────────────────────────── 5. 렌더 ────────────────────────── */
  function renderMe () {
    $('#me-name').textContent = me();
    $('#me-region').textContent = myRegion();
    $('#me-ava').textContent = initial(me());
    $('#mini-ava').textContent = initial(me());
  }

  function likeBtn (p) {
    const liked = state.likes.indexOf(p.id) >= 0;
    return '<button class="act' + (liked ? ' is-on' : '') + '" type="button" data-act="like" data-id="' + p.id + '" aria-pressed="' + liked + '" aria-label="좋아요">' +
      '<svg class="ic" aria-hidden="true"><use href="#i-heart"/></svg><span class="like-n">' + likesOf(p) + '</span></button>';
  }
  function cmBtn (p, open) {
    return '<button class="act" type="button" data-act="cm-toggle" data-id="' + p.id + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
      '<svg class="ic" aria-hidden="true"><use href="#i-comm"/></svg><span class="cm-n">' + commentsOf(p).length + '</span></button>';
  }
  function moreBtn (p) {
    return p.mine ? '<button class="act more" type="button" data-act="more" data-id="' + p.id + '" aria-label="글 관리">' +
      '<svg class="ic ic-18" aria-hidden="true"><use href="#i-more"/></svg></button>' : '';
  }

  function cmItem (p, c) {
    return '<div class="cm' + (c.parentId ? ' is-reply' : '') + '">' +
      ava(c.who, 'ava-26') +
      '<div class="cm-body">' +
        '<div class="cm-head"><strong>' + esc(c.who) + '</strong>' +
          (c.region ? '<span class="th-region">' + esc(c.region) + '</span>' : '') +
          '<span class="t">' + timeAgo(c.ts) + '</span></div>' +
        '<p>' + esc(c.text) + '</p>' +
        '<button class="cm-reply-btn" type="button" data-act="reply" data-id="' + p.id + '" data-cid="' + c.id + '" data-who="' + esc(c.who) + '">' +
          '<svg class="ic" aria-hidden="true"><use href="#i-reply"/></svg>답글</button>' +
      '</div>' +
    '</div>';
  }

  function commentBlock (p) {
    const list = commentsOf(p);
    const tops = list.filter((c) => !c.parentId);
    let rows = '';
    tops.forEach((c) => {
      rows += cmItem(p, c);
      list.filter((r) => r.parentId === c.id).forEach((r) => { rows += cmItem(p, r); });
    });
    const rep = replyState[p.id];
    return '<div class="cm-list">' +
        (rows || '<p class="cm-empty">아직 댓글이 없어요. 첫 댓글을 남겨보세요.</p>') +
      '</div>' +
      '<div class="cm-replying' + (rep ? ' is-on' : '') + '">' +
        '<svg class="ic ic-12" aria-hidden="true"><use href="#i-reply"/></svg>' +
        '<span>' + (rep ? esc(rep.who) + '님에게 답글 남기는 중' : '') + '</span>' +
        (rep ? '<button type="button" data-act="reply-cancel" data-id="' + p.id + '" aria-label="답글 취소"><svg class="ic" aria-hidden="true"><use href="#i-close"/></svg></button>' : '') +
      '</div>' +
      '<form class="cm-form" data-post="' + p.id + '">' +
        '<input type="text" maxlength="120" placeholder="' + (rep ? esc(rep.who) + '님에게 답글' : '댓글을 남겨보세요') + '" aria-label="댓글" />' +
        '<button class="send" type="submit">등록</button>' +
      '</form>';
  }

  function threadCard (p) {
    const open = openIds.indexOf(p.id) >= 0;
    return '<article class="th' + (p.mine ? ' is-mine' : '') + (open ? ' is-open' : '') + '" data-post="' + p.id + '">' +
      '<div class="th-top">' +
        ava(p.author) +
        '<div class="th-who"><div class="row">' +
          '<span class="th-name">' + esc(p.author) + '</span>' +
          '<span class="th-region">' + esc(p.region) + '</span>' +
          '<span class="th-time">' + timeAgo(p.ts) + '</span>' +
        '</div></div>' +
        '<span class="th-tag-wrap">' + tagPill(p.tag) + '</span>' +
      '</div>' +
      '<p class="th-body">' + esc(p.text) + '</p>' +
      '<div class="th-acts">' + likeBtn(p) + cmBtn(p, open) + moreBtn(p) + '</div>' +
      '<div class="th-cm">' + commentBlock(p) + '</div>' +
    '</article>';
  }

  function promoCard (p) {
    const open = openIds.indexOf(p.id) >= 0;
    const isFood = p.type === '맛집 추천';
    return '<article class="promo' + (p.mine ? ' is-mine' : '') + (open ? ' is-open' : '') + '" data-post="' + p.id + '">' +
      '<div class="promo-top">' +
        '<span class="promo-type ' + (isFood ? 'type-food' : 'type-owner') + '">' +
          '<svg class="ic" aria-hidden="true"><use href="' + (isFood ? '#i-pot' : '#i-store') + '"/></svg>' + esc(p.type) +
        '</span>' +
        '<span class="promo-time">' + timeAgo(p.ts) + '</span>' +
      '</div>' +
      '<div class="promo-title">' +
        '<span class="promo-shop">' + esc(p.shop) + '</span>' +
        '<span class="promo-region"><svg class="ic" aria-hidden="true"><use href="#i-pin"/></svg>' + esc(p.region) + '</span>' +
      '</div>' +
      '<p class="promo-benefit' + (isFood ? ' is-food' : '') + '"><svg class="ic" aria-hidden="true"><use href="#i-check"/></svg><span>' + esc(p.benefit) + '</span></p>' +
      (p.body ? '<p class="promo-body">' + esc(p.body) + '</p>' : '') +
      '<div class="promo-foot">' +
        '<span class="promo-author">' + ava(p.author, 'ava-26') + esc(p.author) + '</span>' +
        '<span class="acts">' + likeBtn(p) + cmBtn(p, open) + moreBtn(p) + '</span>' +
      '</div>' +
      '<div class="th-cm">' + commentBlock(p) + '</div>' +
    '</article>';
  }

  let threadFilter = '전체';
  function renderTagFilters () {
    const box = $('#tag-filters');
    if (!box) return;
    box.innerHTML = ['전체'].concat(allTags()).map((t) => {
      const on = t === threadFilter;
      return '<button class="filter' + (on ? ' is-on' : '') + '" type="button" role="tab" data-tag-filter="' + esc(t) + '" aria-selected="' + (on ? 'true' : 'false') + '">' +
        (t === '전체' ? '전체' : '#' + esc(t)) + '</button>';
    }).join('') + '<button class="filter filter-add" type="button" data-tag-add="1" aria-label="태그 추가">' +
      '<svg class="ic ic-12" aria-hidden="true"><use href="#i-plus"/></svg>태그추가</button>';
  }
  function renderThreads () {
    const all = allThreads();
    const list = threadFilter === '전체' ? all : all.filter((p) => p.tag === threadFilter);
    $('#thread-list').innerHTML = list.length
      ? list.map(threadCard).join('')
      : '<div class="empty"><svg class="ic" aria-hidden="true"><use href="#i-pencil"/></svg>' +
        (threadFilter === '전체' ? '아직 글이 없어요.' : '#' + esc(threadFilter) + ' 태그의 글은 아직 없어요.') +
        '<br />첫 글을 남겨보세요.</div>';
  }

  let promoFilter = '전체';
  function renderPromos () {
    const list = allPromos().filter((p) => promoFilter === '전체' || p.type === promoFilter);
    $('#promo-list').innerHTML = list.length
      ? list.map(promoCard).join('')
      : '<div class="empty"><svg class="ic" aria-hidden="true"><use href="#i-mega"/></svg>이 구분에는 아직 글이 없어요.<br />첫 홍보글을 올려보세요.</div>';
  }

  /* ────────────────────────── 5-c. 일자리 ────────────────────────── */
  /* 공식 링크는 2026-12-01에 HTTP 200과 내용을 직접 확인한 주소만 넣는다 */
  const JOB_LINK_CATS = { policy:'청년정책', hire:'채용', support:'지원' };
  const JOB_LINKS = [
    {
      id:'jo0', cat:'support', emoji:'🎓', org:'안성시 사회복지과',
      title:'2026 안성시 청년 역량강화 기회지원 — 어학·자격시험 응시료',
      url:'https://www.anseong.go.kr/portal/saeol/gosiView.do?mId=0501040000&notAncmtMgtNo=73916',
      end:'2026-12-04T18:00:00+09:00',
      desc:'안성시 거주 만 19~39세 미취업 청년에게 어학·자격시험 응시료를 실비로 1인 최대 30만 원 지원해요. 2025.12.1 이후 응시한 시험(어학 19종·한국사·국가기술자격 등 1,005종)이 대상이고, 예산이 소진되면 조기 마감되며 잔여예산이 생기면 12.1(화) 9시부터 재모집해요.',
      meta:['접수 ~12.4(금) 18:00','잡아바어플라이 신청 · 문의 031-678-6857']
    },
    {
      id:'jo1', cat:'policy', emoji:'💼', org:'안성청년포털',
      title:'안성 청년 일자리·농업 지원사업',
      url:'https://www.anseong.go.kr/youth/contents.do?mId=0201010000',
      desc:'청년맞춤 취업옷장, 청년창업캠퍼스, 청년 내일캠프, 청년농업인 육성사업까지 신청기간과 방법이 정리돼 있어요.',
      meta:['취업옷장 2026.1.1~12.31','온라인 신청 잡아바 어플라이']
    },
    {
      id:'jo2', cat:'hire', emoji:'🏭', org:'안성시 일자리센터',
      title:'안성 기업 민간 채용정보 (고용24 안성)',
      url:'https://www.anseong.go.kr/findjob/contents.do?mId=0101000000',
      desc:'안성 지역 사업체 구인공고를 회사명·마감일·급여와 함께 볼 수 있어요. 제조·생산부터 요양보호, 사무·배차까지 모여 있어요.',
      meta:['고용24 안성 연동','문의 031-686-1753~1758']
    },
    {
      id:'jo3', cat:'hire', emoji:'🏛️', org:'안성시 일자리센터',
      title:'안성시 공공 채용공고 게시판',
      url:'https://www.anseong.go.kr/findjob/saeol/gosiList.do?mId=0102010000&seCode=05',
      desc:'시청·읍면동 기간제근로자, 공무직, 지방임기제공무원 공고가 올라오는 곳이에요. 접수기간이 짧은 공고가 많으니 마감일을 꼭 확인하세요.',
      meta:['기간제·공무직·임기제','새 공고 수시 등록']
    },
    {
      id:'jo4', cat:'support', emoji:'👔', org:'안성시 일자리센터',
      title:'청년 면접 정장 무료 대여',
      url:'https://www.anseong.go.kr/findjob/contents.do?mId=0403010000',
      desc:'관내 거주 만 19~39세 청년과 관내 대학생에게 면접 정장을 무료로 빌려줘요. 3박 4일, 1인 연 3회까지. 구인·구직 1:1 상담과 이력서·모의면접도 같은 곳에서 해요.',
      meta:['3박 4일 · 연 3회','문의 031-686-1753~1758']
    },
    {
      id:'jo5', cat:'hire', emoji:'🔎', org:'고용24',
      title:'고용24 지역별 채용정보 — 경기 안성',
      url:'https://www.work24.go.kr/wk/a/b/1400/retrieveWorkRegionEmpIntroList.do',
      desc:'전국 구인정보를 지역별로 볼 수 있어요. 경기도를 고르면 안성시를 비롯한 시·군 채용정보와 지역워크넷으로 이어져요.',
      meta:['경기 → 안성시 선택','회원가입 후 지원 · 문의 1350']
    },
    {
      id:'jo6', cat:'policy', emoji:'🎫', org:'경기청년포털',
      title:'경기도 청년 면접수당',
      url:'https://youth.gg.go.kr/gg/intro/youth-policy-job-test.do?articleNo=8943&mode=view',
      desc:'경기도 거주 18~39세 청년에게 면접 1회당 5만원, 연 최대 3회 15만원을 지역화폐로 줘요. 다만 2026년 2차 모집(11월)은 예산 사정으로 운영하지 않아요.',
      meta:['1회 5만원 · 연 최대 3회','2026년 2차 모집 미운영']
    },
    {
      id:'jo7', cat:'hire', emoji:'🧭', org:'경기도일자리포털',
      title:'잡아바 — 경기 구인·구직·채용행사',
      url:'https://www.jobaba.net',
      desc:'경기도와 시·군 채용정보, 채용행사, 취업 지원 프로그램을 한 곳에서 봐요. 경기도 지원사업 신청은 잡아바 어플라이에서 해요.',
      meta:['경기 구인·구직','지원사업은 잡아바 어플라이']
    }
  ];

  function officialCard (o) {
    return '<a class="of-card" href="' + esc(o.url) + '" target="_blank" rel="noopener noreferrer" data-official="' + o.id + '">' +
      '<div class="of-top">' +
        '<span class="of-ic of-ic-' + o.cat + '" aria-hidden="true">' + o.emoji + '</span>' +
        '<div class="of-main">' +
          '<div class="of-head">' +
            '<span class="of-cat of-cat-' + o.cat + '">' + esc(JOB_LINK_CATS[o.cat] || '') + '</span>' +
            '<span class="of-org">' + esc(o.org) + '</span>' +
            (o.end ? ddayChip(o.end) : '') +
          '</div>' +
          '<h3 class="of-title">' + esc(o.title) + '</h3>' +
        '</div>' +
      '</div>' +
      '<p class="of-desc">' + esc(o.desc) + '</p>' +
      (o.meta && o.meta.length ? '<div class="of-meta">' + o.meta.map((m) => '<span>' + esc(m) + '</span>').join('') + '</div>' : '') +
      '<span class="of-go">공식 페이지 열기<svg class="ic ic-12" aria-hidden="true"><use href="#i-external"/></svg></span>' +
    '</a>';
  }
  function renderOfficialJobs () {
    const box = $('#jobs-official-list');
    if (!box) return;
    box.innerHTML = JOB_LINKS.map(officialCard).join('');
  }

  const JOB_TYPES = ['구인', '구직'];
  let jobFilter = '전체';

  function jobCard (p) {
    const open = openIds.indexOf(p.id) >= 0;
    const hire = p.type === '구인';
    return '<article class="job' + (p.mine ? ' is-mine' : '') + (open ? ' is-open' : '') + '" data-post="' + p.id + '">' +
      '<div class="job-top">' +
        '<span class="job-type ' + (hire ? 'type-hire' : 'type-seek') + '">' + esc(p.type) + '</span>' +
        '<span class="job-region"><svg class="ic" aria-hidden="true"><use href="#i-pin"/></svg>' + esc(p.region) + '</span>' +
        '<span class="job-time">' + timeAgo(p.ts) + '</span>' +
      '</div>' +
      '<h3 class="job-title">' + esc(p.title) + '</h3>' +
      '<p class="job-cond">' +
        '<span class="job-pay"><svg class="ic" aria-hidden="true"><use href="#i-wallet"/></svg>' + esc(p.pay || '급여 협의') + '</span>' +
        '<span><svg class="ic" aria-hidden="true"><use href="#i-clock"/></svg>' + esc(p.time || '시간 협의') + '</span>' +
      '</p>' +
      (p.body ? '<p class="job-body">' + esc(p.body) + '</p>' : '') +
      '<div class="job-foot">' +
        '<span class="job-author">' + ava(p.author, 'ava-26') + esc(p.author) + '</span>' +
        '<span class="acts">' + likeBtn(p) + cmBtn(p, open) + moreBtn(p) + '</span>' +
      '</div>' +
      '<div class="th-cm">' + commentBlock(p) + '</div>' +
    '</article>';
  }

  function renderJobs () {
    const box = $('#job-list');
    if (!box) return;
    const list = allJobs().filter((p) => jobFilter === '전체' || p.type === jobFilter);
    box.innerHTML = list.length
      ? list.map(jobCard).join('')
      : '<div class="empty"><svg class="ic" aria-hidden="true"><use href="#i-brief"/></svg>' +
        (jobFilter === '전체' ? '아직 글이 없어요.' : '"' + esc(jobFilter) + '" 글은 아직 없어요.') +
        '<br />첫 글을 남겨보세요.</div>';
  }

  function setJobFilter (f) {
    jobFilter = f;
    $$('#jobs-filters .filter').forEach((x) => {
      const on = x.dataset.jobFilter === f;
      x.classList.toggle('is-on', on);
      x.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    renderJobs();
  }

  function openComposeJob () {
    let type = jobFilter === '구직' ? '구직' : '구인';
    openSheet({
      title: '구인/구직 글쓰기',
      sub: '동네 이웃에게 알바·직원 소식을 전해요',
      body:
        '<div class="form-field"><span class="form-label">구분</span><div class="pick-chips" data-pick="job-type">' +
          JOB_TYPES.map((t) => '<button type="button" class="pick' + (t === type ? ' is-on' : '') + '" data-val="' + t + '">' +
            (t === '구인' ? '구인 (알바·직원)' : '구직 (일 찾아요)') + '</button>').join('') +
        '</div></div>' +
        '<div class="form-field"><label class="form-label" for="jb-title">제목</label>' +
          '<input class="input" id="jb-title" type="text" maxlength="40" placeholder="예) 공도읍 카페 주말 알바 구합니다" /></div>' +
        '<div class="form-field"><label class="form-label" for="jb-region">동네</label>' +
          '<select class="select" id="jb-region">' +
            REGIONS.map((r) => '<option value="' + esc(r) + '"' + (r === myRegion() ? ' selected' : '') + '>' + esc(r) + '</option>').join('') +
          '</select></div>' +
        '<div class="job-form-row">' +
          '<div class="form-field"><label class="form-label" for="jb-pay">시급/급여</label>' +
            '<input class="input" id="jb-pay" type="text" maxlength="20" placeholder="예) 시급 12,000원" /></div>' +
          '<div class="form-field"><label class="form-label" for="jb-time">근무시간</label>' +
            '<input class="input" id="jb-time" type="text" maxlength="24" placeholder="예) 토·일 10:00~16:00" /></div>' +
        '</div>' +
        '<div class="form-field"><label class="form-label" for="jb-body">상세 내용</label>' +
          '<textarea class="textarea" id="jb-body" maxlength="300" placeholder="하는 일, 조건, 연락 방법을 적어주세요."></textarea>' +
          '<span class="count" id="jb-count">0/300</span></div>' +
        '<p class="sheet-note"><svg class="ic" aria-hidden="true"><use href="#i-users"/></svg>일자리 탭에 바로 올라가요.</p>' +
        '<button class="btn btn-primary btn-lg" type="button" id="jb-submit">올리기</button>',
      onMount: (wrap) => {
        const title = $('#jb-title');
        const body = $('#jb-body');
        const cnt = $('#jb-count');
        setTimeout(() => title.focus(), 260);
        body.addEventListener('input', () => { cnt.textContent = body.value.length + '/300'; });
        wrap.querySelectorAll('[data-pick="job-type"] .pick').forEach((b) => b.addEventListener('click', () => {
          wrap.querySelectorAll('[data-pick="job-type"] .pick').forEach((x) => x.classList.remove('is-on'));
          b.classList.add('is-on');
          type = b.dataset.val;
        }));
        $('#jb-submit').addEventListener('click', () => {
          const t = title.value.trim();
          const txt = body.value.trim();
          if (t.length < 4) { toast('제목을 조금만 더 적어주세요'); title.focus(); return; }
          if (txt.length < 5) { toast('상세 내용을 조금만 더 적어주세요'); body.focus(); return; }
          state.jobs.unshift({
            id: 'uj' + Date.now(), kind: 'job', type: type, title: t,
            region: $('#jb-region').value, pay: $('#jb-pay').value.trim(),
            time: $('#jb-time').value.trim(), body: txt,
            author: me(), ts: Date.now(), likes: 0, mine: true, comments: []
          });
          saveState();
          closeOverlay();
          switchTab('jobs');
          setJobFilter('전체');
          window.scrollTo(0, 0);
          toast(type + ' 글을 올렸어요');
        });
      }
    });
  }

  function rerenderPost (id) {
    const p = findPost(id);
    const el = $('[data-post="' + id + '"]');
    if (!p || !el) return;
    el.outerHTML = p.kind === 'thread' ? threadCard(p) : p.kind === 'job' ? jobCard(p) : promoCard(p);
  }

  /* ────────────────────────── 5-b. 안성청년소식 ────────────────────────── */
  const NEWS_CATS = [
    { key:'edu', label:'배움e 교육' },
    { key:'insta', label:'시청 인스타' },
    { key:'show', label:'공연' },
    { key:'event', label:'행사·모임' },
    { key:'benefit', label:'청년혜택' }
  ];
  const NEWS = [
    {
      id:'n-event-1', cat:'event', emoji:'🤝', org:'안성시 사회복지과',
      title:'2026 안성청년 네트워킹 데이 「우리 사이, 플러스+」 참가자 모집',
      url:'https://www.anseong.go.kr/portal/saeol/gosiView.do?notAncmtMgtNo=75185&mId=0501040000',
      end:'2026-12-02T23:59:00+09:00',
      desc:'12.17(목) 19~21시 청년문화공간 청년톡톡에서 열리는 청년 네트워킹 행사예요. 안성에 살거나 관내 직장·사업장에 다니는 19~39세 미혼청년 30명(남 15·여 15)을 모집하고, 참가신청서를 이메일이나 QR로 내면 돼요.',
      meta:['모집 11.18(수) ~ 12.2(수)','12.17(목) 19:00 · 청년톡톡']
    },
    {
      id:'n-ben-0', cat:'benefit', emoji:'🎓', org:'안성시 사회복지과',
      title:'2026 안성시 청년 역량강화 기회지원 — 응시료 최대 30만 원',
      url:'https://www.anseong.go.kr/portal/saeol/gosiView.do?mId=0501040000&notAncmtMgtNo=73916',
      end:'2026-12-04T18:00:00+09:00',
      desc:'어학·자격시험 응시료를 실비로 1인 최대 30만 원까지 돌려받아요. 안성시 거주 19~39세(1986~2007년생) 미취업 청년이 대상이고, 응시일 당시 미취업이면 신청할 수 있어요. 예산이 소진되면 조기 마감되고, 잔여예산이 생기면 12.1(화) 9시부터 재모집해요.',
      meta:['접수 ~12.4(금) 18:00 · 예산 소진 시 조기 마감','잡아바어플라이 신청 · 문의 031-678-6857']
    },
    {
      id:'n-edu-1', cat:'edu', emoji:'🎓', org:'안성시 평생학습', title:'안성 배움e — 평생학습 포털',
      url:'https://www.anseong.go.kr/edu/main.do',
      desc:'평생학습관을 비롯해 청년톡톡·주민자치센터·도서관까지 안성의 교육기관 강좌를 한 곳에서 찾아볼 수 있어요. 무료·유료, 접수중·접수예정으로 걸러 보기 편해요.',
      meta:['온라인 콘텐츠·온라인강좌 운영','문의 031-678-6844']
    },
    {
      id:'n-edu-2', cat:'edu', emoji:'📝', org:'안성 배움e', title:'수강신청 — 지금 접수중인 강좌',
      url:'https://www.anseong.go.kr/edu/portal/edu/eduInstt/selectEduInsttWebList.do?mId=1400000000',
      desc:'기관별 접수 상태를 바로 확인하고 신청할 수 있어요. 12월 청년톡톡 추가 편성 프로그램 모집 소식도 올라와 있어요.',
      meta:['정규강좌 문의 031-678-5381']
    },
    {
      id:'n-insta-1', cat:'insta', emoji:'📸', org:'@anseong_city', title:'안성시청 인스타그램 “안녕안성”',
      url:'https://www.instagram.com/anseong_city/',
      desc:'축제·공연·이벤트 소식이 가장 먼저 올라오는 안성시 공식 계정이에요. 인스타에서만 진행하는 팔로우·댓글 이벤트도 열려요.',
      meta:['안성시 공식 계정','로그인 후 볼 수 있어요']
    },
    {
      id:'n-show-1', cat:'show', emoji:'🎭', org:'안성맞춤아트홀', title:'공연·전시 전체일정 & 예매',
      url:'https://www.anseong.go.kr/arthall/concert/list.do?mId=0202010100',
      desc:'기획공연·전시와 대관 공연 일정을 한 번에 볼 수 있어요. 회차를 고르면 홈페이지나 인터파크에서 예매돼요.',
      meta:['예매 문의 031-660-0666 (화~토 09~18시)','안성시민 15% 할인 (1인 4매)']
    },
    {
      id:'n-show-2', cat:'show', emoji:'🎶', org:'안성맞춤아트홀', title:'송년음악회 주현미 — 가요 백년을 노래하다',
      url:'https://www.anseong.go.kr/arthall/concert/view.do?idx=3869&mId=0202010100',
      desc:'2026.12.19(토) 오후 5시, 안성맞춤아트홀 대공연장. R석 40,000원 · S석 30,000원 · A석 20,000원.',
      meta:['티켓 오픈 2026.11.05 14:00 ~','관람연령 초등학생 이상']
    },
    {
      id:'n-ben-1', cat:'benefit', emoji:'🌱', org:'안성청년포털', title:'안성청년포털 — 청년정책 한 곳에',
      url:'https://www.anseong.go.kr/youth/main.do',
      desc:'안성 청년정책·지원사업·청년소식을 모은 공식 포털이에요. 정책 캘린더에서 신청 시기를 한눈에 볼 수 있어요.',
      meta:['대표전화 031-678-2114']
    },
    {
      id:'n-ben-2', cat:'benefit', emoji:'🏠', org:'안성청년포털', title:'청년 주거지원 — 월세·보증금·이사비',
      url:'https://www.anseong.go.kr/youth/contents.do?mId=0201030000',
      desc:'청년월세, 주거급여 분리지급, 임차보증금 대출이자, 이사비·중개수수료 지원까지 신청기간과 방법이 정리돼 있어요.',
      meta:['2026년 사업 기준','온라인 신청 잡아바 어플라이']
    },
    {
      id:'n-ben-3', cat:'benefit', emoji:'💼', org:'안성청년포털', title:'청년 일자리·농업 지원사업',
      url:'https://www.anseong.go.kr/youth/contents.do?mId=0201010000',
      desc:'청년맞춤 취업옷장, 청년창업캠퍼스, 청년농업인 육성사업처럼 일자리·농업 분야 지원사업의 신청기간과 방법을 확인할 수 있어요.',
      meta:['2026년 사업 공고 기준']
    },
    {
      id:'n-ben-4', cat:'benefit', emoji:'☕', org:'청년톡톡', title:'청년문화공간 청년톡톡 — 공간·상담',
      url:'https://www.anseong.go.kr/youth/contents.do?mId=0501000000',
      desc:'평일 10~21시, 토요일 10~18시(공휴일 휴관). 프로그램실·공유주방·독서방 대관과 “별걸 다 들어주는 청년상담센터”를 함께 운영해요.',
      meta:['문의 031-678-6848','대관·상담 함께 운영']
    },
    {
      id:'n-ben-5', cat:'benefit', emoji:'🎨', org:'청년톡톡', title:'청년톡톡 프로그램 신청',
      url:'https://www.anseong.go.kr/youth/talkProgram/list.do?mId=0502000000',
      desc:'청년튜터 클래스·원데이 프로그램 신청 페이지예요. 지금은 12월 크리스마스 클래스(초콜릿·케이크·스노우볼 만들기)를 모집해요.',
      meta:['신청기간 2026.11.20 ~ 12.06','문의 031-678-6848'],
      end:'2026-12-06T23:59:00+09:00'
    },
    {
      id:'n-ben-6', cat:'benefit', emoji:'🤝', org:'안성청년포털', title:'청년 동아리 활동지원 “끼리끼리”',
      url:'https://www.anseong.go.kr/youth/contents.do?mId=0401000000',
      desc:'관심사가 같은 청년들이 모인 동아리에 활동비를 지원하는 사업이에요. 모집 공고와 동아리 활동일지가 이 게시판에 올라와요.',
      meta:['모집 공고·활동일지 게시판']
    },
    {
      id:'n-ben-7', cat:'benefit', emoji:'📢', org:'안성청년포털', title:'안성시 청년소식 게시판',
      url:'https://www.anseong.go.kr/youth/bbs/list.do?mId=0403000000',
      desc:'청년정책·행사·모집 공고가 새로 올라오는 게시판이에요. 마감이 있는 소식은 여기서 먼저 확인하세요.',
      meta:['새 공고 확인용']
    }
  ];

  let newsFilter = '전체';
  function newsCatLabel (key) {
    const found = NEWS_CATS.filter((c) => c.key === key)[0];
    return found ? found.label : '';
  }
  function newsCard (n) {
    return '<a class="news-card" href="' + esc(n.url) + '" target="_blank" rel="noopener noreferrer" data-news="' + n.id + '">' +
      '<div class="news-top">' +
        '<span class="news-ic news-ic-' + n.cat + '" aria-hidden="true">' + n.emoji + '</span>' +
        '<div class="news-main">' +
          '<div class="news-head">' +
            '<span class="news-cat news-cat-' + n.cat + '">' + esc(newsCatLabel(n.cat)) + '</span>' +
            '<span class="news-org">' + esc(n.org) + '</span>' +
            (n.end ? ddayChip(n.end) : '') +
          '</div>' +
          '<h2 class="news-title">' + esc(n.title) + '</h2>' +
        '</div>' +
      '</div>' +
      '<p class="news-desc">' + esc(n.desc) + '</p>' +
      (n.meta && n.meta.length ? '<div class="news-meta">' + n.meta.map((m) => '<span>' + esc(m) + '</span>').join('') + '</div>' : '') +
      '<span class="news-go">공식 페이지 열기<svg class="ic ic-12" aria-hidden="true"><use href="#i-external"/></svg></span>' +
    '</a>';
  }
  function renderNews () {
    const box = $('#news-list');
    if (!box) return;
    const list = newsFilter === '전체' ? NEWS : NEWS.filter((n) => n.cat === newsFilter);
    box.innerHTML = list.map(newsCard).join('');
  }

  function renderAll () {
    renderMe();
    renderTagFilters();
    renderThreads();
    renderPromos();
    renderOfficialJobs();
    renderJobs();
    renderNews();
  }

  /* ────────────────────────── 6. 토스트 / 시트 ────────────────────────── */
  let toastTimer = null;
  function toast (msg) {
    const t = $('#toast');
    t.innerHTML = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 2100);
  }

  function onOverlayKey (e) { if (e.key === 'Escape') closeOverlay(); }
  function closeOverlay () {
    const root = $('#overlay-root');
    const wrap = root.firstElementChild;
    if (!wrap) return;
    wrap.classList.remove('is-open');
    setTimeout(() => { if (root.firstElementChild === wrap) root.innerHTML = ''; }, 240);
    document.removeEventListener('keydown', onOverlayKey);
  }
  function openSheet (opts) {
    const root = $('#overlay-root');
    root.innerHTML =
      '<div class="sheet-wrap" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
        '<div class="dim" data-close="1"></div>' +
        '<div class="sheet">' +
          '<div class="sheet-grab" aria-hidden="true"></div>' +
          '<div class="sheet-head">' +
            '<div><h2>' + esc(opts.title) + '</h2>' + (opts.sub ? '<p>' + esc(opts.sub) + '</p>' : '') + '</div>' +
            '<button class="sheet-close" type="button" data-close="1" aria-label="닫기"><svg class="ic" aria-hidden="true"><use href="#i-close"/></svg></button>' +
          '</div>' +
          (opts.body || '') +
        '</div>' +
      '</div>';
    const wrap = root.firstElementChild;
    requestAnimationFrame(() => wrap.classList.add('is-open'));
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeOverlay));
    document.addEventListener('keydown', onOverlayKey);
    if (opts.onMount) opts.onMount(wrap);
    return wrap;
  }

  /* ────────────────────────── 7. 쓰기 시트 ────────────────────────── */
  function openComposeThread () {
    let tag = '일상';
    openSheet({
      title: '글쓰기',
      sub: '안성 청년들과 가볍게 나눠요',
      body:
        '<div class="form-field"><span class="form-label">태그</span>' +
          '<div class="pick-chips" id="th-tags"></div>' +
          '<div class="tag-add-row" id="th-tag-add" hidden>' +
            '<input class="input" id="th-tag-input" type="text" maxlength="8" placeholder="새 태그 (최대 8자, 띄어쓰기 없이)" aria-label="새 태그 이름" />' +
            '<button class="tag-add-save" type="button" id="th-tag-save">추가</button>' +
          '</div>' +
        '</div>' +
        '<div class="form-field"><label class="form-label" for="th-text">내용</label>' +
          '<textarea class="textarea textarea-lg" id="th-text" maxlength="300" placeholder="안성에서 있었던 일, 궁금한 것, 같이 하고 싶은 것 무엇이든 좋아요."></textarea>' +
          '<span class="count" id="th-count">0/300</span></div>' +
        '<p class="sheet-note"><svg class="ic" aria-hidden="true"><use href="#i-users"/></svg>' + esc(myRegion()) + ' 청년들에게 함께 보여요.</p>' +
        '<button class="btn btn-primary btn-lg" type="button" id="th-submit">올리기</button>',
      onMount: (wrap) => {
        const ta = $('#th-text');
        const cnt = $('#th-count');
        setTimeout(() => ta.focus(), 260);
        ta.addEventListener('input', () => { cnt.textContent = ta.value.length + '/300'; });
        const tagBox = $('#th-tags');
        const drawTags = () => {
          tagBox.innerHTML = allTags().map((t) => tagChip(t, t === tag)).join('') + TAG_ADD_CHIP;
        };
        drawTags();
        const saveNewTag = () => {
          const res = addCustomTag($('#th-tag-input').value);
          if (!res.ok) { toast(res.msg); return; }
          tag = res.tag;
          $('#th-tag-input').value = '';
          $('#th-tag-add').hidden = true;
          drawTags();
          toast('#' + esc(res.tag) + ' 태그를 추가했어요');
        };
        tagBox.addEventListener('click', (e) => {
          if (e.target.closest('[data-tag-add]')) { showTagAdd($('#th-tag-add')); return; }
          const b = e.target.closest('[data-tag]');
          if (!b) return;
          tag = b.dataset.tag;
          drawTags();
        });
        $('#th-tag-save').addEventListener('click', saveNewTag);
        $('#th-tag-input').addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); saveNewTag(); }
        });
        $('#th-submit').addEventListener('click', () => {
          const text = ta.value.trim();
          if (text.length < 2) { toast('내용을 조금만 더 적어주세요'); ta.focus(); return; }
          state.threads.unshift({
            id: 'ut' + Date.now(), kind: 'thread', tag: tag,
            author: me(), region: myRegion(), text: text,
            ts: Date.now(), likes: 0, mine: true, comments: []
          });
          saveState();
          closeOverlay();
          threadFilter = '전체';
          renderTagFilters();
          renderThreads();
          window.scrollTo(0, 0);
          toast('글을 올렸어요');
        });
      }
    });
  }

  function openComposePromo (defaultType) {
    let type = PROMO_TYPES.indexOf(defaultType) >= 0 ? defaultType : '맛집 추천';
    openSheet({
      title: '홍보글 쓰기',
      sub: '맛집 추천도, 가게 홍보도 여기서',
      body:
        '<div class="form-field"><span class="form-label">구분</span><div class="pick-chips" data-pick="type">' +
          PROMO_TYPES.map((t) => '<button type="button" class="pick' + (t === type ? ' is-on' : '') + '" data-val="' + esc(t) + '">' + esc(t) + '</button>').join('') +
        '</div></div>' +
        '<div class="form-field"><label class="form-label" for="pr-shop">상호명</label>' +
          '<input class="input" id="pr-shop" type="text" maxlength="24" placeholder="예) 카페 온도" /></div>' +
        '<div class="form-field"><label class="form-label" for="pr-region">동네</label>' +
          '<select class="select" id="pr-region">' +
            REGIONS.map((r) => '<option value="' + esc(r) + '"' + (r === myRegion() ? ' selected' : '') + '>' + esc(r) + '</option>').join('') +
          '</select></div>' +
        '<div class="form-field"><label class="form-label" id="pr-benefit-label" for="pr-benefit">청년 혜택 한 줄</label>' +
          '<input class="input" id="pr-benefit" type="text" maxlength="40" placeholder="예) ' + esc(BRAND.name) + ' 보고 오시면 음료 1잔 무료" /></div>' +
        '<div class="form-field"><label class="form-label" for="pr-body">소개글</label>' +
          '<textarea class="textarea" id="pr-body" maxlength="300" placeholder="어떤 가게인지, 어떤 점이 좋은지 알려주세요."></textarea>' +
          '<span class="count" id="pr-count">0/300</span></div>' +
        '<p class="sheet-note"><svg class="ic" aria-hidden="true"><use href="#i-users"/></svg>홍보게시판에 바로 올라가요.</p>' +
        '<button class="btn btn-primary btn-lg" type="button" id="pr-submit">올리기</button>',
      onMount: (wrap) => {
        const label = $('#pr-benefit-label');
        const benefit = $('#pr-benefit');
        const body = $('#pr-body');
        const cnt = $('#pr-count');
        const syncLabel = () => {
          if (type === '사장님 홍보') {
            label.textContent = '청년 혜택 한 줄';
            benefit.placeholder = '예) ' + BRAND.name + ' 보고 오시면 음료 1잔 무료';
          } else {
            label.textContent = '추천 포인트 한 줄';
            benefit.placeholder = '예) 웨이팅 없고 국물이 진해요';
          }
        };
        syncLabel();
        body.addEventListener('input', () => { cnt.textContent = body.value.length + '/300'; });
        wrap.querySelectorAll('[data-pick] .pick').forEach((b) => b.addEventListener('click', () => {
          wrap.querySelectorAll('[data-pick] .pick').forEach((x) => x.classList.remove('is-on'));
          b.classList.add('is-on');
          type = b.dataset.val;
          syncLabel();
        }));
        $('#pr-submit').addEventListener('click', () => {
          const shop = $('#pr-shop').value.trim();
          const ben = benefit.value.trim();
          if (shop.length < 2) { toast('상호명을 입력해 주세요'); $('#pr-shop').focus(); return; }
          if (ben.length < 2) { toast('한 줄 소개를 입력해 주세요'); benefit.focus(); return; }
          state.promos.unshift({
            id: 'up' + Date.now(), kind: 'promo', type: type, shop: shop,
            region: $('#pr-region').value, benefit: ben, body: body.value.trim(),
            author: me(), ts: Date.now(), likes: 0, mine: true, comments: []
          });
          saveState();
          closeOverlay();
          switchTab('promo');
          promoFilter = '전체';
          $$('#promo-filters .filter').forEach((b) => {
            const on = b.dataset.filter === '전체';
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
          });
          renderPromos();
          window.scrollTo(0, 0);
          toast('홍보글을 올렸어요');
        });
      }
    });
  }

  /* ────────────────────────── 8. 프로필 / 글 관리 ────────────────────────── */
  function openProfile () {
    let region = state.region;
    openSheet({
      title: '내 프로필',
      sub: '닉네임과 사는 곳은 언제든 바꿀 수 있어요',
      body:
        '<div class="form-field"><label class="form-label" for="ep-nick">닉네임</label>' +
          '<input class="input" id="ep-nick" type="text" maxlength="10" value="' + esc(state.nickname) + '" /></div>' +
        '<div class="form-field"><span class="form-label">사는 곳</span>' +
          '<div class="region-grid" id="ep-regions">' +
            REGIONS.map((r) => '<button type="button" class="region-chip' + (r === region ? ' is-on' : '') + '" data-r="' + esc(r) + '">' + esc(r) + '</button>').join('') +
          '</div></div>' +
        '<p class="sheet-note"><svg class="ic" aria-hidden="true"><use href="#i-lock"/></svg>출생연도는 공개되지 않아요.</p>' +
        '<button class="btn btn-primary btn-lg" type="button" id="ep-save">저장하기</button>',
      onMount: (wrap) => {
        wrap.querySelector('#ep-regions').addEventListener('click', (e) => {
          const b = e.target.closest('[data-r]');
          if (!b) return;
          region = b.dataset.r;
          wrap.querySelectorAll('#ep-regions .region-chip').forEach((c) => c.classList.toggle('is-on', c.dataset.r === region));
        });
        $('#ep-save').addEventListener('click', () => {
          const nick = $('#ep-nick').value.trim();
          if (nick.length < 1) { toast('닉네임을 입력해 주세요'); return; }
          state.nickname = nick;
          if (region) state.region = region;
          saveState();
          closeOverlay();
          renderMe();
          renderThreads();
          renderPromos();
          toast('프로필을 저장했어요');
        });
      }
    });
  }

  function openPostMenu (id) {
    const p = findPost(id);
    if (!p || !p.mine) return;
    openSheet({
      title: '글 관리',
      body:
        '<div class="del-list">' +
          '<button class="del-btn" type="button" id="dl-go">' +
            '<svg class="ic" aria-hidden="true"><use href="#i-close"/></svg>이 글 삭제하기' +
          '</button>' +
        '</div>' +
        '<button class="sheet-cancel" type="button" data-close="1">닫기</button>',
      onMount: () => {
        $('#dl-go').addEventListener('click', () => {
          state.threads = state.threads.filter((x) => x.id !== id);
          state.promos = state.promos.filter((x) => x.id !== id);
          state.jobs = state.jobs.filter((x) => x.id !== id);
          state.likes = state.likes.filter((l) => l !== id);
          delete state.comments[id];
          openIds = openIds.filter((x) => x !== id);
          delete replyState[id];
          saveState();
          closeOverlay();
          renderThreads();
          renderPromos();
          renderJobs();
          toast('글을 삭제했어요');
        });
      }
    });
  }

  /* ────────────────────────── 9. 좋아요 / 댓글 ────────────────────────── */
  function toggleLike (id, btn) {
    const i = state.likes.indexOf(id);
    if (i >= 0) state.likes.splice(i, 1); else state.likes.push(id);
    saveState();
    const p = findPost(id);
    if (btn && p) {
      const on = state.likes.indexOf(id) >= 0;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      const n = btn.querySelector('.like-n');
      if (n) n.textContent = likesOf(p);
    }
  }

  function toggleComments (id) {
    const i = openIds.indexOf(id);
    if (i >= 0) { openIds.splice(i, 1); delete replyState[id]; }
    else openIds.push(id);
    rerenderPost(id);
    if (openIds.indexOf(id) >= 0) {
      const input = $('[data-post="' + id + '"] .cm-form input');
      if (input) setTimeout(() => input.focus(), 60);
    }
  }

  function addComment (postId, text, parentId) {
    if (!state.comments[postId]) state.comments[postId] = [];
    state.comments[postId].push({
      id: 'c' + Date.now() + Math.floor(Math.random() * 100),
      who: me(), region: myRegion(), text: text,
      ts: Date.now(), parentId: parentId || null
    });
    delete replyState[postId];
    saveState();
    rerenderPost(postId);
    const input = $('[data-post="' + postId + '"] .cm-form input');
    if (input) setTimeout(() => input.focus(), 60);
    toast(parentId ? '답글을 남겼어요' : '댓글을 남겼어요');
  }

  /* ────────────────────────── 10. 탭 이동 / 이벤트 ────────────────────────── */
  let currentTab = 'threads';
  function switchTab (tab) {
    currentTab = tab;
    $$('.panel').forEach((p) => { p.hidden = p.dataset.panel !== tab; });
    $$('.tab').forEach((t) => {
      const on = t.dataset.tab === tab;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    // 홍보게시판·안성청년소식은 패널 안 버튼을 쓰므로 둥근 글쓰기 버튼은 커뮤니티에서만
    $('#fab').hidden = tab !== 'threads';
    window.scrollTo(0, 0);
  }

  function bindEvents () {
    // 탭
    $('.tabbar').addEventListener('click', (e) => {
      const b = e.target.closest('.tab');
      if (b) switchTab(b.dataset.tab);
    });

    // 글쓰기 진입
    $('#composer-mini').addEventListener('click', openComposeThread);
    $('#fab').addEventListener('click', () => {
      if (currentTab === 'promo') openComposePromo('맛집 추천');
      else openComposeThread();
    });
    $('#promo-cta').addEventListener('click', () => openComposePromo('사장님 홍보'));
    $('#promo-write').addEventListener('click', () => openComposePromo('맛집 추천'));
    $('#me-btn').addEventListener('click', openProfile);
    $('#share-btn').addEventListener('click', shareApp);
    $('#brand').addEventListener('click', (e) => { e.preventDefault(); switchTab('threads'); });

    // 홍보게시판 필터
    $('#promo-filters').addEventListener('click', (e) => {
      const b = e.target.closest('[data-filter]');
      if (!b) return;
      promoFilter = b.dataset.filter;
      $$('#promo-filters .filter').forEach((x) => {
        const on = x === b;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      renderPromos();
    });

    // 커뮤니티 태그 필터 + 태그추가
    $('#tag-filters').addEventListener('click', (e) => {
      if (e.target.closest('[data-tag-add]')) { showTagAdd($('#tag-add-row')); return; }
      const b = e.target.closest('[data-tag-filter]');
      if (!b) return;
      threadFilter = b.dataset.tagFilter;
      $('#tag-add-row').hidden = true;
      renderTagFilters();
      renderThreads();
    });
    const saveFilterTag = () => {
      const res = addCustomTag($('#tag-add-input').value);
      if (!res.ok) { toast(res.msg); return; }
      threadFilter = res.tag;
      $('#tag-add-input').value = '';
      $('#tag-add-row').hidden = true;
      renderTagFilters();
      renderThreads();
      toast('#' + esc(res.tag) + ' 태그를 추가했어요');
    };
    $('#tag-add-save').addEventListener('click', saveFilterTag);
    $('#tag-add-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); saveFilterTag(); }
    });

    // 일자리: 글쓰기 + 구인·구직 필터
    $('#jobs-write').addEventListener('click', openComposeJob);
    $('#jobs-filters').addEventListener('click', (e) => {
      const b = e.target.closest('[data-job-filter]');
      if (!b) return;
      setJobFilter(b.dataset.jobFilter);
      window.scrollTo(0, 0);
    });

    // 안성청년소식 카테고리 필터
    $('#news-filters').addEventListener('click', (e) => {
      const b = e.target.closest('[data-news-filter]');
      if (!b) return;
      newsFilter = b.dataset.newsFilter;
      $$('#news-filters .filter').forEach((x) => {
        const on = x === b;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      renderNews();
      window.scrollTo(0, 0);
    });

    // 글 안의 동작 위임
    document.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) {
        // 본문을 눌러도 댓글이 펼쳐지게
        const body = e.target.closest('.th-body, .promo-body, .job-body');
        if (body) {
          const card = body.closest('[data-post]');
          if (card) toggleComments(card.dataset.post);
        }
        return;
      }
      const kind = act.dataset.act;
      const id = act.dataset.id;

      if (kind === 'like') { toggleLike(id, act); return; }
      if (kind === 'cm-toggle') { toggleComments(id); return; }
      if (kind === 'more') { openPostMenu(id); return; }
      if (kind === 'reply') {
        replyState[id] = { cid: act.dataset.cid, who: act.dataset.who };
        if (openIds.indexOf(id) < 0) openIds.push(id);
        rerenderPost(id);
        const input = $('[data-post="' + id + '"] .cm-form input');
        if (input) setTimeout(() => input.focus(), 60);
        return;
      }
      if (kind === 'reply-cancel') {
        delete replyState[id];
        rerenderPost(id);
        return;
      }
    });

    // 댓글 등록
    document.addEventListener('submit', (e) => {
      const form = e.target.closest('.cm-form');
      if (!form) return;
      e.preventDefault();
      const postId = form.dataset.post;
      const input = form.querySelector('input');
      const text = input.value.trim();
      if (!text) return;
      const rep = replyState[postId];
      addComment(postId, text, rep ? rep.cid : null);
    });
  }

  /* ────────────────────────── 11. 온보딩 ────────────────────────── */
  function buildOnboarding () {
    $('#region-grid').innerHTML = REGIONS.map((r) =>
      '<button type="button" class="region-chip" role="radio" aria-checked="false" data-region="' + esc(r) + '">' + esc(r) + '</button>'
    ).join('');

    const nowYear = new Date().getFullYear();
    let opts = '<option value="">연도를 골라주세요</option>';
    for (let y = nowYear - 19; y >= nowYear - 45; y--) opts += '<option value="' + y + '">' + y + '년</option>';
    $('#birth').innerHTML = opts;

    $('#region-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-region]');
      if (!btn) return;
      state.region = btn.dataset.region;
      $$('.region-chip').forEach((c) => {
        const on = c.dataset.region === state.region;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      validateOnboarding();
    });

    const nick = $('#nickname');
    nick.addEventListener('input', () => {
      $('#nickname-count').textContent = nick.value.length + '/10';
      state.nickname = nick.value.trim();
      validateOnboarding();
    });
    $('#birth').addEventListener('change', () => { state.birth = $('#birth').value; validateOnboarding(); });

    $('#onb-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!isOnboardingValid()) { validateOnboarding(true); return; }
      state.nickname = $('#nickname').value.trim();
      state.birth = $('#birth').value;
      saveState();
      enterApp();
      toast(BRAND.name + '에 오신 걸 환영해요, <b>' + esc(state.nickname) + '</b>님');
    });
  }

  function isOnboardingValid () {
    return $('#nickname').value.trim().length >= 2 && !!state.region && !!$('#birth').value;
  }
  function validateOnboarding (shake) {
    const ok = isOnboardingValid();
    const btn = $('#start-btn');
    btn.disabled = !ok;
    if (shake && !ok) {
      btn.animate([{ transform:'translateX(0)' },{ transform:'translateX(-5px)' },{ transform:'translateX(5px)' },{ transform:'translateX(0)' }], { duration:220 });
    }
  }

  /* ────────────────────────── 12. 시작 ────────────────────────── */
  function enterApp () {
    $('#onb').hidden = true;
    $('#onb').style.display = 'none';
    $('#app-main').hidden = false;
    renderAll();
    switchTab('threads');
  }

  function registerSW () {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then((reg) => {
        // 새 버전이 올라오면 바로 확인
        try { reg.update(); } catch (e) {}
      }).catch(() => {});
    });
  }

  function init () {
    buildOnboarding();
    bindEvents();

    const saved = loadState();
    if (saved && saved.nickname) {
      state = saved;
      if (state.region) {
        $$('.region-chip').forEach((c) => {
          const on = c.dataset.region === state.region;
          c.classList.toggle('is-on', on);
          c.setAttribute('aria-checked', on ? 'true' : 'false');
        });
      }
      enterApp();
    } else {
      validateOnboarding();
    }

    registerSW();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
