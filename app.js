/* ============================================================
   안성청년ON — 안성 청년 커뮤니티 PWA · app.js
   스레드형 커뮤니티 + 홍보게시판 + 일자리 (심플 버전, 바닐라 JS)
   ============================================================ */
(function () {
  'use strict';

  // 다른 지역으로 넓힐 때는 이 브랜드 값과 REGIONS, 지역별 데이터만 바꾸면 된다
  const BRAND = { region: '안성', name: '안성청년ON' };

  // 이 스크립트가 새 버전인지 표시 (index.html이 캐시된 구버전을 걸러내는 데 씀)
  window.CHEONGNYEON_ON_VERSION = 'v33';

  // 공용 DB(Supabase) — 공개용 publishable 키만 쓴다. service_role 키는 절대 프론트에 넣지 않는다.
  const SUPABASE_URL = 'https://tsxkskpchbldfwvdtuoz.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_eQbK_nQQ53YWORkiv-rl_Q_QZsEggYF';

  /* ────────────────────────── 1. 데이터 ────────────────────────── */
  const REGIONS = ['공도읍','안성1동','안성2동','안성3동','대덕면','미양면','보개면','서운면','양성면','원곡면','일죽면','죽산면','삼죽면','금광면','고삼면','안성 외'];
  const TAGS = ['일상','정보','같이해요','홍보해요','친구구함','가입인사'];
  const TAG_MAX_LEN = 8;      // 새 태그 한 개의 최대 글자 수
  const TAG_MAX_CUSTOM = 12;  // 내가 추가할 수 있는 태그 개수
  const PROMO_TYPES = ['맛집 추천','사장님 홍보'];

  const AVA_COLORS = ['#00A870','#2F6FEB','#D9773A','#6B4EE6','#D2457F','#0E9F8A','#B98600','#4E5968'];

  const STORE_KEY = 'cheongnyeon-on.user.v2';
  const LEGACY_KEY = 'cheongnyeon-on.user.v1';
  const CLIENT_KEY = 'cheongnyeon-on.client.v1';

  const MIN = 60 * 1000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;

  /* 예시 글은 없앴다. 글·댓글은 이제 모두가 함께 쓰는 공용 DB에서 불러온다.
     첫 화면이 비어 보이지 않도록 DB에 운영 안내글 2개를 넣어 두었다(supabase/schema.sql). */

  /* ────────────────────────── 2. 상태 ────────────────────────── */
  const defaultState = () => ({
    nickname:'', region:'', birth:'', clientId:'',
    likes:[], comments:{}, threads:[], promos:[], jobs:[], customTags:[]
  });

  let state = defaultState();

  function loadState () {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = Object.assign(defaultState(), JSON.parse(raw));
        // 글·댓글·좋아요는 공용 DB가 원본이므로 기기에 남은 사본은 버린다
        s.threads = []; s.promos = []; s.jobs = []; s.comments = {}; s.likes = [];
        return s;
      }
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

  /* 이 기기를 가리키는 고유 id — 내가 쓴 글을 지울 때 서버가 확인하는 열쇠 */
  function clientId () {
    if (state.clientId) return state.clientId;
    let id = '';
    try { id = localStorage.getItem(CLIENT_KEY) || ''; } catch (e) {}
    if (!id) {
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
        : 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      try { localStorage.setItem(CLIENT_KEY, id); } catch (e) {}
    }
    state.clientId = id;
    return id;
  }

  /* 가입자(온보딩 완료) 기록 — 화면에는 절대 표시하지 않고 DB에만 남긴다 (v17) */
  let memberSavedKey = '';

  /* ────────────────────────── 2-b. 공용 DB (Supabase) ──────────────────────────
     글·댓글·좋아요는 이제 모두의 폰이 함께 쓰는 Supabase DB에 저장된다.
     '내 글 삭제'는 요청 헤더 x-client-id 로 서버(RLS)가 검증한다. */
  const CLOUD = { client:null, channel:null, ready:false, synced:false, realtime:'', error:'' };
  const newId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
    : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  function initCloud () {
    if (CLOUD.client) return CLOUD.ready;
    if (!window.supabase || !window.supabase.createClient) { CLOUD.ready = false; return false; }
    try {
      CLOUD.client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession:false, autoRefreshToken:false, detectSessionInUrl:false },
        global: { headers: { 'x-client-id': clientId() } }
      });
      CLOUD.ready = true;
    } catch (e) { CLOUD.ready = false; }
    return CLOUD.ready;
  }

  /* 닉네임·동네를 members 테이블에 upsert. 같은 값은 다시 보내지 않고, 실패해도 앱 사용은 막지 않는다. */
  async function saveMember () {
    if (!state.nickname || !state.region) return;
    if (!initCloud()) return;
    const id = clientId();
    const nickname = state.nickname.trim().slice(0, 20);
    const region = state.region.trim().slice(0, 20);
    if (!id || !nickname || !region) return;
    const key = id + '|' + nickname + '|' + region;
    if (memberSavedKey === key) return;
    try {
      const res = await CLOUD.client.from('members').upsert(
        { client_id: id, nickname: nickname, region: region },
        { onConflict: 'client_id' }
      );
      if (res.error) throw res.error;
      memberSavedKey = key;
    } catch (e) { /* 조용히 넘어간다 */ }
  }

  /* '로컬' 탭(맛집·관광명소) 분류 (v27)
     · 망고가 올린 글은 기존처럼 로컬로 보낸다 (v26)
     · 로컬 탭 전용 글쓰기로 올린 글(meta.source_tab='local' · local_kind)은 작성자가 일반 이용자여도 로컬로 보낸다
     · 홍보게시판에서 쓴 글(meta.source_tab 없음)은 일반 이용자 글이면 계속 홍보게시판에 남긴다 */
  const MANGO_CLIENT_ID = '9ba814b8-b246-423f-93c6-4ddf87da4a34';
  function rowToPost (r) {
    const meta = r.meta || {};
    const isMango = (r.client_id === MANGO_CLIENT_ID || r.author_name === '망고');
    const fromLocal = meta.source_tab === 'local' || !!meta.local_kind;
    const base = {
      id: r.id, author: r.author_name || '청년', region: r.region || '',
      ts: Date.parse(r.created_at), likes: r.likes_count || 0,
      mine: r.client_id === clientId(),
      place: '', rank: meta.tmap_rank || 0, localType: '',
      localSource: fromLocal, localKind: meta.local_kind || '',
      metaPoint: meta.point || '', metaRegion: meta.region || ''
    };
    if (r.board === 'promo') {
      const type = r.tag || '맛집 추천';
      const isPlace = type === '관광명소';
      let localType = '';
      if (isMango) localType = type === '맛집 추천' ? 'food' : (isPlace ? 'place' : '');
      else if (fromLocal) localType = (meta.local_kind === 'tour' || meta.local_kind === 'place' || isPlace) ? 'place' : (type === '맛집 추천' || meta.local_kind === 'food' ? 'food' : '');
      return Object.assign(base, {
        kind:'promo', type: type, shop: meta.shop || meta.place || r.author_name || '',
        benefit: r.highlight || meta.point || '', body: r.body || '', image: r.image_url || '',
        place: isPlace ? (meta.place || '') : '',
        localType: localType
      });
    }
    if (r.board === 'job') {
      return Object.assign(base, {
        kind:'job', type: r.tag || '구인', title: r.title || '',
        pay: r.highlight || '', time: meta.time || '', body: r.body || ''
      });
    }
    // 커뮤니티 글 중 meta.place 가 있으면 '로컬' 탭의 관광명소 글이다 (댓글·좋아요·ID는 그대로)
    // 망고 글(v26)과 로컬 탭 전용 글쓰기(v27)만 로컬로 보낸다
    const isPlace = (isMango && !!meta.place) ||
      (fromLocal && (meta.local_kind === 'tour' || meta.local_kind === 'place' || (!meta.local_kind && !!meta.place)));
    return Object.assign(base, {
      kind:'thread', tag: r.tag || '일상', text: r.body || '', image: r.image_url || '',
      benefit: r.highlight || meta.point || '',
      place: isPlace ? meta.place : '', localType: isPlace ? 'place' : ''
    });
  }
  function rowToComment (r) {
    return {
      id: r.id, who: r.author_name || '청년', region: r.author_region || '',
      text: r.body || '', ts: Date.parse(r.created_at), parentId: r.parent_id || null,
      mine: !!r.client_id && r.client_id === clientId()
    };
  }

  let syncTimer = null, syncing = false, syncAgain = false, lastSig = '';

  function scheduleSync (wait) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncAll, typeof wait === 'number' ? wait : 350);
  }

  /* 다시 그리기 전에 댓글 입력창에 쓰던 내용을 잃지 않게 잡아둔다 */
  function captureInput () {
    const a = document.activeElement;
    if (!a || !a.closest) return null;
    const edit = a.closest('.cm-edit');
    if (edit && typeof a.value === 'string') {
      return { post: edit.dataset.post, cid: edit.dataset.cid, edit: true, value: a.value, pos: a.selectionStart || 0 };
    }
    const form = a.closest('.cm-form');
    if (form && typeof a.value === 'string' && a.value) {
      return { post: form.dataset.post, value: a.value, pos: a.selectionStart || 0 };
    }
    return null;
  }
  function restoreInput (s) {
    if (!s) return;
    const f = $(s.edit
      ? '.cm-edit[data-cid="' + s.cid + '"] input'
      : '.cm-form[data-post="' + s.post + '"] input');
    if (!f) return;
    f.value = s.value;
    try { f.focus(); f.setSelectionRange(s.pos, s.pos); } catch (e) {}
  }

  async function syncAll () {
    if (!CLOUD.ready) return;
    if (syncing) { syncAgain = true; return; }
    syncing = true;
    try {
      const c = CLOUD.client;
      const res = await Promise.all([
        c.from('posts').select('*').order('created_at', { ascending:false }).limit(400),
        c.from('comments').select('*').order('created_at', { ascending:true }).limit(3000),
        c.from('post_likes').select('post_id').eq('client_id', clientId())
      ]);
      if (res[0].error) throw res[0].error;
      if (res[1].error) throw res[1].error;

      const posts = (res[0].data || []).map(rowToPost);
      const comments = {};
      (res[1].data || []).forEach((r) => {
        if (!comments[r.post_id]) comments[r.post_id] = [];
        comments[r.post_id].push(rowToComment(r));
      });
      const likes = res[2].error ? state.likes : (res[2].data || []).map((x) => x.post_id);
      const sig = posts.map((p) => p.id + ':' + p.likes + ':' + ((comments[p.id] || []).length)).join(',')
        + '|' + likes.slice().sort().join(',');

      state.threads = posts.filter((p) => p.kind === 'thread');
      state.promos = posts.filter((p) => p.kind === 'promo');
      state.jobs = posts.filter((p) => p.kind === 'job');
      state.comments = comments;
      state.likes = likes;
      CLOUD.synced = true;
      CLOUD.error = '';
      openIds = openIds.filter((id) => !!findPost(id));

      if (sig === lastSig) return;   // 달라진 게 없으면 화면은 그대로 둔다
      lastSig = sig;
      const keep = captureInput();
      renderAll();
      restoreInput(keep);
    } catch (e) {
      CLOUD.error = (e && e.message) || 'sync failed';
      if (!CLOUD.synced) {
        toast('공용 게시판에 연결하지 못했어요. 잠시 후 다시 시도할게요');
        renderThreads();
      }
    } finally {
      syncing = false;
      if (syncAgain) { syncAgain = false; scheduleSync(250); }
    }
  }

  function subscribeCloud () {
    if (!CLOUD.ready || CLOUD.channel) return;
    try {
      const onChange = () => scheduleSync(400);
      CLOUD.channel = CLOUD.client.channel('anseong-on-public-v1')
        .on('postgres_changes', { event:'*', schema:'public', table:'posts' }, onChange)
        .on('postgres_changes', { event:'*', schema:'public', table:'comments' }, onChange)
        .on('postgres_changes', { event:'*', schema:'public', table:'post_likes' }, onChange)
        .subscribe((status) => { CLOUD.realtime = status; });
    } catch (e) { CLOUD.realtime = 'error'; }
  }

  function startAutoSync () {
    window.addEventListener('online', () => scheduleSync(300));
    window.addEventListener('focus', () => scheduleSync(500));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) scheduleSync(300); });
    // 실시간 구독이 막힌 환경에서도 1분마다 새 글을 확인한다
    setInterval(() => { if (!document.hidden) scheduleSync(0); }, 60 * 1000);
  }

  async function insertPost (row) {
    if (!initCloud()) { toast('공용 게시판에 연결하지 못해 올리지 못했어요'); return null; }
    try {
      const res = await CLOUD.client.from('posts').insert(row).select().single();
      if (res.error) throw res.error;
      return res.data;
    } catch (e) {
      toast('올리지 못했어요. 네트워크를 확인하고 다시 시도해 주세요');
      return null;
    }
  }

  /* 내 글·내 댓글 고치기 — 서버(RLS)가 요청 헤더 x-client-id 와 작성자가 같을 때만 바꾼다 */
  async function updatePost (id, patch) {
    if (!initCloud()) { toast('공용 게시판에 연결하지 못해 수정하지 못했어요'); return null; }
    try {
      const res = await CLOUD.client.from('posts').update(patch)
        .eq('id', id).eq('client_id', clientId()).select().single();
      if (res.error) throw res.error;
      return res.data;
    } catch (e) {
      toast('수정하지 못했어요. 네트워크를 확인하고 다시 시도해 주세요');
      return null;
    }
  }

  async function updateComment (postId, cid, body) {
    if (!initCloud()) { toast('지금은 수정할 수 없어요. 잠시 후 다시 시도해 주세요'); return false; }
    let data = null;
    try {
      const res = await CLOUD.client.from('comments').update({ body: body })
        .eq('id', cid).eq('client_id', clientId()).select().single();
      if (res.error) throw res.error;
      data = res.data;
    } catch (e) {
      toast('댓글을 수정하지 못했어요. 잠시 후 다시 시도해 주세요');
      return false;
    }
    const list = state.comments[postId] || [];
    const item = list.filter((c) => c.id === cid)[0];
    if (item) { item.text = body; }
    editCommentId = null;
    lastSig = '';
    rerenderPost(postId);
    toast('댓글을 수정했어요');
    scheduleSync(1500);
    return !!data;
  }

  async function insertComment (row) {
    if (!initCloud()) { toast('공용 게시판에 연결하지 못해 댓글을 남기지 못했어요'); return null; }
    try {
      const res = await CLOUD.client.from('comments').insert(row).select().single();
      if (res.error) throw res.error;
      return res.data;
    } catch (e) {
      toast('댓글을 남기지 못했어요. 네트워크를 확인해 주세요');
      return null;
    }
  }

  try { window.CHEONGNYEON_ON_DB = CLOUD; } catch (e) {}

  /* ────────── 2-c. 방문·조회 기록 / 운영자 전용 통계 (v19) ──────────
     방문·글 조회는 page_views 에 한 줄씩 조용히 쌓기만 한다(세션당 한 번).
     읽기는 비밀키를 아는 운영자만 RPC(get_admin_stats)로 받는다.
     일반 사용자는 표도 함수도 직접 읽을 수 없고, 화면에도 아무 표시가 없다. */
  const ADMIN_KEY = 'cheongnyeon-on.admin.v1';
  const ADMIN_MIN_LEN = 12;
  const ADMIN = { token:'', on:false, data:null };
  const viewSent = {};

  function adminToken () {
    if (ADMIN.token) return ADMIN.token;
    let t = '';
    try { t = localStorage.getItem(ADMIN_KEY) || ''; } catch (e) {}
    ADMIN.token = t;
    return t;
  }

  /* 주소창의 ?admin=토큰 을 한 번 받아 이 기기에 저장하고, 주소에서는 지운다 */
  function captureAdminToken () {
    try {
      const u = new URL(location.href);
      const t = (u.searchParams.get('admin') || '').trim();
      if (t.length < ADMIN_MIN_LEN) return;
      localStorage.setItem(ADMIN_KEY, t);
      ADMIN.token = t;
      u.searchParams.delete('admin');
      const q = u.searchParams.toString();
      history.replaceState(null, '', u.pathname + (q ? '?' + q : '') + u.hash);
    } catch (e) {}
  }

  async function fetchAdminStats () {
    const token = adminToken();
    if (!token) return { status:'no-token', data:null };
    if (!initCloud()) return { status:'offline', data:null };
    try {
      const res = await CLOUD.client.rpc('get_admin_stats', { secret_key: token });
      if (res.error) return { status:'error', data:null };
      if (!res.data || !res.data.ok) return { status:'invalid', data:null };
      return { status:'ok', data:res.data };
    } catch (e) { return { status:'error', data:null }; }
  }

  /* 앱을 열 때 토큰이 진짜인지 서버에 물어본다.
     서버가 '아니다'라고 답했을 때만 지우고, 네트워크가 막혔을 때는 그대로 둔다. */
  async function verifyAdmin () {
    const r = await fetchAdminStats();
    if (r.status === 'ok') { ADMIN.on = true; ADMIN.data = r.data; return true; }
    ADMIN.on = false;
    if (r.status === 'invalid' || r.status === 'no-token') {
      ADMIN.data = null; ADMIN.token = '';
      try { localStorage.removeItem(ADMIN_KEY); } catch (e) {}
    }
    return false;
  }

  /* 방문·조회 한 줄 남기기 — 세션당 한 번, 실패해도 앱 사용은 막지 않는다 */
  async function logView (type, targetId) {
    const key = type + '|' + (targetId || '');
    if (viewSent[key]) return;
    viewSent[key] = true;
    try { if (sessionStorage.getItem('cno.view.' + key)) return; } catch (e) {}
    if (!initCloud()) { viewSent[key] = false; return; }
    try {
      const res = await CLOUD.client.from('page_views').insert({
        client_id: clientId(),
        nickname: state.nickname ? String(state.nickname).slice(0, 20) : null,
        region: state.region ? String(state.region).slice(0, 20) : null,
        view_type: type,
        target_id: targetId || null,
        is_admin: !!adminToken(),
        ua: String(navigator.userAgent || '').slice(0, 300)
      });
      if (res.error) throw res.error;
      try { sessionStorage.setItem('cno.view.' + key, '1'); } catch (e) {}
    } catch (e) { viewSent[key] = false; }
  }

  async function bootAnalytics () {
    try { await verifyAdmin(); } catch (e) {}
    applyAdminTab();   // 토큰이 확인된 기기에서만 하단 '관리자' 탭이 생긴다
    logView('visit');
  }

  const fmtN = (n) => Number(n || 0).toLocaleString('ko-KR');
  function kstHM (iso) {
    try {
      return new Date(iso).toLocaleTimeString('ko-KR', { hour:'2-digit', minute:'2-digit', hour12:false, timeZone:'Asia/Seoul' });
    } catch (e) { return ''; }
  }

  /* v28: 관리자 탭 '많이 본 글 TOP' — 글 분류(로컬 맛집/로컬 명소/홍보/이야기/일자리)와 제목 고르기 */
  function topPostKind (p) {
    const meta = p.meta || {};
    const isMango = (p.client_id === MANGO_CLIENT_ID || p.author_name === '망고');
    const fromLocal = meta.source_tab === 'local' || !!meta.local_kind;
    if (p.board === 'job') return { key:'job', label:'일자리' };
    if (p.board === 'promo') {
      const type = p.tag || '맛집 추천';
      const isPlace = type === '관광명소';
      let localType = '';
      if (isMango) localType = type === '맛집 추천' ? 'food' : (isPlace ? 'place' : '');
      else if (fromLocal) localType = (meta.local_kind === 'tour' || meta.local_kind === 'place' || isPlace) ? 'place' : ((type === '맛집 추천' || meta.local_kind === 'food') ? 'food' : '');
      if (localType === 'food') return { key:'food', label:'로컬 맛집' };
      if (localType === 'place') return { key:'place', label:'로컬 명소' };
      return { key:'promo', label:'홍보' };
    }
    const isPlace = (isMango && !!meta.place) ||
      (fromLocal && (meta.local_kind === 'tour' || meta.local_kind === 'place' || (!meta.local_kind && !!meta.place)));
    if (isPlace) return { key:'place', label:'로컬 명소' };
    return { key:'story', label:'이야기' };
  }
  function topPostTitle (p) {
    const meta = p.meta || {};
    const firstLine = String(p.body || '').split('\n')[0].trim();
    const t = p.title || meta.place || meta.shop || p.highlight || firstLine;
    return String(t || (p.exists === false ? '삭제된 글' : '내용 없음')).replace(/\s+/g, ' ').slice(0, 60);
  }
  function topItemTitle (it) {
    const list = it.type === 'job' ? JOB_LINKS : NEWS;
    const found = list.filter((x) => x.id === it.id)[0];
    return found ? found.title : (it.type === 'job' ? '일자리' : '청년소식') + ' ' + it.id;
  }
  function topPostsHTML (d) {
    const list = (d.top_posts || []).slice(0, 10);
    const items = (d.top_items || []).slice(0, 5);
    if (!list.length && !items.length) return '';
    let html = '';
    if (list.length) {
      html += '<div class="adm-top-wrap"><span class="adm-sub">🔥 많이 본 글 TOP</span><ol class="adm-top">' +
        list.map((p, i) => {
          const k = topPostKind(p);
          const tv = Number(p.today_views) || 0;
          return '<li class="adm-top-li">' +
            '<span class="adm-rank' + (i < 3 ? ' is-' + (i + 1) : '') + '">' + (i + 1) + '</span>' +
            '<div class="adm-top-main">' +
              '<div class="adm-top-line"><span class="adm-kind adm-kind-' + k.key + '">' + esc(k.label) + '</span>' +
              '<span class="adm-top-title">' + esc(topPostTitle(p)) + '</span></div>' +
              '<div class="adm-top-meta"><span class="adm-top-who">' + esc(p.author_name || '청년') + '</span>' +
              (p.tag ? '<span>· ' + esc(p.tag) + '</span>' : '') +
              (p.created_at ? '<span>·</span><span>' + timeAgo(Date.parse(p.created_at)) + '</span>' : '') + '</div>' +
            '</div>' +
            '<span class="adm-top-num"><b>' + fmtN(p.views) + '회</b>' +
              (tv > 0 ? '<small>오늘 +' + fmtN(tv) + '</small>' : '') + '</span>' +
          '</li>';
        }).join('') + '</ol></div>';
    }
    if (items.length) {
      html += '<div class="adm-top-wrap"><span class="adm-sub">💼 일자리 · 📰 청년소식 클릭 TOP</span><ol class="adm-top">' +
        items.map((it, i) => {
          const tv = Number(it.today_views) || 0;
          const isJob = it.type === 'job';
          return '<li class="adm-top-li">' +
            '<span class="adm-rank' + (i < 3 ? ' is-' + (i + 1) : '') + '">' + (i + 1) + '</span>' +
            '<div class="adm-top-main"><div class="adm-top-line">' +
              '<span class="adm-kind adm-kind-' + (isJob ? 'job' : 'news') + '">' + (isJob ? '일자리' : '청년소식') + '</span>' +
              '<span class="adm-top-title">' + esc(topItemTitle(it)) + '</span></div></div>' +
            '<span class="adm-top-num"><b>' + fmtN(it.views) + '회</b>' +
              (tv > 0 ? '<small>오늘 +' + fmtN(tv) + '</small>' : '') + '</span>' +
          '</li>';
        }).join('') + '</ol></div>';
    }
    return html;
  }

  function adminCardBody (d) {
    if (!d) return '<p class="sheet-note">통계를 불러오는 중이에요…</p>';
    const t = d.today || {}, tot = d.total || {}, mem = d.members || {};
    const daily = d.daily || [];
    const max = Math.max.apply(null, [1].concat(daily.map((x) => Number(x.visits) || 0)));
    const bars = daily.map((x) => {
      const v = Number(x.visits) || 0;
      const h = Math.max(2, Math.round((v / max) * 30));
      return '<span class="adm-bar' + (v ? '' : ' is-zero') + '" title="' + esc(x.d) + ' · 방문 ' + v + '명">' +
        '<i style="height:' + h + 'px"></i><em>' + esc(String(x.d).slice(3)) + '</em></span>';
    }).join('');
    const recent = (mem.recent || []).slice(0, 5).map((m) =>
      '<li><span class="adm-nick">' + esc(m.nickname || '청년') + '</span>' +
      '<span class="adm-rg">' + esc(m.region || '') + '</span>' +
      '<span class="adm-when">' + timeAgo(Date.parse(m.created_at)) + '</span></li>').join('');

    return '<div class="adm-kpis">' +
        '<div class="adm-kpi"><span>오늘 방문</span><strong>' + fmtN(t.visits) + '</strong></div>' +
        '<div class="adm-kpi"><span>오늘 순 방문자</span><strong>' + fmtN(t.uv) + '</strong></div>' +
        '<div class="adm-kpi"><span>누적 방문</span><strong>' + fmtN(tot.visits) + '</strong></div>' +
        '<div class="adm-kpi"><span>누적 순 방문자</span><strong>' + fmtN(tot.uv) + '</strong></div>' +
      '</div>' +
      '<ul class="adm-rows">' +
        '<li><span>오늘 글 조회</span><b>' + fmtN(t.post_views) + '</b></li>' +
        '<li><span>누적 글 조회</span><b>' + fmtN(tot.post_views) + '</b></li>' +
        '<li><span>가입자</span><b>' + fmtN(mem.count) + '명<small>오늘 +' + fmtN(mem.today) + '</small></b></li>' +
        '<li><span>게시글 · 댓글</span><b>' + fmtN(d.posts) + ' · ' + fmtN(d.comments) + '</b></li>' +
      '</ul>' +
      topPostsHTML(d) +
      '<div class="adm-chart"><div class="adm-bars">' + bars + '</div>' +
        '<span class="adm-chart-cap">최근 7일 방문</span></div>' +
      (recent ? '<div class="adm-recent-wrap"><span class="adm-sub">최근 가입</span><ul class="adm-recent">' + recent + '</ul></div>' : '') +
      '<p class="adm-note">이 기기(운영자) 방문과 검색봇은 숫자에서 뺐어요 · ' + esc(kstHM(d.generated_at)) + ' 기준</p>' +
      '<div class="adm-acts">' +
        '<button class="adm-refresh" type="button" id="adm-refresh">새로고침</button>' +
        '<button class="adm-off" type="button" id="adm-off">운영자 모드 끄기</button>' +
      '</div>';
  }

  function adminSectionHTML () {
    return '<section class="adm" id="adm" aria-label="운영자 통계">' +
      '<div class="adm-head"><span class="adm-badge">📊 운영자 통계</span><span class="adm-only">나만 보여요</span></div>' +
      '<div id="adm-body">' + adminCardBody(ADMIN.data) + '</div>' +
    '</section>';
  }

  /* 하단 '관리자' 탭은 운영자 토큰이 확인된 기기에서만 보인다.
     일반 방문자는 탭 버튼 자체가 hidden 이고, 패널도 비어 있다. */
  function applyAdminTab () {
    const tabBtn = $('#tab-admin');
    const bar = $('.tabbar');
    const panel = $('#panel-admin');
    const host = $('#adm-host');
    if (tabBtn) tabBtn.hidden = !ADMIN.on;
    if (bar) bar.classList.toggle('has-admin', !!ADMIN.on);
    if (!ADMIN.on) {
      if (host) host.innerHTML = '';
      if (panel) panel.hidden = true;
      if (currentTab === 'admin') switchTab('threads');
    }
  }

  function renderAdminPanel () {
    const host = $('#adm-host');
    if (!host) return;
    if (!ADMIN.on) { host.innerHTML = ''; return; }
    host.innerHTML = adminSectionHTML();
    bindAdminCard(host);
  }

  /* 탭에 들어올 때마다 최신 숫자를 다시 받아온다 */
  async function loadAdminStats () {
    if (!ADMIN.on) return false;
    const r = await fetchAdminStats();
    if (r.status === 'ok') ADMIN.data = r.data;
    const body = $('#adm-body');
    if (body) {
      body.innerHTML = ADMIN.data
        ? adminCardBody(ADMIN.data)
        : '<p class="sheet-note">통계를 불러오지 못했어요. 아래 <b>새로고침</b>을 눌러 다시 시도해 주세요.</p>';
    }
    if (r.status !== 'ok') toast('통계를 불러오지 못했어요. 잠시 후 다시 시도해 주세요');
    return r.status === 'ok';
  }

  function bindAdminCard (root) {
    if (root.dataset.admBound === '1') return;
    root.dataset.admBound = '1';
    root.addEventListener('click', async (e) => {
      if (e.target.closest('#adm-refresh')) {
        await loadAdminStats();
        return;
      }
      if (e.target.closest('#adm-off')) {
        try { localStorage.removeItem(ADMIN_KEY); } catch (err) {}
        ADMIN.token = ''; ADMIN.on = false; ADMIN.data = null;
        applyAdminTab();   // 탭이 사라지고 화면도 커뮤니티로 돌아간다
        toast('운영자 모드를 껐어요. 다시 켜려면 운영자 주소로 들어와 주세요');
      }
    });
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
  const SHARE_URL = 'https://anseongon.vercel.app/';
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
  const allThreads = () => state.threads;
  const allPromos = () => state.promos;
  const allJobs = () => state.jobs;
  const allPosts = () => allThreads().concat(allPromos()).concat(allJobs());
  const findPost = (id) => allPosts().filter((p) => p.id === id)[0] || null;

  /* '로컬' 탭 분류 (v23)
     DB 스키마는 그대로 두고 글의 board·tag·meta 만 보고 나눈다.
     · 관광명소 = 커뮤니티 글 중 meta.place 가 있는 것 + tag 가 '관광명소' 인 홍보글
     · 맛집    = tag 가 '맛집 추천' 인 홍보글 */
  const isPlacePost = (p) => p.localType === 'place';
  const isFoodPost = (p) => p.localType === 'food';
  const communityFeed = () => allThreads().filter((p) => !isPlacePost(p));   // 일반 수다·정보·가입인사만
  const promoFeed = () => allPromos().filter((p) => !p.localType);           // 사장님 홍보 등만
  const localPlaces = () => allThreads().filter(isPlacePost);
  const localFoods = () => allPromos().filter(isFoodPost);
  function localFeed () {
    return localPlaces().concat(localFoods()).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  }
  const likesOf = (p) => (p.likes || 0);
  function commentsOf (p) {
    return state.comments[p.id] || [];
  }

  let openIds = [];          // 댓글이 펼쳐진 글
  let replyState = {};       // { postId: { cid, who } } 답글 대상
  let editCommentId = null;  // 지금 고치는 중인 댓글 id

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
    const editing = editCommentId === c.id;
    return '<div class="cm' + (c.parentId ? ' is-reply' : '') + '" data-cid="' + c.id + '">' +
      ava(c.who, 'ava-26') +
      '<div class="cm-body">' +
        '<div class="cm-head"><strong>' + esc(c.who) + '</strong>' +
          (c.region ? '<span class="th-region">' + esc(c.region) + '</span>' : '') +
          '<span class="t">' + timeAgo(c.ts) + '</span></div>' +
        (editing
          ? '<form class="cm-edit" data-post="' + p.id + '" data-cid="' + c.id + '">' +
              '<input type="text" maxlength="120" value="' + esc(c.text) + '" aria-label="댓글 수정" />' +
              '<button class="save" type="submit">저장</button>' +
              '<button class="cancel" type="button" data-act="cm-edit-cancel" data-id="' + p.id + '" data-cid="' + c.id + '">취소</button>' +
            '</form>'
          : '<p>' + esc(c.text) + '</p>') +
        (editing ? '' : '<div class="cm-acts">' +
          '<button class="cm-reply-btn" type="button" data-act="reply" data-id="' + p.id + '" data-cid="' + c.id + '" data-who="' + esc(c.who) + '">' +
            '<svg class="ic" aria-hidden="true"><use href="#i-reply"/></svg>답글</button>' +
          (c.mine ? '<button class="c-act c-edit" type="button" data-act="cm-edit" data-id="' + p.id + '" data-cid="' + c.id + '">수정</button>' : '') +
          (c.mine ? '<button class="c-act c-del" type="button" data-act="cm-del" data-id="' + p.id + '" data-cid="' + c.id + '">삭제</button>' : '') +
        '</div>') +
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
      (p.image ? '<button class="th-photo" type="button" data-act="photo" data-id="' + p.id + '" aria-label="사진 크게 보기">' +
        '<img src="' + esc(p.image) + '" alt="' + esc(p.author) + ' 사진" loading="lazy" decoding="async" />' +
      '</button>' : '') +
      '<div class="th-acts">' + likeBtn(p) + cmBtn(p, open) + moreBtn(p) + '</div>' +
      '<div class="th-cm">' + commentBlock(p) + '</div>' +
    '</article>';
  }

  function promoCard (p, badge) {
    const open = openIds.indexOf(p.id) >= 0;
    const isFood = p.type === '맛집 추천';
    return '<article class="promo' + (p.mine ? ' is-mine' : '') + (open ? ' is-open' : '') + '" data-post="' + p.id + '">' +
      '<div class="promo-top">' +
        '<span class="promo-type ' + (isFood ? 'type-food' : 'type-owner') + '">' +
          '<svg class="ic" aria-hidden="true"><use href="' + (isFood ? '#i-pot' : '#i-store') + '"/></svg>' + esc(badge || p.type) +
        '</span>' +
        '<span class="promo-time">' + timeAgo(p.ts) + '</span>' +
      '</div>' +
      '<div class="promo-title">' +
        '<span class="promo-shop">' + esc(p.shop) + '</span>' +
        '<span class="promo-region"><svg class="ic" aria-hidden="true"><use href="#i-pin"/></svg>' + esc(p.region) + '</span>' +
      '</div>' +
      (p.image ? '<button class="promo-photo" type="button" data-act="photo" data-id="' + p.id + '" aria-label="' + esc(p.shop) + ' 사진 크게 보기">' +
        '<img src="' + esc(p.image) + '" alt="' + esc(p.shop) + ' 사진" loading="lazy" decoding="async" />' +
      '</button>' : '') +
      (p.benefit ? '<p class="promo-benefit' + (isFood ? ' is-food' : '') + '"><svg class="ic" aria-hidden="true"><use href="#i-check"/></svg><span>' + esc(p.benefit) + '</span></p>' : '') +
      (p.body ? '<p class="promo-body">' + esc(p.body) + '</p>' : '') +
      '<div class="promo-foot">' +
        '<span class="promo-author">' + ava(p.author, 'ava-26') + esc(p.author) + '</span>' +
        '<span class="acts">' + likeBtn(p) + cmBtn(p, open) + moreBtn(p) + '</span>' +
      '</div>' +
      '<div class="th-cm">' + commentBlock(p) + '</div>' +
    '</article>';
  }

  /* 관광명소 카드 — 명소명·동네·티맵 순위·사진을 보여주고, 좋아요·댓글은 글 ID 그대로 쓴다 */
  function placeCard (p) {
    const open = openIds.indexOf(p.id) >= 0;
    const name = p.place || p.shop || '안성 관광명소';
    const text = p.body || p.text || '';
    return '<article class="promo is-place' + (p.mine ? ' is-mine' : '') + (open ? ' is-open' : '') + '" data-post="' + p.id + '">' +
      '<div class="promo-top">' +
        '<span class="promo-type type-place"><svg class="ic" aria-hidden="true"><use href="#i-pin"/></svg>관광명소</span>' +
        '<span class="promo-time">' + timeAgo(p.ts) + '</span>' +
      '</div>' +
      '<div class="promo-title">' +
        '<span class="promo-shop">' + esc(name) + '</span>' +
        (p.region ? '<span class="promo-region"><svg class="ic" aria-hidden="true"><use href="#i-pin"/></svg>' + esc(p.region) + '</span>' : '') +
        (p.rank ? '<span class="place-rank">티맵 ' + esc(p.rank) + '위</span>' : '') +
      '</div>' +
      (p.image ? '<button class="promo-photo" type="button" data-act="photo" data-id="' + p.id + '" aria-label="' + esc(name) + ' 사진 크게 보기">' +
        '<img src="' + esc(p.image) + '" alt="' + esc(name) + ' 사진" loading="lazy" decoding="async" />' +
      '</button>' : '') +
      (p.benefit ? '<p class="promo-benefit is-place"><svg class="ic" aria-hidden="true"><use href="#i-check"/></svg><span>' + esc(p.benefit) + '</span></p>' : '') +
      (text ? '<p class="promo-body">' + esc(text) + '</p>' : '') +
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
  /* 불러오는 중·연결 실패를 '글 없음'과 구분해서 보여준다 */
  function listEmpty (emptyHtml) {
    if (!CLOUD.ready) {
      return '<div class="empty"><svg class="ic" aria-hidden="true"><use href="#i-close"/></svg>' +
        '공용 게시판에 연결하지 못했어요.<br />네트워크를 확인한 뒤 다시 열어주세요.</div>';
    }
    if (!CLOUD.synced) return '<div class="empty">공용 게시판을 불러오는 중이에요…</div>';
    return emptyHtml;
  }

  /* 댓글 창이 열려 있으면 동그란 글쓰기 버튼이 '등록' 버튼을 가리므로 잠시 숨긴다 */
  function updateFab () {
    const fab = $('#fab');
    if (!fab) return;
    fab.hidden = currentTab !== 'threads' || openIds.length > 0;
  }

  function renderThreads () {
    const all = communityFeed();   // 관광명소 글은 '로컬' 탭으로 빠진다
    const list = threadFilter === '전체' ? all : all.filter((p) => p.tag === threadFilter);
    $('#thread-list').innerHTML = list.length
      ? list.map(threadCard).join('')
      : listEmpty('<div class="empty"><svg class="ic" aria-hidden="true"><use href="#i-pencil"/></svg>' +
        (threadFilter === '전체' ? '아직 글이 없어요.' : '#' + esc(threadFilter) + ' 태그의 글은 아직 없어요.') +
        '<br />첫 글을 남겨보세요.</div>');
    updateFab();
  }

  let promoFilter = '전체';
  function renderPromos () {
    const list = promoFeed().filter((p) => promoFilter === '전체' || p.type === promoFilter);
    $('#promo-list').innerHTML = list.length
      ? list.map((p) => promoCard(p)).join('')
      : listEmpty('<div class="empty"><svg class="ic" aria-hidden="true"><use href="#i-mega"/></svg>이 구분에는 아직 글이 없어요.<br />첫 홍보글을 올려보세요.</div>');
  }

  /* ────────────── 5-b. 로컬 (v23) ──────────────
     관광명소(티맵 순위)와 맛집 추천을 한 탭에서 최신순으로 본다.
     글·댓글·좋아요는 다른 탭과 같은 글 ID를 쓰므로 어느쪽에서 열어도 하나로 이어진다. */
  let localFilter = '전체';
  const LOCAL_COUNTS = { '전체':0, '관광명소':0, '맛집':0 };

  function paintLocalFilters () {
    LOCAL_COUNTS['전체'] = localPlaces().length + localFoods().length;
    LOCAL_COUNTS['관광명소'] = localPlaces().length;
    LOCAL_COUNTS['맛집'] = localFoods().length;
    $$('#local-filters .filter').forEach((b) => {
      const key = b.dataset.localFilter;
      const on = key === localFilter;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.innerHTML = esc(key) + '<em class="filter-n">' + (LOCAL_COUNTS[key] || 0) + '</em>';
    });
  }

  function renderLocal () {
    const box = $('#local-list');
    if (!box) return;
    const all = localFeed();
    const list = localFilter === '전체' ? all
      : all.filter((p) => localFilter === '관광명소' ? isPlacePost(p) : isFoodPost(p));
    box.innerHTML = list.length
      ? list.map((p) => isPlacePost(p) ? placeCard(p) : promoCard(p, '맛집')).join('')
      : listEmpty('<div class="empty"><svg class="ic" aria-hidden="true"><use href="#i-pin"/></svg>' +
        (localFilter === '전체' ? '아직 로컬 글이 없어요.' : localFilter + ' 글이 아직 없어요.') +
        '<br />동네 명소·맛집을 첫 번째로 알려주세요.</div>');
    paintLocalFilters();
  }

  function setLocalFilter (key) {
    localFilter = key;
    renderLocal();
  }

  function setPromoFilter (key) {
    promoFilter = key;
    $$('#promo-filters .filter').forEach((b) => {
      const on = b.dataset.filter === key;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    renderPromos();
  }

  /* 올린·고진 글의 갈래에 맞는 탭을 열어준다 (로컬 ↔ 홍보게시판) */
  function goToPostBoard (p) {
    if (!p) return;
    if (p.localType) {
      setLocalFilter('전체');
      switchTab('local');
    } else if (p.kind === 'promo') {
      setPromoFilter('전체');
      switchTab('promo');
    }
  }

  /* ────────────────────────── 5-c. 일자리 ────────────────────────── */
  /* 공식 링크는 2026-12-01에 HTTP 200과 내용을 직접 확인한 주소만 넣는다 */
  const JOB_LINK_CATS = { policy:'청년정책', hire:'채용', support:'지원' };
  const JOB_LINKS = [
    {
      id:'jo18', cat:'hire', emoji:'🗂️', org:'안성시의회',
      title:'안성시의회 지방임기제공무원 경쟁채용(정책지원관 2·의회홍보요원 2) — 2027.1.7까지',
      url:'https://anseongcl.go.kr/kr/noticeBBSview.do?flag=all&list_style=&page=1&schwrd=&uid=D8C0865561E06B564D529AC870D634C3',
      end:'2027-01-07T18:00:00+09:00',
      desc:'안성시의회가 의정활동을 도울 지방임기제공무원 4명을 뽑아요. 정책지원관(일반임기제 7급) 2명은 의정 자료 수집·조사·연구와 의정활동 지원을 주 40시간으로, 의회홍보요원(시간선택제임기제 라급) 2명은 의정 스틸·영상 촬영과 홍보뉴스·콘텐츠 제작을 주 35시간으로 맡고 임기는 둘 다 2년(평가 후 5년 범위 연장)이에요. 만 18세 이상이면 주소지·성별 제한 없이 지원할 수 있고, 정책지원관은 학사 취득 후 1년 이상·3년 이상 실무경력·8급 이상 공무원 2년 이상 중 하나(국회·지방의회·지자체·공공기관·대학교의 행정·예산·법제 등), 의회홍보요원은 운전면허를 갖고 고졸 후 1년 이상·2년 이상 실무경력·9급 이상 공무원 1년 이상 중 하나(지자체·공공기관·민간 언론)를 갖춰야 해요. 연봉은 공고문 기준 정책지원관 5,027만~7,078만 원, 의회홍보요원 4,430만~6,210만 원이에요. 접수는 2026.12.28(월)~2027.1.7(목) 18시까지 방문·등기우편(익일특급, 대리접수 가능)으로 안성시청 제1별관 3층 의회사무과 의정팀에 내면 되고 응시수수료는 7,000원·5,000원이에요. 서류전형 발표 1.14 전후, 면접 1.22(금), 최종발표 1.28 전후, 임용은 2027년 2월 중이에요.',
      meta:['접수 12.28 ~ 2027.1.7(목) 18:00 · 4명','정책지원관 7급 2명 · 의회홍보요원 라급 2명 · 임기 2년','방문·등기우편 · 문의 031-678-3267']
    },
    {
      id:'jo15', cat:'hire', emoji:'🏅', org:'안성시장애인체육회',
      title:'안성시장애인체육회 행정직원(8급 상당·정규직) 채용 — 1명',
      url:'https://www.anseong.go.kr/portal/bbs/view.do?bIdx=203938&mId=0501010000&ptIdx=16',
      end:'2027-01-05T17:00:00+09:00',
      desc:'안성시장애인체육회 사무국(보개면 종합운동장안길 9, 국제정구장 3층)에서 일할 정규직 행정직원 8급 상당 1명을 모집해요. 고졸 이상이면 거주지·성별 제한 없이(만 65세 미만, 2종 보통 이상 운전면허) 지원할 수 있고 체육행정·지도 2년 이상, 체육 전공, 도내 공공기관·중소기업 2년 이상 경력 등에 가점이 있어요. 2027.1.5(화) 17시까지 방문·우편(평일 09~17시, 주말·공휴일 제외) 접수하고 서류발표 1.6·면접 1.7·최종발표 1.8·근무 1.11 순으로 진행돼요.',
      meta:['접수 12.22 ~ 2027.1.5(화) 17:00 · 1명','정규직 8급 상당 · 주 5일 · 2종 보통 필수','방문·우편 · 문의 070-4285-5030']
    },
    {
      id:'jo16', cat:'hire', emoji:'💬', org:'안성시청소년상담복지센터',
      title:'안성시청소년상담복지센터 팀원(계약직) 모집 — 위기예방지원사업 1명',
      url:'https://www.anseong.go.kr/portal/bbs/view.do?bIdx=203936&mId=0501010000&ptIdx=16',
      end:'2027-01-07T10:00:00+09:00',
      desc:'위기예방지원사업 전반과 예산·회계 행정, 개인상담·프로그램 운영을 맡을 계약직 팀원 1명을 재공고로 모집해요. 근무기간은 2027.1.18~2028.1.17(평가 후 연장 가능)이고, 만 60세 미만으로서 관련 자격증(청소년상담사 3급+·청소년지도사 2급+·사회복지사 1급+·상담심리사 2급+ 등), 상담·지도 실무경력 1년 이상, 관련 대학원 3학기 재학 이상 중 하나를 충족해야 해요. 2027.1.7(목) 10시까지 방문·우편(안성맞춤공감센터 4층)이나 이메일(beul1535@an1318.or.kr)로 내고 반드시 전화로 접수 확인을 해야 해요.',
      meta:['접수 12.24 ~ 2027.1.7(목) 10:00 · 1명','계약직(1년·연장 가능) · 근무시작 1.18(월)','문의 031-676-1318 (내선 202)']
    },
    {
      id:'jo17', cat:'support', emoji:'🧭', org:'한경국립대 대학일자리플러스센터',
      title:'취업실패 원인진단 컨설팅 ‘Career Restart’ — 지역청년 18명·2027.1.8까지',
      url:'https://www.hknu.ac.kr/bbs/kor/597/100997/artclView.do',
      end:'2027-01-08T23:59:00+09:00',
      desc:'서류·면접 탈락을 반복해 고민하는 졸업생과 지역청년을 위해 한경국립대 취업지원센터(대학일자리플러스센터)가 여는 1:1 컨설팅이에요. 전직 대기업 인사담당자 멘토가 온라인(Zoom)으로 1인당 2회, 총 90분 동안 ① 취업실패 원인진단(30분) → ② 개인별 보완 과제 → ③ 보완계획 수립(60분) 순으로 봐요. 대상은 구직활동 경험이 있는 본교 졸업생·졸업예정자와 지역청년 18명으로, 본교 졸업생을 우선 선발하고 남는 인원은 지역청년으로 채워요. 참가비는 무료이고 2027.1.8(금)까지 ① 고용24 졸업생특화프로그램 참여 신청 ② 구글폼 신청(form.naver.com/response/4EbUQ5jY76B) ③ 참가신청서 제출을 모두 마쳐야 신청이 인정돼요. 운영은 1.13~1.31, 문의는 031-8046-4137.',
      meta:['접수 12.24 ~ 2027.1.8(금) · 본교생 우선 후 지역청년 18명','운영 1.13 ~ 1.31 · Zoom 1:1 2회(90분) · 무료','고용24 신청 필수 · 문의 031-8046-4137']
    },
    {
      id:'jo11', cat:'policy', emoji:'📷', org:'안성시 일자리센터',
      title:'청년맞춤 이력서 사진촬영 비용 지원 — 연 1회 최대 2만 5천 원',
      url:'https://www.anseong.go.kr/findjob/contents.do?mId=0207000000',
      end:'2026-12-31T23:59:00+09:00',
      desc:'안성시에 사는 만 19~39세 청년 구직자와 관내 학교 재(휴)학생이 관내 사진관에서 이력서 사진을 찍으면 연 1회 최대 2만 5천 원을 실비로 돌려받아요. 2026.1.1 이후 촬영분부터 되고 다른 시·군 사진관에서 찍은 건 안 돼요. 사진을 찍은 뒤 신청서와 결제 영수증을 담당자 메일로 내면 다음 달 15일경 본인 계좌로 들어오고, 예산이 떨어지면 끝나요.',
      meta:['2026.1 ~ 12월 · 예산 소진 시 종료','관내 사진관 촬영분만 · 익월 15일경 지급','문의 031-686-1754']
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
      desc:'시청·읍면동 기간제근로자, 공무직, 지방임기제공무원 공고가 올라오는 곳이에요. 2027년 기간제 채용이 읍면동별로 잇따라 올라오는 중이라, 12.30 공도읍 주요도로변 무단투기 쓰레기 수거(8명, ~1.6, 031-678-3294)와 12.29 안성3동 주요도로변 무단투기 쓰레기 수거(4명, ~1.5, 031-678-4047), 12.28 보개면·서운면 수거처럼 접수기간이 1주일 안팎으로 짧은 공고가 많아요. 들어가서 마감일부터 확인하세요.',
      meta:['기간제·공무직·임기제','2027년 읍면동 기간제 공고 수시 등록']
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
      : listEmpty('<div class="empty"><svg class="ic" aria-hidden="true"><use href="#i-brief"/></svg>' +
        (jobFilter === '전체' ? '아직 글이 없어요.' : '"' + esc(jobFilter) + '" 글은 아직 없어요.') +
        '<br />첫 글을 남겨보세요.</div>');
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

  function openComposeJob (edit) {
    const isEdit = !!(edit && edit.id);
    let type = isEdit ? (edit.type || '구인') : (jobFilter === '구직' ? '구직' : '구인');
    const startRegion = isEdit ? (edit.region || myRegion()) : myRegion();
    openSheet({
      title: isEdit ? '구인/구직 글 수정' : '구인/구직 글쓰기',
      sub: isEdit ? '내용과 조건을 고칠 수 있어요' : '동네 이웃에게 알바·직원 소식을 전해요',
      body:
        '<div class="form-field"><span class="form-label">구분</span><div class="pick-chips" data-pick="job-type">' +
          JOB_TYPES.map((t) => '<button type="button" class="pick' + (t === type ? ' is-on' : '') + '" data-val="' + t + '">' +
            (t === '구인' ? '구인 (알바·직원)' : '구직 (일 찾아요)') + '</button>').join('') +
        '</div></div>' +
        '<div class="form-field"><label class="form-label" for="jb-title">제목</label>' +
          '<input class="input" id="jb-title" type="text" maxlength="40" placeholder="예) 공도읍 카페 주말 알바 구합니다" value="' + (isEdit ? esc(edit.title) : '') + '" /></div>' +
        '<div class="form-field"><label class="form-label" for="jb-region">동네</label>' +
          '<select class="select" id="jb-region">' +
            REGIONS.map((r) => '<option value="' + esc(r) + '"' + (r === startRegion ? ' selected' : '') + '>' + esc(r) + '</option>').join('') +
          '</select></div>' +
        '<div class="job-form-row">' +
          '<div class="form-field"><label class="form-label" for="jb-pay">시급/급여</label>' +
            '<input class="input" id="jb-pay" type="text" maxlength="20" placeholder="예) 시급 12,000원" value="' + (isEdit ? esc(edit.pay) : '') + '" /></div>' +
          '<div class="form-field"><label class="form-label" for="jb-time">근무시간</label>' +
            '<input class="input" id="jb-time" type="text" maxlength="24" placeholder="예) 토·일 10:00~16:00" value="' + (isEdit ? esc(edit.time) : '') + '" /></div>' +
        '</div>' +
        '<div class="form-field"><label class="form-label" for="jb-body">상세 내용</label>' +
          '<textarea class="textarea" id="jb-body" maxlength="300" placeholder="하는 일, 조건, 연락 방법을 적어주세요."></textarea>' +
          '<span class="count" id="jb-count">0/300</span></div>' +
        '<p class="sheet-note"><svg class="ic" aria-hidden="true"><use href="#i-users"/></svg>일자리 탭에 바로 올라가요.</p>' +
        '<button class="btn btn-primary btn-lg" type="button" id="jb-submit">' + (isEdit ? '수정 완료' : '올리기') + '</button>',
      onMount: (wrap) => {
        const title = $('#jb-title');
        const body = $('#jb-body');
        const cnt = $('#jb-count');
        if (isEdit) { body.value = edit.body || ''; cnt.textContent = body.value.length + '/300'; }
        setTimeout(() => title.focus(), 260);
        body.addEventListener('input', () => { cnt.textContent = body.value.length + '/300'; });
        wrap.querySelectorAll('[data-pick="job-type"] .pick').forEach((b) => b.addEventListener('click', () => {
          wrap.querySelectorAll('[data-pick="job-type"] .pick').forEach((x) => x.classList.remove('is-on'));
          b.classList.add('is-on');
          type = b.dataset.val;
        }));
        $('#jb-submit').addEventListener('click', async () => {
          const t = title.value.trim();
          const txt = body.value.trim();
          if (t.length < 4) { toast('제목을 조금만 더 적어주세요'); title.focus(); return; }
          if (txt.length < 5) { toast('상세 내용을 조금만 더 적어주세요'); body.focus(); return; }
          const btn = $('#jb-submit');
          btn.disabled = true;

          if (isEdit) {
            btn.textContent = '저장 중…';
            const data = await updatePost(edit.id, {
              tag: type, title: t, region: $('#jb-region').value,
              highlight: $('#jb-pay').value.trim(), body: txt,
              meta: { time: $('#jb-time').value.trim() }
            });
            if (!data) { btn.disabled = false; btn.textContent = '수정 완료'; return; }
            applyPostRow(data);
            closeOverlay();
            switchTab('jobs');
            setJobFilter('전체');
            toast('글을 수정했어요');
            scheduleSync(1200);
            return;
          }

          btn.textContent = '올리는 중…';
          const data = await insertPost({
            id: newId(), board: 'job', tag: type, title: t, region: $('#jb-region').value,
            highlight: $('#jb-pay').value.trim(), body: txt,
            author_name: me(), author_region: myRegion(), client_id: clientId(),
            meta: { time: $('#jb-time').value.trim() }
          });
          if (!data) { btn.disabled = false; btn.textContent = '올리기'; return; }
          state.jobs.unshift(rowToPost(data));
          lastSig = '';
          closeOverlay();
          switchTab('jobs');
          setJobFilter('전체');
          window.scrollTo(0, 0);
          toast(type + ' 글을 올렸어요 — 다른 청년 폰에도 보여요');
          scheduleSync(1500);
        });
      }
    });
  }

  function rerenderPost (id) {
    const p = findPost(id);
    const el = $('[data-post="' + id + '"]');
    if (!p || !el) return;
    el.outerHTML = postCardHTML(p);
    updateFab();
  }

  /* 한 글을 지금 탭에 맞는 카드 모양으로 그린다 (댓글 펼침·수정 뒤 다시 그리기 공통) */
  function postCardHTML (p) {
    if (p.kind === 'job') return jobCard(p);
    if (isPlacePost(p)) return placeCard(p);
    if (isFoodPost(p)) return promoCard(p, '맛집');
    if (p.kind === 'thread') return threadCard(p);
    return promoCard(p);
  }

  /* 서버가 돌려준 글 한 줄을 화면 상태에 반영한다 (수정·재검증 공통) */
  function applyPostRow (row) {
    const p = rowToPost(row);
    const list = p.kind === 'thread' ? state.threads : p.kind === 'job' ? state.jobs : state.promos;
    const i = list.map((x) => x.id).indexOf(p.id);
    if (i >= 0) list[i] = p; else list.unshift(p);
    lastSig = '';
    return p;
  }

  /* 내 글을 보드에 맞는 글쓰기 시트로 다시 열어 고치기 */
  function openEditPost (id) {
    const p = findPost(id);
    if (!p || !p.mine) return;
    if (p.localSource) openComposeLocal(p);
    else if (p.kind === 'job') openComposeJob(p);
    else if (p.kind === 'promo') openComposePromo(p.type, p);
    else openComposeThread(p);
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
      id:'n-ben-16', cat:'benefit', emoji:'🏠', org:'경기도 · 경기도기숙사',
      title:'2027년 경기도기숙사 상반기 입사생 모집 — 청년 16명·1.4~1.13 접수',
      url:'https://www.gg.go.kr/bbs/boardView.do?bIdx=280666535&bcIdx=529&bsIdx=570&menuId=1590',
      end:'2027-01-13T17:00:00+09:00',
      desc:'수원시 권선구 서둔동 경기도기숙사에서 2027년 상반기 정기 입사생 84명(청년 16·대학생 68)을 뽑아요. 공고일(12.9) 기준 경기도에 주민등록을 두고 1년 이상 계속 거주했거나 합산 10년 이상 거주한 15~39세 청년이면 신청할 수 있어요. 3인실·1인실 96개실, 정원 278명 규모로 월 입사비는 20만~25만 원이고 조식·석식이 기본 제공돼요. 청년은 2027.1.4(월) 9시~1.13(수) 17시까지 경기도기숙사 홈페이지(ggdorm.or.kr)에서 신청하고 소득평가·독립계획서·면접으로 선발해요. 대학생은 1.25~2.3 접수, 최종 합격자는 2.16 발표, 입사는 2.27부터예요.',
      meta:['청년 접수 2027.1.4(월) 9:00 ~ 1.13(수) 17:00 · 16명','대학생 1.25 ~ 2.3 · 68명 · 수원 서둔동','15~39세 · 경기 1년 이상 거주 · 월 20~25만원']
    },
    {
      id:'n-ben-17', cat:'benefit', emoji:'📼', org:'안성미디어센터',
      title:'2027년 1월 아날로그-디지털 변환 신청 — 비디오테이프 3개·1.1~1.5 선착순',
      url:'https://www.asmedia.or.kr/trans/list',
      end:'2027-01-05T18:00:00+09:00',
      desc:'안성미디어센터가 집에 있는 비디오테이프(VHS 16mm·8mm·6mm)를 디지털 파일로 바꿔 줘요. 안성 시민이면 신청할 수 있고 매달 5명 선착순으로 받아요. 2027.1.1(금) 10시~1.5(화) 18시 안성미디어센터 홈페이지에서 회원가입·로그인 후 ‘미디어 활동 지원 → 아날로그-디지털 변환’으로 신청하면 1.6 이후 개별 연락해요. 1인당 테이프 3개까지 변환하고 비용은 테이프 1개당 1,000원이며, 참여는 연 1회로 제한돼요. 변환한 파일을 담을 USB(64GB 이상 권장)와 신분증을 가지고 센터(안성맞춤아트홀 주민편의동 2층)에 방문하면 돼요.',
      meta:['신청 2027.1.1(금) 10:00 ~ 1.5(화) 18:00 · 5명 선착순','테이프 1인 3개까지 · 개당 1,000원 · 연 1회','문의 031-671-9830 · asmedia.or.kr']
    },
    {
      id:'n-ben-14', cat:'benefit', emoji:'🙋', org:'안성시청소년수련관',
      title:'2027년 안성시청소년참여위원회 위원 모집 — 13~24세·2027.1.4까지',
      url:'https://www.asyc.or.kr/sub/program/apply/245',
      end:'2027-01-04T23:59:00+09:00',
      desc:'안성시에 살거나 관내 학교에 다니는 13~24세 청소년 가운데 사회참여활동에 관심 있는 20명을 2027년 안성시청소년참여위원회 위원으로 모집해요. 2027년 1월부터 12월까지 한 해 동안 활동하고, 2027.1.9(토) 13:30~15:00에 모집 관련 일정이 잡혀 있어요. 수련관 홈페이지가 아니라 구글 폼(forms.gle/LRbVsMWt3isGpTJt9)으로 신청해야 하고 청소년운영위원회와는 중복 신청할 수 없어요. 문의는 활동팀 070-8698-0467.',
      meta:['접수 12.3 ~ 2027.1.4(월) · 13~24세 20명','구글 폼 신청 · 활동 2027.1~12','문의 070-8698-0467 · 운영위원회 중복 불가']
    },
    {
      id:'n-ben-15', cat:'benefit', emoji:'🏛️', org:'안성시청소년수련관',
      title:'2027년 4기 청소년운영위원회 ‘아리아리’ 모집 — 9~24세·2027.1.1까지',
      url:'https://www.asyc.or.kr/sub/program/apply/244',
      end:'2027-01-01T00:00:00+09:00',
      desc:'안성시에 살거나 관내 학교에 다니는 9~24세 청소년을 대상으로 안성시청소년수련관 청소년운영위원회 4기 ‘아리아리’를 모집해요. 2027.1.23(토)부터 2028.1.31까지 활동하고 매월 넷째 주 토요일 정기회의에 꼭 참석해야 해요. 수련관 시설·프로그램 모니터링, 분과 활동, 기관장 간담회 같은 활동을 하고 봉사시간과 역량강화 워크숍을 받아요. 수련관 홈페이지(회원가입 필요)에서 2027.1.1까지 신청하고, 서류 발표 1.6·면접 1.9·최종 발표 1.12·첫 정기회의 1.23 순으로 진행돼요. 청소년참여위원회와 중복 신청은 안 돼요.',
      meta:['접수 12.4 ~ 2027.1.1 · 9~24세','활동 2027.1.23 ~ 2028.1.31 · 매월 넷째주 토요일','문의 070-8698-0468 · 봉사시간 부여']
    },
    {
      id:'n-event-6', cat:'event', emoji:'🎆', org:'안성문화원 · 안성시',
      title:'2026 안성맞춤 해넘이 행사 <소원을 품은 밤> — 12.31 21:30 불꽃쇼·카운트다운',
      url:'https://www.anseong.go.kr/portal/bbs/view.do?bIdx=203850&mId=0501010000&ptIdx=16',
      end:'2026-12-31T23:59:00+09:00',
      desc:'12.31(목) 21:30부터 안성맞춤아트홀 야외무대에서 안성문화원이 여는 해넘이 행사 ‘소원을 품은 밤, 화면 너머 울리는 새해’가 열려요. 새해맞이 카운트다운과 불꽃쇼, 새해 소원지 작성, 문화예술 공연이 준비돼 있고 안성시가 후원해요. 문의는 031-673-2625.',
      meta:['2026.12.31(목) 21:30 ~ 자정','안성맞춤아트홀 야외무대 · 주최 안성문화원','불꽃쇼·카운트다운·소원지·공연 · 031-673-2625']
    },
    {
      id:'n-edu-11', cat:'edu', emoji:'🎶', org:'양성작은도서관',
      title:'양성작은도서관 2027년 1월 프로그램·동아리 모집 — 1.5부터 접수',
      url:'https://www.anseong.go.kr/portal/bbs/view.do?bIdx=203859&mId=0501010000&ptIdx=16',
      end:'2027-01-22T23:59:00+09:00',
      desc:'양성작은도서관이 1월에 여는 성인 프로그램과 동아리 참여자를 모집해요. 도서관 음악교실 칼림바(1.6~1.27 매주 수 14~15시, 성인 8명, 악기 무료 대여), 종이꽃공예 데이지 플라워컵(1.16 토 14~16시, 재료비 2만 원), 새해 소망 캘리그라피 작품·감성 소품 만들기(1.21 목·1.22 금 10~12시, 재료비 각 1만 원)가 있고, 독서동아리 ‘두목회’(1.14~3.25 격주 목 10~12시)와 영어회화동아리 ‘영어한마디’(1.6~2.24 매주 수 16~17시로 일정 변경)도 뽑아요. 1.5(화)부터 방문·전화(031-678-0721)·도서관 홈페이지로 신청해요.',
      meta:['접수 2027.1.5(화)부터 · 성인','칼림바 1.6~1.27 · 플라워컵 1.16 · 캘리그라피 1.21·22','문의 031-678-0721 · 양성작은도서관']
    },
    {
      id:'n-edu-13', cat:'edu', emoji:'🤖', org:'안성시 · 중앙대 다빈치 앵커사업단',
      title:'중앙대 다빈치캠퍼스 무료 AI 특강 3강좌 — 바이브코딩·웹 게임·3D 모델링 (1.5~1.10 접수)',
      url:'https://www.anseong.go.kr/edu/portal/edu/eduLctre/selectEduLctreWebList.do?mId=1400000000',
      end:'2027-01-05T00:00:00+09:00',
      desc:'안성시와 중앙대 다빈치 앵커사업단이 대덕면 다빈치캠퍼스에서 무료로 여는 겨울 AI·3D 실습 강좌 3개를 안성배움e에서 선착순 15명씩 모집해요. ① 아이디어에서 플레이까지: AI 바이브코딩으로 웹 게임 만들기(기초)는 1.6(수)~1.22(금) 매주 수·금 18:30~21:30 6회 18시간, 1.5까지 접수(5/15). ② 집밥앱: 바이브코딩으로 만드는 나만의 생활앱은 1.9(토)~1.30(토) 매주 토 14~17시 4회 12시간, 1.9까지 접수(9/15). ③ 3D 배경 모델링 수업(기초)은 1.3(일)~1.31(일) 매주 일 13~17시(1.23 토 추가) 6회 24시간, 1.10까지 접수(5/15). 수강료는 모두 무료이고 강의실은 추후 안내돼요. 문의는 031-670-3058.',
      meta:['접수 12.28 ~ ①1.5 ②1.9 ③1.10 · 강좌당 15명 선착순','중앙대 다빈치캠퍼스(대덕면) · 3강좌 모두 무료','문의 031-670-3058 · 안성배움e 신청']
    },
    {
      id:'n-ben-11', cat:'benefit', emoji:'🏦', org:'경기도 · 하나은행',
      title:'경기청년 기회사다리금융 — 마이너스통장 300만 원 + 우대예금',
      url:'https://gg24.gg.go.kr/svcreqst/selectSvcReqst.do?svc_seq=854',
      end:'2026-12-31T23:59:00+09:00',
      desc:'경기도에 주민등록을 두고 1년 이상 계속 살고 있는 만 25~39세 청년이면 소득·직업과 상관없이 신청해 볼 수 있는 정책금융이에요. 마이너스통장 300만 원(1년 뒤 조건을 채우면 500만 원)과 수시입출식 우대예금 500만 원을 한 계좌에서 써요. 대출금리는 2026.12.15 기준 연 4.672%(기준금리 3.74%+가산 0.932%), 예금 우대금리는 11.26 기준 연 2.45%이고 한도의 10%(30만 원)는 이자 변제용으로 묶여 실제로는 270만 원까지 인출돼요. 받은 돈이 아니라 갚아야 하는 대출이라 소득·신용과 상관없이 신청해도 하나은행 심사를 통과해야 하고, 신청은 경기민원24에서 먼저 하고 적격 통지를 받은 뒤 하나은행 앱에서 마무리해요. 공급 한도가 소진되면 마감돼요.',
      meta:['만 25~39세 · 경기 1년 이상 거주','대출 연 4.672%(12.15) · 예금 2.45%','경기민원24 신청 → 하나은행 심사 · 한도 소진 시까지']
    },
    {
      id:'n-ben-12', cat:'benefit', emoji:'🎓', org:'농림축산식품부 · 안성시농업기술센터',
      title:'2027년 1학기 농식품부 청년창업농장학금 모집 — 2027.1.5까지',
      url:'https://www.anseong.go.kr/farm/bbs/view.do?bIdx=203258&mId=0404010000&ptIdx=16',
      end:'2027-01-05T18:00:00+09:00',
      desc:'농식품산업 분야 우수 인재를 키우려고 농림축산식품부와 한국농어촌희망재단이 대학생에게 주는 장학금이에요. 신청은 2026.12.1(화)부터 2027.1.5(화)까지 한국농어촌희망재단 홈페이지(rhof.or.kr)나 스마트폰으로 하고, 지원 대상과 금액 같은 세부 내용은 안성시농업기술센터 공지에 붙은 안내문·포스터에서 확인할 수 있어요.',
      meta:['신청 2026.12.1 ~ 2027.1.5(화)','농식품산업 분야 대학생 · rhof.or.kr','문의 02-6958-9475']
    },
    {
      id:'n-edu-8', cat:'edu', emoji:'🏫', org:'안성시 평생학습관 · 안성배움e',
      title:'2027년 제1기 평생학습관 추가접수 — 미달 강좌 12.28~12.30',
      url:'https://www.anseong.go.kr/edu/main.do',
      end:'2026-12-30T18:00:00+09:00',
      desc:'2027.1.11(월)부터 4.30(금)까지 16주 동안 열리는 평생학습관 1기 강좌 80개 가운데 일반접수에서 자리가 남은 강좌를 12.28(월) 9시부터 12.30(수) 18시까지 추가접수해요. 12.30 13시 기준 51개 강좌가 아직 접수중이고 ITQ엑셀·떡제조기능사·바리스타 2급·목공예·댄스스포츠·캘리그라피·제과제빵기능사·영어회화(공도도서관) 등이 있어요. 19세 이상 안성 시민이면 신청할 수 있고 추가접수 기간에는 관외 거주자도, 한 사람이 여러 강좌도 신청할 수 있어요. 정원이 넘으면 12.31(목) 10시 추첨으로 뽑고, 수강료는 16주 48,000원·12주 36,000원이고 문해교육은 무료예요.',
      meta:['추가접수 12.28(월) 9:00 ~ 12.30(수) 18:00 · 오늘 마감','일반접수 미달 강좌만 · 12.31 10시 추첨','교육 2027.1.11 ~ 4.30 · 정규강좌 031-678-5381']
    },
    {
      id:'n-edu-9', cat:'edu', emoji:'🌿', org:'안성환경교육센터',
      title:'2027년 안성환경교육센터 겨울환경학교 참가자 모집 — 1.1 선착순',
      url:'https://www.anseong.go.kr/deptPortal/ecoedu/bbs/view.do?bIdx=203647&mId=0104010000&ptIdx=889',
      desc:'2027.1.14(목)~1.23(토) 보개면 안성환경교육센터에서 열리는 겨울환경학교 참가자를 모집해요. 에코액션(XR)존, 비건요리, 양말목 새활용, 버드피더 만들기 등 체험 프로그램이 준비돼 있고 유아부터 성인까지 누구나 참여할 수 있어요. 2027.1.1(금)부터 안성배움e에서 선착순으로 신청받아요.',
      meta:['2027.1.1(금)부터 안성배움e 선착순','운영 2027.1.14 ~ 1.23 · 유아~성인','문의 031-678-2666, 5375']
    },
    {
      id:'n-edu-10', cat:'edu', emoji:'🎥', org:'안성미디어센터',
      title:'2027년 1월 안성미디어센터 미디어교육 4강좌 — 12.22 10시부터 선착순',
      url:'https://www.asmedia.or.kr/app/edu/list',
      end:'2027-01-11T12:00:00+09:00',
      desc:'안성미디어센터가 1월에 여는 시민미디어강좌 4개를 12.22(화) 10시부터 선착순으로 모집해요. 고등학생 이상이면 누구나 들을 수 있고 정원은 강좌당 12~15명이에요. 스피치(정원 12명, 1.11까지 10,000원), 스마트폰 유튜브 영상 제작(15명, 1.12까지 15,000원), 3월 GTQ 대비 포토샵 실전반(15명, 1.14까지 25,000원), 원데이 코딩없이 작은 앱 만들기(15명, 1.21까지 5,000원)가 있어요. 강좌별 마감일이 다르니 안성미디어센터 홈페이지에서 확인하세요.',
      meta:['접수 12.22(화) 10:00 ~ 강좌별 1.11~1.21 12:00','고등학생 이상 · 선착순 12~15명 · 5,000~25,000원','안성맞춤아트홀 주민편의동 2층 · 031-671-9830']
    },
    {
      id:'n-show-4', cat:'show', emoji:'🎻', org:'안성맞춤아트홀',
      title:'2027 신년음악회 <이 무지치 내한공연> — 1.15(금) 19:30',
      url:'https://www.anseong.go.kr/arthall/concert/view.do?idx=3909&mId=0202010100',
      end:'2027-01-15T19:30:00+09:00',
      desc:'2027.1.15(금) 19:30 안성맞춤아트홀 대공연장에서 75년 전통의 이탈리아 실내악단 이 무지치(I Musici)가 신년음악회로 열려요. 바이올리니스트 김연아가 협연하고 R석 40,000원·S석 30,000원·A석 20,000원이에요. 안성시민·안성온시민 15%, 초중고 학생 10,000원, 청년할인(2007~2008년생) 50%, 양띠 20%, 송년음악회 티켓 소지자 20%, 문화누리·예술인패스 50% 할인이 있어요. 조기예매 30% 할인은 12.19(토)에 끝났고 예매는 아트홀 홈페이지와 NOL티켓에서 해요.',
      meta:['2027.1.15(금) 19:30 · 대공연장','R 40,000 · S 30,000 · A 20,000원','문의 031-660-0666 · 초등학생 이상']
    },
    {
      id:'n-ben-8', cat:'benefit', emoji:'💳', org:'안성시 일자리경제과',
      title:'안성사랑카드 12월 인센티브 10% 상향 — 누적 100만 원 충전하면 3,000명 추첨',
      url:'https://www.anseong.go.kr/portal/bbs/view.do?mId=0501010000&bIdx=203165&ptIdx=16',
      end:'2026-12-31T23:59:00+09:00',
      desc:'12월 한 달 안성사랑카드 충전 인센티브가 8%에서 10%로 올라요. 월 충전한도는 200만 원이고, 한도를 다 채우면 1인당 20만 원까지 받아요. 12월에 누적 100만 원 이상 충전하면 별도 응모 없이 자동으로 추첨에 들어가 3,000명에게 1월 중 추가 인센티브 1만 원을 더 줘요. 당첨자는 1월 셋째 주에 경기지역화폐 앱과 안성시청 홈페이지에 공개되고, 착한가격업소에서 결제하면 5% 캐시백(월 5만 원)도 함께 받아요. 인센티브·캐시백 유효기간은 지급일부터 3개월이고, 예산이 소진되면 조기 종료돼요.',
      meta:['12월 한 달 · 충전한도 200만 원 · 1인 최대 20만 원','누적 100만 원 이상 충전 시 3,000명 추첨 · +1만 원','문의 031-678-2435 · 일자리경제과']
    },
    {
      id:'n-event-5', cat:'event', emoji:'🖼️', org:'안성시 문화관광과',
      title:'2027년 작은미술관(결·시옷갤러리) 전시신청 공모 — 1.12~1.21',
      url:'https://www.anseong.go.kr/portal/saeol/gosiView.do?mId=0501040000&notAncmtMgtNo=75732',
      end:'2027-01-21T17:00:00+09:00',
      desc:'안성시가 작은미술관(결갤러리·시옷갤러리)에서 2027년에 전시할 작가와 단체를 모집해요. 공고일 기준 안성시 거주자, 지역대학 재학생, 지역 내 직장인과 단체면 신청할 수 있고 선정되면 전시 기간 갤러리 공간을 무료로 대관하고 전시 홍보도 지원받아요. 접수는 2027.1.12(화)~1.21(목) 17시까지로, 평일 9~17시(점심 12~13시 제외) 안성맞춤아트홀 주민편의동 3층 문화관광과를 방문하거나 이메일(jooyeon03@korea.kr)로 신청서를 내면 돼요.',
      meta:['접수 2027.1.12 ~ 1.21(목) 17:00','안성시 거주자·지역대학 재학생·직장인·단체','방문·이메일 jooyeon03@korea.kr · 문의 문화관광과']
    },
    {
      id:'n-ben-10', cat:'benefit', emoji:'🎨', org:'안성시 문화관광과',
      title:'안성 관광굿즈 판매 활성화 지원사업 — 참여업체 상시 모집',
      url:'https://www.anseong.go.kr/portal/bbs/view.do?bIdx=203349&mId=0501010000&ptIdx=16',
      desc:'안성의 특색을 담은 문구·잡화·생활소품·공예품을 파는 관내 사업자를 12.3부터 상시 모집해요. 음식점·카페처럼 기존 매장에서 굿즈를 같이 파는 경우도 되고, 이미 만들고 있는 상품도 신청할 수 있어요. 관내 오프라인 판매처 1곳이 있으면 되고 식품류는 빠져요. 시가 홈페이지·SNS·관광홍보물로 상품과 매장을 알려주고 바우덕이축제 등 행사 연계도 협의해요. 제작비 지원은 없고, 신청은 이메일(jmz223@korea.kr)이나 방문(12.14부터 아트홀 주민편의동 3층)으로 해요.',
      meta:['2026.12.3(목)부터 상시 접수','안성시 소재 사업자 · 오프라인 판매처 1곳 이상','문의 031-678-2496 · 공고 제2026-3219호']
    },
    {
      id:'n-edu-1', cat:'edu', emoji:'🎓', org:'안성시 평생학습', title:'안성 배움e — 평생학습 포털',
      url:'https://www.anseong.go.kr/edu/main.do',
      desc:'평생학습관을 비롯해 청년톡톡·주민자치센터·도서관까지 안성의 교육기관 강좌를 한 곳에서 찾아볼 수 있어요. 무료·유료, 접수중·접수예정으로 걸러 보기 편해요.',
      meta:['온라인 콘텐츠·온라인강좌 운영','문의 031-678-6844']
    },
    {
      id:'n-edu-2', cat:'edu', emoji:'📝', org:'안성 배움e', title:'수강신청 — 지금 접수중인 강좌',
      url:'https://www.anseong.go.kr/edu/portal/edu/eduLctre/selectEduLctreWebList.do?mId=1400000000',
      desc:'기관별 접수 상태를 바로 확인하고 신청할 수 있어요. 12월 30일 기준으로는 평생학습관 1기 추가접수 51개 강좌(12.28 9시~12.30 18시)가 오늘 마감이고, 중앙대 다빈치 앵커사업단의 무료 AI·3D 강좌 3개(바이브코딩 집밥앱·AI 웹 게임·3D 배경 모델링, 접수 ~1.5·1.9·1.10)가 접수중이에요. 보개면 겨울환경학교 XR 에코액션존 체험(1.1~1.22)은 접수예정이에요.',
      meta:['기관별 접수중·접수예정 확인','정규강좌 문의 031-678-5381']
    },
    {
      id:'n-ben-5', cat:'benefit', emoji:'🎨', org:'청년톡톡', title:'청년톡톡 프로그램 신청',
      url:'https://www.anseong.go.kr/youth/talkProgram/list.do?mId=0502000000',
      desc:'청년튜터·원데이·다회차 프로그램을 모아 둔 신청 페이지예요. 지금 접수중인 클래스와 지난 프로그램, 월별 모집 일정을 함께 볼 수 있어요. 12월 크리스마스 클래스는 접수가 끝났으니 새로 열리는 프로그램을 여기서 확인하세요.',
      meta:['매달 초 새 프로그램 모집','문의 031-678-6848']
    },
    {
      id:'n-ben-4', cat:'benefit', emoji:'☕', org:'청년톡톡', title:'청년문화공간 청년톡톡 — 공간·상담',
      url:'https://www.anseong.go.kr/youth/contents.do?mId=0501000000',
      desc:'평일 10~21시, 토요일 10~18시(공휴일 휴관). 프로그램실·공유주방·독서방 대관과 “별걸 다 들어주는 청년상담센터”를 함께 운영해요.',
      meta:['문의 031-678-6848','대관·상담 함께 운영']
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
      id:'n-ben-6', cat:'benefit', emoji:'🤝', org:'안성청년포털', title:'청년 동아리 활동지원 “끼리끼리”',
      url:'https://www.anseong.go.kr/youth/contents.do?mId=0401000000',
      desc:'관심사가 같은 청년들이 모인 동아리에 활동비를 지원하는 사업이에요. 모집 공고와 동아리 활동일지가 이 게시판에 올라와요.',
      meta:['모집 공고·활동일지 게시판']
    },
    {
      id:'n-ben-7', cat:'benefit', emoji:'📢', org:'안성청년포털', title:'안성시 청년소식 게시판',
      url:'https://www.anseong.go.kr/youth/bbs/list.do?ptIdx=433&mId=0403000000',
      desc:'청년정책·행사·모집 공고가 새로 올라오는 게시판이에요. 마감이 있는 소식은 여기서 먼저 확인하세요.',
      meta:['새 공고 확인용']
    },
    {
      id:'n-media-1', cat:'benefit', emoji:'🎬', org:'안성미디어센터',
      title:'안성미디어센터 — 미디어교육·장비·상영',
      url:'https://www.asmedia.or.kr/contents/756',
      desc:'안성맞춤아트홀 주민편의동 2층에 있는 시민 미디어 공간이에요. AI·영상·라디오 미디어교육과 체험, 장비·공간 대여, 정기 상영을 함께 운영해요. 회원가입은 무료이고, 연회비 1만 원 정회원이면 장비를 빌리고 대관료 50% 감면도 받아요.',
      meta:['화~금 09~21시 · 토·일 09~16시','월요일·공휴일 휴관 · 031-671-9830']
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
    renderLocal();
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

  /* ────────────────────────── 6-b. 홍보 사진 ──────────────────────────
     폰에서 찍은 고화질 사진도 빠르게 올라가도록 canvas 로 줄여서 올린다.
     Storage(promo-images 버킷)에 올린 공개 URL 을 posts.image_url 에 저장하고,
     Storage 가 막힌 환경에서는 아주 작은 data URL 로 대신 저장한다. */
  const PHOTO_MAX_SIDE = 900;             // 긴 변 최대 900px
  const PHOTO_TARGET_BYTES = 200 * 1024;  // 목표 200KB (data URL 로도 저장될 수 있는 크기)
  const PHOTO_INLINE_MAX = 290000;        // posts.image_url 길이 상한(300000자) 안쪽

  function photoToCanvas (img, scale) {
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';               // 투명 PNG 도 흰 배경으로 눌러 JPEG 로 만든다
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return canvas;
  }
  function canvasJpeg (canvas, quality) {
    return new Promise((resolve) => {
      if (!canvas.toBlob) { resolve(null); return; }
      canvas.toBlob((b) => resolve(b), 'image/jpeg', quality);
    });
  }
  function blobToDataUrl (blob) {
    return new Promise((resolve) => {
      try {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result || ''));
        fr.onerror = () => resolve('');
        fr.readAsDataURL(blob);
      } catch (e) { resolve(''); }
    });
  }

  /* 파일 → { blob, preview, bytes }. 읽지 못하면 null */
  async function compressPhoto (file) {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error('decode'));
        im.src = objectUrl;
      });
      const long = Math.max(img.width, img.height) || 1;
      let scale = Math.min(1, PHOTO_MAX_SIDE / long);
      let canvas = photoToCanvas(img, scale);
      let quality = 0.75;
      let blob = await canvasJpeg(canvas, quality);
      let tries = 0;
      while (blob && blob.size > PHOTO_TARGET_BYTES && tries < 6) {
        tries++;
        if (quality > 0.5) quality -= 0.1;
        else { scale *= 0.85; canvas = photoToCanvas(img, scale); }
        blob = await canvasJpeg(canvas, quality);
      }
      if (!blob) return null;
      return { blob: blob, preview: URL.createObjectURL(blob), bytes: blob.size };
    } catch (e) {
      return null;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  /* Storage 업로드 → 공개 URL. Storage 가 막혀 있으면 data URL 로 대신한다 */
  async function uploadPromoPhoto (blob) {
    if (!blob) return '';
    if (initCloud()) {
      try {
        const path = clientId().replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) + '/' + newId() + '.jpg';
        const up = await CLOUD.client.storage.from('promo-images')
          .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
        if (up.error) throw up.error;
        const pub = CLOUD.client.storage.from('promo-images').getPublicUrl(path);
        const url = pub && pub.data && pub.data.publicUrl;
        if (url) return url;
      } catch (e) {}
    }
    const inline = await blobToDataUrl(blob);
    return (inline && inline.length <= PHOTO_INLINE_MAX) ? inline : '';
  }

  /* 사진 크게 보기 — 화면을 덮는 라이트박스. 사진이나 × 를 누르면 닫힌다 */
  function openPhoto (src, alt) {
    if (!src) return;
    const box = document.createElement('div');
    box.className = 'lb';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', alt || '사진 크게 보기');
    box.innerHTML =
      '<button class="lb-close" type="button" aria-label="닫기"><svg class="ic" aria-hidden="true"><use href="#i-close"/></svg></button>' +
      '<img class="lb-img" alt="' + esc(alt || '사진') + '" src="' + esc(src) + '" />';
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const close = () => {
      box.classList.remove('is-on');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => { if (box.parentNode) box.parentNode.removeChild(box); }, 200);
    };
    box.addEventListener('click', (e) => {
      if (e.target.closest('.lb-close') || e.target.classList.contains('lb-img') || e.target === box) close();
    });
    document.body.appendChild(box);
    requestAnimationFrame(() => box.classList.add('is-on'));
    document.addEventListener('keydown', onKey);
  }

  /* ────────────────────────── 7. 쓰기 시트 ────────────────────────── */
  function openComposeThread (edit) {
    const isEdit = !!(edit && edit.id);
    let tag = (isEdit && edit.tag) ? edit.tag : '일상';
    openSheet({
      title: isEdit ? '글 수정' : '글쓰기',
      sub: isEdit ? '내용과 태그를 고칠 수 있어요' : '안성 청년들과 가볍게 나눠요',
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
        '<div class="form-field"><span class="form-label">사진 (선택)</span>' +
          '<input class="photo-input" id="th-photo" type="file" accept="image/*" aria-label="사진 첨부" />' +
          '<label class="photo-add" id="th-photo-add" for="th-photo">📷 사진 1장 첨부 (선택)</label>' +
          '<div class="photo-prev" id="th-photo-prev" hidden>' +
            '<img id="th-photo-img" alt="첨부한 사진 미리보기" />' +
            '<span class="photo-meta" id="th-photo-meta"></span>' +
            '<button class="photo-del" type="button" id="th-photo-del" aria-label="사진 삭제"><svg class="ic" aria-hidden="true"><use href="#i-close"/></svg></button>' +
          '</div></div>' +
        '<p class="sheet-note"><svg class="ic" aria-hidden="true"><use href="#i-users"/></svg>' + esc(myRegion()) + ' 청년들에게 함께 보여요.</p>' +
        '<button class="btn btn-primary btn-lg" type="button" id="th-submit">' + (isEdit ? '수정 완료' : '올리기') + '</button>',
      onMount: (wrap) => {
        const ta = $('#th-text');
        const cnt = $('#th-count');
        if (isEdit) { ta.value = edit.text || ''; cnt.textContent = ta.value.length + '/300'; }
        setTimeout(() => ta.focus(), 260);
        ta.addEventListener('input', () => { cnt.textContent = ta.value.length + '/300'; });

        /* 사진 1장 — 바로 줄여서 올리고, 글에는 사진 주소만 저장한다 */
        let photo = null;
        let keptImage = isEdit ? (edit.image || '') : '';
        const photoInput = $('#th-photo');
        const photoAdd = $('#th-photo-add');
        const photoPrev = $('#th-photo-prev');
        const photoImg = $('#th-photo-img');
        const photoMeta = $('#th-photo-meta');
        const paintPhoto = () => {
          if (photo) {
            photoImg.src = photo.preview;
            photoMeta.textContent = Math.max(1, Math.round(photo.bytes / 1024)) + 'KB';
            photoPrev.hidden = false;
            photoAdd.hidden = true;
          } else if (keptImage) {
            photoImg.src = keptImage;
            photoMeta.textContent = '기존 사진';
            photoPrev.hidden = false;
            photoAdd.hidden = true;
          } else {
            photoPrev.hidden = true;
            photoAdd.hidden = false;
            photoImg.removeAttribute('src');
            photoMeta.textContent = '';
          }
        };
        paintPhoto();
        const dropPhoto = () => {
          if (photo && photo.preview) URL.revokeObjectURL(photo.preview);
          photo = null;
          keptImage = '';
          photoInput.value = '';
          paintPhoto();
        };
        photoInput.addEventListener('change', async () => {
          const f = photoInput.files && photoInput.files[0];
          if (!f) return;
          if (!/^image\//.test(f.type || '')) { toast('사진 파일만 첨부할 수 있어요'); photoInput.value = ''; return; }
          photoAdd.classList.add('is-busy');
          photoAdd.textContent = '사진 준비 중…';
          const res = await compressPhoto(f);
          photoAdd.classList.remove('is-busy');
          photoAdd.textContent = '📷 사진 1장 첨부 (선택)';
          if (!res) { toast('이 사진은 첨부하지 못했어요. 다른 사진으로 해보세요'); photoInput.value = ''; return; }
          if (photo && photo.preview) URL.revokeObjectURL(photo.preview);
          photo = res;
          photoInput.value = '';
          paintPhoto();
        });
        $('#th-photo-del').addEventListener('click', dropPhoto);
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
        $('#th-submit').addEventListener('click', async () => {
          const text = ta.value.trim();
          if (text.length < 2) { toast('내용을 조금만 더 적어주세요'); ta.focus(); return; }
          const btn = $('#th-submit');
          btn.disabled = true;
          btn.textContent = isEdit ? '저장 중…' : '올리는 중…';
          let photoUrl = '';

          if (isEdit) {
            let editImage = keptImage;
            if (photo) {
              btn.textContent = '사진 올리는 중…';
              editImage = await uploadPromoPhoto(photo.blob);
              if (!editImage) { editImage = keptImage; toast('사진은 올리지 못해 글로만 저장해요'); }
              btn.textContent = '저장 중…';
            }
            const data = await updatePost(edit.id, { tag: tag, body: text, image_url: editImage || null });
            if (!data) { btn.disabled = false; btn.textContent = '수정 완료'; return; }
            applyPostRow(data);
            closeOverlay();
            threadFilter = '전체';
            renderTagFilters();
            renderThreads();
            renderLocal();
            toast('글을 수정했어요');
            scheduleSync(1200);
            return;
          }

          if (photo) {
            btn.textContent = '사진 올리는 중…';
            const upUrl = await uploadPromoPhoto(photo.blob);
            if (!upUrl) toast('사진은 올리지 못해 글로만 올라가요');
            btn.textContent = '올리는 중…';
            photoUrl = upUrl || '';
          }

          const data = await insertPost({
            id: newId(), board: 'community', tag: tag, region: myRegion(),
            body: text, author_name: me(), author_region: myRegion(), client_id: clientId(), image_url: photoUrl || null
          });
          if (!data) { btn.disabled = false; btn.textContent = '올리기'; return; }
          state.threads.unshift(rowToPost(data));
          lastSig = '';
          closeOverlay();
          threadFilter = '전체';
          renderTagFilters();
          renderThreads();
          window.scrollTo(0, 0);
          toast('글을 올렸어요 — 다른 청년 폰에도 보여요');
          scheduleSync(1500);
        });
      }
    });
  }

  function openComposePromo (defaultType, edit) {
    const isEdit = !!(edit && edit.id);
    let type = isEdit ? (edit.type || '맛집 추천')
      : (PROMO_TYPES.indexOf(defaultType) >= 0 ? defaultType : '사장님 홍보');
    /* 맛집 추천은 '로컬' 탭으로, 사장님 홍보는 '홍보게시판'으로 들어간다 (v23) */
    const sheetTitle = (t) => t === '맛집 추천' ? '맛집 추천 쓰기' : '가게 홍보 쓰기';
    const destLabel = (t) => t === '맛집 추천' ? '로컬 탭에 바로 올라가요.' : '홍보게시판에 바로 올라가요.';
    openSheet({
      title: isEdit ? '홍보글 수정' : sheetTitle(type),
      sub: isEdit ? '내용과 사진을 고칠 수 있어요' : '동네 맛집 추천도, 가게 홍보도 여기서',
      body:
        '<div class="form-field"><span class="form-label">구분</span><div class="pick-chips" data-pick="type">' +
          PROMO_TYPES.map((t) => '<button type="button" class="pick' + (t === type ? ' is-on' : '') + '" data-val="' + esc(t) + '">' + esc(t) + '</button>').join('') +
        '</div></div>' +
        '<div class="form-field"><label class="form-label" for="pr-shop">상호명</label>' +
          '<input class="input" id="pr-shop" type="text" maxlength="24" placeholder="예) 카페 온도" value="' + (isEdit ? esc(edit.shop) : '') + '" /></div>' +
        '<div class="form-field"><label class="form-label" for="pr-region">동네</label>' +
          '<select class="select" id="pr-region">' +
            REGIONS.map((r) => '<option value="' + esc(r) + '"' + (r === (isEdit ? edit.region : myRegion()) ? ' selected' : '') + '>' + esc(r) + '</option>').join('') +
          '</select></div>' +
        '<div class="form-field"><label class="form-label" id="pr-benefit-label" for="pr-benefit">청년 혜택 한 줄</label>' +
          '<input class="input" id="pr-benefit" type="text" maxlength="40" placeholder="예) ' + esc(BRAND.name) + ' 보고 오시면 음료 1잔 무료" value="' + (isEdit ? esc(edit.benefit) : '') + '" /></div>' +
        '<div class="form-field"><label class="form-label" for="pr-body">소개글</label>' +
          '<textarea class="textarea" id="pr-body" maxlength="300" placeholder="어떤 가게인지, 어떤 점이 좋은지 알려주세요."></textarea>' +
          '<span class="count" id="pr-count">0/300</span></div>' +
        '<div class="form-field"><span class="form-label">사진 (선택)</span>' +
          '<input class="photo-input" id="pr-photo" type="file" accept="image/*" aria-label="사진 첨부" />' +
          '<label class="photo-add" id="pr-photo-add" for="pr-photo">📷 사진 1장 첨부 (선택)</label>' +
          '<div class="photo-prev" id="pr-photo-prev" hidden>' +
            '<img id="pr-photo-img" alt="첨부한 사진 미리보기" />' +
            '<span class="photo-meta" id="pr-photo-meta"></span>' +
            '<button class="photo-del" type="button" id="pr-photo-del" aria-label="사진 삭제"><svg class="ic" aria-hidden="true"><use href="#i-close"/></svg></button>' +
          '</div></div>' +
        '<p class="sheet-note" id="pr-dest"><svg class="ic" aria-hidden="true"><use href="#i-users"/></svg><span>' + esc(destLabel(type)) + '</span></p>' +
        '<button class="btn btn-primary btn-lg" type="button" id="pr-submit">' + (isEdit ? '수정 완료' : '올리기') + '</button>',
      onMount: (wrap) => {
        const label = $('#pr-benefit-label');
        const benefit = $('#pr-benefit');
        const body = $('#pr-body');
        const cnt = $('#pr-count');
        if (isEdit) { body.value = edit.body || ''; cnt.textContent = body.value.length + '/300'; }

        /* 사진 1장 — 고른 사진은 바로 줄이고 미리보기를 보여준다.
           수정할 때는 기존 사진을 그대로 두고, 새 사진을 고르면 그것으로 바뀐다. */
        let photo = null;
        let keptImage = isEdit ? (edit.image || '') : '';
        const photoInput = $('#pr-photo');
        const photoAdd = $('#pr-photo-add');
        const photoPrev = $('#pr-photo-prev');
        const photoImg = $('#pr-photo-img');
        const photoMeta = $('#pr-photo-meta');
        const paintPhoto = () => {
          if (photo) {
            photoImg.src = photo.preview;
            photoMeta.textContent = Math.max(1, Math.round(photo.bytes / 1024)) + 'KB';
            photoPrev.hidden = false;
            photoAdd.hidden = true;
          } else if (keptImage) {
            photoImg.src = keptImage;
            photoMeta.textContent = '기존 사진';
            photoPrev.hidden = false;
            photoAdd.hidden = true;
          } else {
            photoPrev.hidden = true;
            photoAdd.hidden = false;
            photoImg.removeAttribute('src');
            photoMeta.textContent = '';
          }
        };
        paintPhoto();
        const dropPhoto = () => {
          if (photo && photo.preview) URL.revokeObjectURL(photo.preview);
          photo = null;
          keptImage = '';
          photoInput.value = '';
          paintPhoto();
        };
        photoInput.addEventListener('change', async () => {
          const f = photoInput.files && photoInput.files[0];
          if (!f) return;
          if (!/^image\//.test(f.type || '')) { toast('사진 파일만 첨부할 수 있어요'); photoInput.value = ''; return; }
          photoAdd.classList.add('is-busy');
          photoAdd.textContent = '사진 준비 중…';
          const res = await compressPhoto(f);
          photoAdd.classList.remove('is-busy');
          photoAdd.textContent = '📷 사진 1장 첨부 (선택)';
          if (!res) { toast('이 사진은 첨부하지 못했어요. 다른 사진으로 해보세요'); photoInput.value = ''; return; }
          if (photo && photo.preview) URL.revokeObjectURL(photo.preview);
          photo = res;
          photoInput.value = '';
          paintPhoto();
        });
        $('#pr-photo-del').addEventListener('click', dropPhoto);

        const syncLabel = () => {
          if (type === '사장님 홍보') {
            label.textContent = '청년 혜택 한 줄';
            benefit.placeholder = '예) ' + BRAND.name + ' 보고 오시면 음료 1잔 무료';
          } else {
            label.textContent = '추천 포인트 한 줄';
            benefit.placeholder = '예) 웨이팅 없고 국물이 진해요';
          }
          const dest = $('#pr-dest span');
          if (dest) dest.textContent = destLabel(type);
          const h2 = wrap.querySelector('.sheet-head h2');
          if (h2 && !isEdit) h2.textContent = sheetTitle(type);
        };
        syncLabel();
        body.addEventListener('input', () => { cnt.textContent = body.value.length + '/300'; });
        wrap.querySelectorAll('[data-pick] .pick').forEach((b) => b.addEventListener('click', () => {
          wrap.querySelectorAll('[data-pick] .pick').forEach((x) => x.classList.remove('is-on'));
          b.classList.add('is-on');
          type = b.dataset.val;
          syncLabel();
        }));
        $('#pr-submit').addEventListener('click', async () => {
          const shop = $('#pr-shop').value.trim();
          const ben = benefit.value.trim();
          if (shop.length < 2) { toast('상호명을 입력해 주세요'); $('#pr-shop').focus(); return; }
          if (ben.length < 2) { toast('한 줄 소개를 입력해 주세요'); benefit.focus(); return; }
          const btn = $('#pr-submit');
          btn.disabled = true;
          let imageUrl = keptImage;
          if (photo) {
            btn.textContent = '사진 올리는 중…';
            imageUrl = await uploadPromoPhoto(photo.blob);
            if (!imageUrl) { imageUrl = keptImage; toast('사진은 올리지 못해 글로만 올라가요'); }
          }

          if (isEdit) {
            btn.textContent = '저장 중…';
            const data = await updatePost(edit.id, {
              tag: type, region: $('#pr-region').value, highlight: ben,
              body: body.value.trim(), meta: { shop: shop }, image_url: imageUrl || null
            });
            if (!data) { btn.disabled = false; btn.textContent = '수정 완료'; return; }
            const edited = applyPostRow(data);
            closeOverlay();
            goToPostBoard(edited);
            toast('글을 수정했어요');
            scheduleSync(1200);
            return;
          }

          btn.textContent = '올리는 중…';
          const data = await insertPost({
            id: newId(), board: 'promo', tag: type, region: $('#pr-region').value,
            highlight: ben, body: body.value.trim(), author_name: me(), author_region: myRegion(),
            client_id: clientId(), meta: { shop: shop }, image_url: imageUrl || null
          });
          if (!data) { btn.disabled = false; btn.textContent = '올리기'; return; }
          const created = applyPostRow(data);
          lastSig = '';
          closeOverlay();
          goToPostBoard(created);
          window.scrollTo(0, 0);
          toast(type === '맛집 추천' ? '맛집 추천을 올렸어요 — 로컬 탭에 보여요' : '홍보글을 올렸어요 — 다른 청년 폰에도 보여요');
          scheduleSync(1500);
        });
      }
    });
  }

  /* ────────────────────────── 7-b. 로컬 전용 글쓰기 (v27) ──────────────────────────
     '로컬' 탭의 '추천 글쓰기'에서 여는 시트. 맛집 추천은 홍보게시판(promo), 안성 가볼만한곳은
     커뮤니티(community)에 저장하되 meta.source_tab='local'·local_kind 를 남겨
     rowToPost 가 작성자와 상관없이 로컬 탭으로 분류하게 한다. */
  const LOCAL_KINDS = ['맛집 추천', '안성 가볼만한곳'];
  function openComposeLocal (edit) {
    const isEdit = !!(edit && edit.id);
    let type = isEdit
      ? ((edit.localKind === 'tour' || edit.type === '안성 가볼만한곳') ? '안성 가볼만한곳' : '맛집 추천')
      : (localFilter === '관광명소' ? '안성 가볼만한곳' : '맛집 추천');
    const cfg = (t) => t === '안성 가볼만한곳'
      ? { placeLabel:'장소명', placePh:'예) 고삼호수 둘레길', pointPh:'예) 노을 질 때 산책하기 좋아요',
          bodyPh:'어떤 곳인지, 어떻게 즐기면 좋은지 알려주세요.' }
      : { placeLabel:'상호명', placePh:'예) 카페 온도', pointPh:'예) 웨이팅 없고 국물이 진해요',
          bodyPh:'어떤 맛집인지, 뭐가 맛있는지 알려주세요.' };
    const c0 = cfg(type);
    const initPlace = isEdit ? (edit.place || edit.shop || '') : '';
    const initRegion = isEdit ? (edit.metaRegion || edit.region || myRegion()) : myRegion();
    const initPoint = isEdit ? (edit.metaPoint || edit.benefit || '') : '';
    const initBody = isEdit ? (edit.body || edit.text || '') : '';
    openSheet({
      title: isEdit ? '로컬 글 수정' : '로컬 추천 글쓰기',
      sub: isEdit ? '내용과 사진을 고칠 수 있어요' : '안성 맛집 추천도, 가볼만한곳 소개도 자유롭게 올려보세요',
      body:
        '<div class="form-field"><span class="form-label">구분</span><div class="pick-chips" data-pick="local-kind">' +
          LOCAL_KINDS.map((t) => '<button type="button" class="pick' + (t === type ? ' is-on' : '') + '" data-val="' + esc(t) + '" aria-pressed="' + (t === type ? 'true' : 'false') + '">' + esc(t) + '</button>').join('') +
        '</div></div>' +
        '<div class="form-field"><label class="form-label" id="lc-place-label" for="lc-place">' + esc(c0.placeLabel) + '</label>' +
          '<input class="input" id="lc-place" type="text" maxlength="24" placeholder="' + esc(c0.placePh) + '" value="' + esc(initPlace) + '" /></div>' +
        '<div class="form-field"><label class="form-label" for="lc-region">동네</label>' +
          '<select class="select" id="lc-region">' +
            REGIONS.map((r) => '<option value="' + esc(r) + '"' + (r === initRegion ? ' selected' : '') + '>' + esc(r) + '</option>').join('') +
          '</select></div>' +
        '<div class="form-field"><label class="form-label" id="lc-point-label" for="lc-point">추천 포인트 한 줄</label>' +
          '<input class="input" id="lc-point" type="text" maxlength="40" placeholder="' + esc(c0.pointPh) + '" value="' + esc(initPoint) + '" /></div>' +
        '<div class="form-field"><label class="form-label" for="lc-body">소개글</label>' +
          '<textarea class="textarea" id="lc-body" maxlength="300" placeholder="' + esc(c0.bodyPh) + '"></textarea>' +
          '<span class="count" id="lc-count">0/300</span></div>' +
        '<div class="form-field"><span class="form-label">사진 (선택)</span>' +
          '<input class="photo-input" id="lc-photo" type="file" accept="image/*" aria-label="사진 첨부" />' +
          '<label class="photo-add" id="lc-photo-add" for="lc-photo">📷 사진 1장 첨부 (선택)</label>' +
          '<div class="photo-prev" id="lc-photo-prev" hidden>' +
            '<img id="lc-photo-img" alt="첨부한 사진 미리보기" />' +
            '<span class="photo-meta" id="lc-photo-meta"></span>' +
            '<button class="photo-del" type="button" id="lc-photo-del" aria-label="사진 삭제"><svg class="ic" aria-hidden="true"><use href="#i-close"/></svg></button>' +
          '</div></div>' +
        '<p class="sheet-note" id="lc-dest"><svg class="ic" aria-hidden="true"><use href="#i-pin"/></svg><span>로컬 탭에 바로 올라가요.</span></p>' +
        '<button class="btn btn-primary btn-lg" type="button" id="lc-submit">' + (isEdit ? '수정 완료' : '올리기') + '</button>',
      onMount: (wrap) => {
        const placeLabel = $('#lc-place-label');
        const placeInput = $('#lc-place');
        const point = $('#lc-point');
        const body = $('#lc-body');
        const cnt = $('#lc-count');
        if (isEdit) { body.value = initBody; cnt.textContent = body.value.length + '/300'; }

        /* 사진 1장 — 고른 사진은 바로 줄이고 미리보기를 보여준다 */
        let photo = null;
        let keptImage = isEdit ? (edit.image || '') : '';
        const photoInput = $('#lc-photo');
        const photoAdd = $('#lc-photo-add');
        const photoPrev = $('#lc-photo-prev');
        const photoImg = $('#lc-photo-img');
        const photoMeta = $('#lc-photo-meta');
        const paintPhoto = () => {
          if (photo) {
            photoImg.src = photo.preview;
            photoMeta.textContent = Math.max(1, Math.round(photo.bytes / 1024)) + 'KB';
            photoPrev.hidden = false;
            photoAdd.hidden = true;
          } else if (keptImage) {
            photoImg.src = keptImage;
            photoMeta.textContent = '기존 사진';
            photoPrev.hidden = false;
            photoAdd.hidden = true;
          } else {
            photoPrev.hidden = true;
            photoAdd.hidden = false;
            photoImg.removeAttribute('src');
            photoMeta.textContent = '';
          }
        };
        paintPhoto();
        const dropPhoto = () => {
          if (photo && photo.preview) URL.revokeObjectURL(photo.preview);
          photo = null;
          keptImage = '';
          photoInput.value = '';
          paintPhoto();
        };
        photoInput.addEventListener('change', async () => {
          const f = photoInput.files && photoInput.files[0];
          if (!f) return;
          if (!/^image\//.test(f.type || '')) { toast('사진 파일만 첨부할 수 있어요'); photoInput.value = ''; return; }
          photoAdd.classList.add('is-busy');
          photoAdd.textContent = '사진 준비 중…';
          const res = await compressPhoto(f);
          photoAdd.classList.remove('is-busy');
          photoAdd.textContent = '📷 사진 1장 첨부 (선택)';
          if (!res) { toast('이 사진은 첨부하지 못했어요. 다른 사진으로 해보세요'); photoInput.value = ''; return; }
          if (photo && photo.preview) URL.revokeObjectURL(photo.preview);
          photo = res;
          photoInput.value = '';
          paintPhoto();
        });
        $('#lc-photo-del').addEventListener('click', dropPhoto);

        const syncLabels = () => {
          const c = cfg(type);
          placeLabel.textContent = c.placeLabel;
          placeInput.placeholder = c.placePh;
          point.placeholder = c.pointPh;
          body.placeholder = c.bodyPh;
          wrap.querySelectorAll('[data-pick="local-kind"] .pick').forEach((x) => {
            const on = x.dataset.val === type;
            x.classList.toggle('is-on', on);
            x.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
        };
        syncLabels();
        body.addEventListener('input', () => { cnt.textContent = body.value.length + '/300'; });
        wrap.querySelectorAll('[data-pick="local-kind"] .pick').forEach((b) => b.addEventListener('click', () => {
          type = b.dataset.val;
          syncLabels();
        }));
        $('#lc-submit').addEventListener('click', async () => {
          const kind = type === '안성 가볼만한곳' ? 'tour' : 'food';
          const place = placeInput.value.trim();
          const pt = point.value.trim();
          const text = body.value.trim();
          if (place.length < 2) { toast(kind === 'tour' ? '장소명을 입력해 주세요' : '상호명을 입력해 주세요'); placeInput.focus(); return; }
          if (pt.length < 2) { toast('추천 포인트를 한 줄로 적어 주세요'); point.focus(); return; }
          if (text.length < 2) { toast('소개글을 조금만 더 적어주세요'); body.focus(); return; }
          const btn = $('#lc-submit');
          btn.disabled = true;
          let imageUrl = keptImage;
          if (photo) {
            btn.textContent = '사진 올리는 중…';
            imageUrl = await uploadPromoPhoto(photo.blob);
            if (!imageUrl) { imageUrl = keptImage; toast('사진은 올리지 못해 글로만 올라가요'); }
          }
          const regionVal = $('#lc-region').value;
          const meta = { place: place, region: regionVal, point: pt, source_tab: 'local', local_kind: kind };
          const board = kind === 'tour' ? 'community' : 'promo';
          const tag = kind === 'tour' ? '정보' : '맛집 추천';

          if (isEdit) {
            btn.textContent = '저장 중…';
            const data = await updatePost(edit.id, {
              board: board, tag: tag, region: regionVal, highlight: pt,
              body: text, meta: meta, image_url: imageUrl || null
            });
            if (!data) { btn.disabled = false; btn.textContent = '수정 완료'; return; }
            const edited = applyPostRow(data);
            if (edited.kind === 'thread') state.promos = state.promos.filter((x) => x.id !== edited.id);
            else if (edited.kind === 'promo') state.threads = state.threads.filter((x) => x.id !== edited.id);
            lastSig = '';
            closeOverlay();
            localFilter = kind === 'tour' ? '관광명소' : '맛집';
            switchTab('local');
            toast('글을 수정했어요');
            scheduleSync(1200);
            return;
          }

          btn.textContent = '올리는 중…';
          const data = await insertPost({
            id: newId(), board: board, tag: tag, region: regionVal, highlight: pt,
            body: text, author_name: me(), author_region: myRegion(), client_id: clientId(),
            meta: meta, image_url: imageUrl || null
          });
          if (!data) { btn.disabled = false; btn.textContent = '올리기'; return; }
          applyPostRow(data);
          lastSig = '';
          closeOverlay();
          localFilter = kind === 'tour' ? '관광명소' : '맛집';
          switchTab('local');
          window.scrollTo(0, 0);
          toast(kind === 'tour' ? '안성 가볼만한곳을 올렸어요 — 로컬 탭에 보여요' : '맛집 추천을 올렸어요 — 로컬 탭에 보여요');
          scheduleSync(1500);
        });
      }
    });
  }

  /* ────────────────────────── 7-c. 가입 인사 (v20) ──────────────────────────
     온보딩을 막 마친 사람에게 부담 없는 한 줄 인사를 권한다.
     추천 문구를 누르면 입력창이 채워지고, 쓰지 않으면 '건너뛰기'로 그냥 시작한다. */
  function welcomeSuggestions () {
    const rg = myRegion();
    return [
      '안녕하세요! ' + rg + ' 새로 들어왔어요 👋',
      '반갑습니다! 동네 정보 얻으러 왔어요 😊',
      BRAND.region + '에서 같이 놀거나 맛집 정보 나눌 분들 반가워요!'
    ];
  }

  function openWelcomePost () {
    const sugg = welcomeSuggestions();
    openSheet({
      title: me() + '님, 반가워요 👋',
      sub: '짧게 한마디 인사 남겨볼까요? 안 해도 괜찮아요',
      body:
        '<div class="form-field"><span class="form-label">이런 인사는 어때요?</span>' +
          '<div class="wc-suggest" id="wc-suggest">' +
            sugg.map((s, i) => '<button type="button" class="wc-sug" data-sug="' + i + '">' + esc(s) + '</button>').join('') +
          '</div></div>' +
        '<div class="form-field"><label class="form-label" for="wc-text">내 인사 한 줄</label>' +
          '<textarea class="textarea" id="wc-text" maxlength="200" placeholder="예) ' + esc(sugg[0]) + '"></textarea>' +
          '<span class="count" id="wc-count">0/200</span></div>' +
        '<p class="sheet-note"><svg class="ic" aria-hidden="true"><use href="#i-users"/></svg>커뮤니티에 #가입인사 글로 올라가요.</p>' +
        '<div class="wc-acts">' +
          '<button class="btn btn-primary btn-lg" type="button" id="wc-submit">인사 올리고 시작하기</button>' +
          '<button class="sheet-cancel" type="button" id="wc-skip">건너뛰기</button>' +
        '</div>',
      onMount: (wrap) => {
        const ta = $('#wc-text');
        const cnt = $('#wc-count');
        const chips = wrap.querySelectorAll('#wc-suggest .wc-sug');
        const paint = () => {
          cnt.textContent = ta.value.length + '/200';
          const v = ta.value.trim();
          chips.forEach((b) => b.classList.toggle('is-on', v !== '' && b.textContent.trim() === v));
        };
        ta.addEventListener('input', paint);
        $('#wc-suggest').addEventListener('click', (e) => {
          const b = e.target.closest('[data-sug]');
          if (!b) return;
          ta.value = sugg[Number(b.dataset.sug) || 0] || sugg[0];
          paint();
          try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (err) {}
        });
        $('#wc-skip').addEventListener('click', () => {
          closeOverlay();
          toast('언제든 커뮤니티에서 인사 남겨보세요');
        });
        $('#wc-submit').addEventListener('click', async () => {
          const text = ta.value.trim();
          if (text.length < 2) { toast('한마디 적어주세요. 건너뛰어도 괜찮아요'); ta.focus(); return; }
          const btn = $('#wc-submit');
          btn.disabled = true;
          btn.textContent = '올리는 중…';
          const data = await insertPost({
            id: newId(), board: 'community', tag: '가입인사', region: myRegion(),
            body: text, author_name: me(), author_region: myRegion(), client_id: clientId(), image_url: null
          });
          if (!data) { btn.disabled = false; btn.textContent = '인사 올리고 시작하기'; return; }
          state.threads.unshift(rowToPost(data));
          lastSig = '';
          closeOverlay();
          threadFilter = '전체';
          renderTagFilters();
          renderThreads();
          switchTab('threads');
          window.scrollTo(0, 0);
          toast('가입 인사를 올렸어요 — 환영해요, <b>' + esc(me()) + '</b>님!');
          scheduleSync(1500);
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
          saveMember();
          closeOverlay();
          renderMe();
          renderThreads();
          renderLocal();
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
          '<button class="edit-btn" type="button" id="dl-edit">' +
            '<svg class="ic" aria-hidden="true"><use href="#i-pencil"/></svg>이 글 수정하기' +
          '</button>' +
          '<button class="del-btn" type="button" id="dl-go">' +
            '<svg class="ic" aria-hidden="true"><use href="#i-close"/></svg>이 글 삭제하기' +
          '</button>' +
        '</div>' +
        '<button class="sheet-cancel" type="button" data-close="1">닫기</button>',
      onMount: () => {
        $('#dl-edit').addEventListener('click', () => {
          closeOverlay();
          openEditPost(id);
        });
        $('#dl-go').addEventListener('click', async () => {
          const btn = $('#dl-go');
          btn.disabled = true;
          if (!initCloud()) { toast('지금은 삭제할 수 없어요. 잠시 후 다시 시도해 주세요'); btn.disabled = false; return; }
          try {
            const res = await CLOUD.client.from('posts').delete().eq('id', id).select('id');
            if (res.error) throw res.error;
            if (!res.data || !res.data.length) throw new Error('not-mine');
          } catch (e) {
            toast('글을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요');
            btn.disabled = false;
            return;
          }
          state.threads = state.threads.filter((x) => x.id !== id);
          state.promos = state.promos.filter((x) => x.id !== id);
          state.jobs = state.jobs.filter((x) => x.id !== id);
          state.likes = state.likes.filter((l) => l !== id);
          delete state.comments[id];
          openIds = openIds.filter((x) => x !== id);
          delete replyState[id];
          closeOverlay();
          renderThreads();
          renderLocal();
          renderPromos();
          renderJobs();
          toast('글을 삭제했어요');
          scheduleSync(1200);
        });
      }
    });
  }

  /* ────────────────────────── 9. 좋아요 / 댓글 ────────────────────────── */
  async function toggleLike (id, btn) {
    const p = findPost(id);
    if (!p) return;
    const liked = state.likes.indexOf(id) >= 0;
    const paint = (on) => {
      if (!btn) return;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      const n = btn.querySelector('.like-n');
      if (n) n.textContent = likesOf(p);
    };
    // 화면을 먼저 바꾸고 서버에 반영한다(서버가 실패하면 되돌림)
    if (liked) {
      state.likes.splice(state.likes.indexOf(id), 1);
      p.likes = Math.max(0, (p.likes || 0) - 1);
    } else {
      state.likes.push(id);
      p.likes = (p.likes || 0) + 1;
    }
    lastSig = '';
    paint(!liked);

    if (!initCloud()) { toast('지금은 좋아요를 저장하지 못해요. 잠시 후 다시 시도해 주세요'); return; }
    try {
      const res = liked
        ? await CLOUD.client.from('post_likes').delete().eq('post_id', id).eq('client_id', clientId())
        : await CLOUD.client.from('post_likes').insert({ post_id: id, client_id: clientId() });
      if (res.error && res.error.code !== '23505') throw res.error;   // 이미 눌린 좋아요는 성공으로 본다
    } catch (e) {
      if (liked) {
        state.likes.push(id);
        p.likes = (p.likes || 0) + 1;
      } else {
        state.likes.splice(state.likes.indexOf(id), 1);
        p.likes = Math.max(0, (p.likes || 0) - 1);
      }
      lastSig = '';
      paint(liked);
      toast('좋아요를 저장하지 못했어요. 네트워크를 확인해 주세요');
      return;
    }
    scheduleSync(1800);
  }

  function toggleComments (id) {
    const i = openIds.indexOf(id);
    if (i >= 0) { openIds.splice(i, 1); delete replyState[id]; }
    else { openIds.push(id); logView('post', id); }
    rerenderPost(id);
    if (openIds.indexOf(id) >= 0) {
      const input = $('[data-post="' + id + '"] .cm-form input');
      if (input) setTimeout(() => input.focus(), 60);
    }
  }

  /* 댓글을 그 자리에서 고치는 입력창으로 바꾼다 */
  function startCommentEdit (postId, cid) {
    editCommentId = cid;
    delete replyState[postId];
    if (openIds.indexOf(postId) < 0) openIds.push(postId);
    rerenderPost(postId);
    updateFab();
    const input = $('[data-post="' + postId + '"] .cm-edit input');
    if (input) setTimeout(() => {
      input.focus();
      try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) {}
    }, 60);
  }

  async function deleteComment (postId, cid) {
    if (!window.confirm('이 댓글을 삭제할까요?')) return;
    if (!initCloud()) { toast('지금은 삭제할 수 없어요. 잠시 후 다시 시도해 주세요'); return; }
    try {
      // 서버(RLS)는 요청 헤더 x-client-id 가 댓글 작성자와 같을 때만 지운다
      const res = await CLOUD.client.from('comments').delete().eq('id', cid).eq('client_id', clientId()).select('id');
      if (res.error) throw res.error;
      if (!res.data || !res.data.length) throw new Error('not-mine');
    } catch (e) {
      toast('댓글을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요');
      return;
    }
    const list = state.comments[postId] || [];
    state.comments[postId] = list.filter((c) => c.id !== cid && c.parentId !== cid);
    const rep = replyState[postId];
    if (rep && rep.cid === cid) delete replyState[postId];
    lastSig = '';
    rerenderPost(postId);
    toast('댓글을 삭제했어요');
    scheduleSync(1500);
  }

  async function addComment (postId, text, parentId) {
    const data = await insertComment({
      id: newId(), post_id: postId, parent_id: parentId || null, body: text,
      author_name: me(), author_region: myRegion(), client_id: clientId()
    });
    if (!data) return false;
    if (!state.comments[postId]) state.comments[postId] = [];
    state.comments[postId].push(rowToComment(data));
    delete replyState[postId];
    lastSig = '';
    rerenderPost(postId);
    const input = $('[data-post="' + postId + '"] .cm-form input');
    if (input) setTimeout(() => input.focus(), 60);
    toast(parentId ? '답글을 남겼어요' : '댓글을 남겼어요');
    scheduleSync(1500);
    return true;
  }

  /* ────────────────────────── 10. 탭 이동 / 이벤트 ────────────────────────── */
  let currentTab = 'threads';
  function switchTab (tab) {
    if (tab === 'admin' && !ADMIN.on) tab = 'threads';   // 운영자 기기가 아니면 열리지 않는다
    currentTab = tab;
    $$('.panel').forEach((p) => { p.hidden = p.dataset.panel !== tab; });
    $$('.tab').forEach((t) => {
      const on = t.dataset.tab === tab;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    // 홍보게시판·로컬·청년소식은 패널 안 버튼을 쓰므로 둥근 글쓰기 버튼은 커뮤니티에서만
    updateFab();
    if (tab === 'local') renderLocal();
    if (tab === 'admin') { renderAdminPanel(); loadAdminStats(); }
    window.scrollTo(0, 0);
    scheduleSync(150);   // 탭을 열 때마다 최신 글 확인
  }

  function bindEvents () {
    // 탭
    $('.tabbar').addEventListener('click', (e) => {
      const b = e.target.closest('.tab');
      if (b) switchTab(b.dataset.tab);
    });

    // 글쓰기 진입
    $('#composer-mini').addEventListener('click', () => openComposeThread());
    $('#fab').addEventListener('click', () => {
      if (currentTab === 'local') openComposeLocal();
      else if (currentTab === 'promo') openComposePromo('사장님 홍보');
      else openComposeThread();
    });
    $('#promo-cta').addEventListener('click', () => openComposePromo('사장님 홍보'));
    $('#promo-write').addEventListener('click', () => openComposePromo('사장님 홍보'));
    $('#local-write').addEventListener('click', () => openComposeLocal());
    $('#me-btn').addEventListener('click', openProfile);
    $('#share-btn').addEventListener('click', shareApp);
    $('#brand').addEventListener('click', (e) => { e.preventDefault(); switchTab('threads'); });

    // 로컬 분류 필터
    $('#local-filters').addEventListener('click', (e) => {
      const b = e.target.closest('[data-local-filter]');
      if (!b) return;
      setLocalFilter(b.dataset.localFilter);
      window.scrollTo(0, 0);
    });

    // 홍보게시판 필터
    $('#promo-filters').addEventListener('click', (e) => {
      const b = e.target.closest('[data-filter]');
      if (!b) return;
      setPromoFilter(b.dataset.filter);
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
    $('#jobs-write').addEventListener('click', () => openComposeJob());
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
      // v28: 일자리·청년소식 카드 클릭도 운영자 통계용으로 남긴다 (새 탭으로 열려도 요청은 나간다)
      const jobHit = e.target.closest('[data-official]');
      if (jobHit) logView('job', jobHit.dataset.official);
      const newsHit = e.target.closest('[data-news]');
      if (newsHit) logView('news', newsHit.dataset.news);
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
      if (kind === 'photo') {
        const p = findPost(id);
        if (p && p.image) openPhoto(p.image, (p.shop || p.author || '첨부') + ' 사진');
        return;
      }
      if (kind === 'cm-toggle') { toggleComments(id); return; }
      if (kind === 'more') { openPostMenu(id); return; }
      if (kind === 'cm-del') { deleteComment(id, act.dataset.cid); return; }
      if (kind === 'cm-edit') { startCommentEdit(id, act.dataset.cid); return; }
      if (kind === 'cm-edit-cancel') { editCommentId = null; rerenderPost(id); return; }
      if (kind === 'reply') {
        replyState[id] = { cid: act.dataset.cid, who: act.dataset.who };
        if (openIds.indexOf(id) < 0) openIds.push(id);
        rerenderPost(id);
        updateFab();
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

    // 댓글 등록 / 댓글 수정
    document.addEventListener('submit', (e) => {
      const editForm = e.target.closest('.cm-edit');
      if (editForm) {
        e.preventDefault();
        const postId = editForm.dataset.post;
        const cid = editForm.dataset.cid;
        const input = editForm.querySelector('input');
        const text = input.value.trim();
        if (!text) { toast('댓글 내용을 입력해 주세요'); input.focus(); return; }
        const item = (state.comments[postId] || []).filter((c) => c.id === cid)[0];
        if (item && item.text === text) { editCommentId = null; rerenderPost(postId); return; }
        updateComment(postId, cid, text);
        return;
      }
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
      saveMember();
      // 가입을 마친 김에 짧은 인사 한 줄 — 쓰지 않고 건너뛰어도 그대로 시작한다
      openWelcomePost();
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
    subscribeCloud();
    startAutoSync();
    syncAll();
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

  // Netlify 무료 플랜은 'Powered by Netlify' 배지를 하단 우측에 넣는데, 그대로 두면 하단 탭(일자리·청년소식)을 가린다.
  // 배지가 있는 곳에서만 탭바 아래에 여백(--safe-b)을 더 준다. (GitHub Pages에는 배지가 없어 영향 없음)
  function markNetlifyBadge () {
    const onNetlify = /(^|\.)netlify\.app$/.test(location.hostname);
    if (onNetlify || document.getElementById('nl-badge-frame')) document.body.classList.add('has-nl-badge');
  }

  function init () {
    markNetlifyBadge();
    buildOnboarding();
    bindEvents();

    captureAdminToken();   // ?admin=토큰 으로 들어오면 이 기기를 운영자 기기로 기억한다

    const saved = loadState();
    if (saved) state = saved;
    clientId();     // 이 기기 고유 id — 공용 DB에 글을 지울 때 쓰는 열쇠
    initCloud();
    subscribeCloud();

    if (state.nickname) {
      saveMember();   // 이미 가입한 기기도 조용히 한 번만 기록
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

    bootAnalytics();   // 운영자 토큰 확인 → 방문 기록(세션당 1회)

    registerSW();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
