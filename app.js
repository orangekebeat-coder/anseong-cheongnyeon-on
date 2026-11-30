/* ============================================================
   청년ON — 안성 청년 커뮤니티 PWA · app.js
   스레드형 커뮤니티 + 홍보게시판 (심플 버전, 바닐라 JS)
   ============================================================ */
(function () {
  'use strict';

  // 이 스크립트가 새 버전인지 표시 (index.html이 캐시된 구버전을 걸러내는 데 씀)
  window.CHEONGNYEON_ON_VERSION = 'v2';

  /* ────────────────────────── 1. 데이터 ────────────────────────── */
  const REGIONS = ['공도읍','안성1동','안성2동','안성3동','대덕면','미양면','보개면','서운면','양성면','원곡면','일죽면','죽산면','삼죽면','금광면','고삼면','안성 외'];
  const TAGS = ['일상','동네친구','질문'];
  const PROMO_TYPES = ['맛집 추천','사장님 홍보'];

  const AVA_COLORS = ['#00A870','#2F6FEB','#D9773A','#6B4EE6','#D2457F','#0E9F8A','#B98600','#4E5968'];

  const STORE_KEY = 'cheongnyeon-on.user.v2';
  const LEGACY_KEY = 'cheongnyeon-on.user.v1';

  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;
  const T0 = Date.now();

  /* 처음 들어와도 비어 보이지 않게 두는 예시 글 */
  const SAMPLE_THREADS = [
    {
      id:'t1', kind:'thread', tag:'동네친구', author:'런런', region:'공도읍',
      text:'퇴근하고 공도 체육공원에서 5km 천천히 뛰는데, 같이 뛰실 분 있으면 좋겠어요. 시간은 저녁 8시쯤이에요 🏃',
      ts:T0 - 32 * MIN, likes:12,
      comments:[{ id:'c1', who:'밥심', region:'공도읍', text:'저요! 다음 주부터 가능해요', ts:T0 - 20 * MIN }]
    },
    {
      id:'t2', kind:'thread', tag:'질문', author:'라떼', region:'안성2동',
      text:'안성에 밤 10시까지 하는 카페 있을까요? 야근 끝나면 다 닫혀 있어서요 😢',
      ts:T0 - 74 * MIN, likes:4,
      comments:[
        { id:'c2', who:'커피콩', region:'공도읍', text:'공도 카페 온도가 9시 반까지는 해요', ts:T0 - 52 * MIN },
        { id:'c3', who:'주사위', region:'안성2동', text:'금요일만 10시까지예요!', ts:T0 - 40 * MIN, parentId:'c2' }
      ]
    }
  ];

  const SAMPLE_PROMOS = [
    {
      id:'e1', kind:'promo', type:'사장님 홍보', shop:'카페 온도', region:'공도읍',
      benefit:'청년ON 보고 오시면 아메리카노 1,500원 할인',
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
    likes:[], comments:{}, threads:[], promos:[]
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

  /* ────────────────────────── 4. 글/댓글 ────────────────────────── */
  const allThreads = () => state.threads.concat(SAMPLE_THREADS);
  const allPromos = () => state.promos.concat(SAMPLE_PROMOS);
  const allPosts = () => allThreads().concat(allPromos());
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
        '<span class="th-tag tag-' + esc(p.tag) + '">' + esc(p.tag) + '</span>' +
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

  function renderThreads () {
    const list = allThreads();
    $('#thread-list').innerHTML = list.length
      ? list.map(threadCard).join('')
      : '<div class="empty"><svg class="ic" aria-hidden="true"><use href="#i-pencil"/></svg>아직 글이 없어요.<br />첫 글을 남겨보세요.</div>';
  }

  let promoFilter = '전체';
  function renderPromos () {
    const list = allPromos().filter((p) => promoFilter === '전체' || p.type === promoFilter);
    $('#promo-list').innerHTML = list.length
      ? list.map(promoCard).join('')
      : '<div class="empty"><svg class="ic" aria-hidden="true"><use href="#i-mega"/></svg>이 구분에는 아직 글이 없어요.<br />첫 홍보글을 올려보세요.</div>';
  }

  function rerenderPost (id) {
    const p = findPost(id);
    const el = $('[data-post="' + id + '"]');
    if (!p || !el) return;
    el.outerHTML = p.kind === 'thread' ? threadCard(p) : promoCard(p);
  }

  function renderAll () {
    renderMe();
    renderThreads();
    renderPromos();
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
        '<div class="form-field"><span class="form-label">태그</span><div class="pick-chips" data-pick="tag">' +
          TAGS.map((t) => '<button type="button" class="pick' + (t === tag ? ' is-on' : '') + '" data-val="' + esc(t) + '">' + esc(t) + '</button>').join('') +
        '</div></div>' +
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
        wrap.querySelectorAll('[data-pick] .pick').forEach((b) => b.addEventListener('click', () => {
          wrap.querySelectorAll('[data-pick] .pick').forEach((x) => x.classList.remove('is-on'));
          b.classList.add('is-on');
          tag = b.dataset.val;
        }));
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
          switchTab('threads');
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
          '<input class="input" id="pr-benefit" type="text" maxlength="40" placeholder="예) 청년ON 보고 오시면 음료 1잔 무료" /></div>' +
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
            benefit.placeholder = '예) 청년ON 보고 오시면 음료 1잔 무료';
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
          state.likes = state.likes.filter((l) => l !== id);
          delete state.comments[id];
          openIds = openIds.filter((x) => x !== id);
          delete replyState[id];
          saveState();
          closeOverlay();
          renderThreads();
          renderPromos();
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
    // 홍보게시판은 패널 안 글쓰기 버튼을 쓰므로 둥근 버튼은 커뮤니티에서만
    $('#fab').hidden = tab === 'promo';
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

    // 글 안의 동작 위임
    document.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) {
        // 본문을 눌러도 댓글이 펼쳐지게
        const body = e.target.closest('.th-body, .promo-body');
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
      toast('청년ON에 오신 걸 환영해요, <b>' + esc(state.nickname) + '</b>님');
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
