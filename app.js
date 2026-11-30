/* ============================================================
   청년ON — 안성 청년 커뮤니티 PWA · app.js
   순수 바닐라 JS (빌드 도구 없음)
   ============================================================ */
(function () {
  'use strict';

  /* ────────────────────────── 1. 데이터 ────────────────────────── */
  const REGIONS = ['공도읍','안성1동','안성2동','안성3동','대덕면','미양면','보개면','서운면','양성면','원곡면','일죽면','죽산면','삼죽면','금광면','고삼면','안성 외'];

  const CATEGORIES = ['전체','러닝','요리','운동','산책','음악','카페·맛집','독서','문화·예술','여행·캠핑','반려동물','게임','사진·영상','자기계발','봉사활동','창업·재테크','텃밭·농촌','동네친구','기타'];

  const MOIM_TYPES = ['번개ON','정기ON','체험ON','도전ON','동네ON','프로젝트ON'];
  const TYPE_CLASS = { '번개ON':'t-번개','정기ON':'t-정기','체험ON':'t-체험','도전ON':'t-도전','동네ON':'t-동네','프로젝트ON':'t-프로젝트' };

  const CAT_STYLE = {
    '러닝':      { icon:'i-run',     bg:'#EAF3FF', fg:'#2F6FEB' },
    '요리':      { icon:'i-pot',     bg:'#FFF3E8', fg:'#D9773A' },
    '운동':      { icon:'i-ball',    bg:'#EEF1FF', fg:'#4A5BE0' },
    '산책':      { icon:'i-leaf',    bg:'#EAF8F0', fg:'#0E9F6E' },
    '음악':      { icon:'i-music',   bg:'#F3EEFF', fg:'#6B4EE6' },
    '카페·맛집': { icon:'i-cup',     bg:'#FFF4E4', fg:'#C07829' },
    '독서':      { icon:'i-book',    bg:'#EEF4FF', fg:'#3770D6' },
    '문화·예술': { icon:'i-sparkle', bg:'#FFEFF6', fg:'#D2457F' },
    '여행·캠핑': { icon:'i-pin',     bg:'#E9F7F1', fg:'#0C8F63' },
    '반려동물':  { icon:'i-paw',     bg:'#FFF1EC', fg:'#DE6E45' },
    '게임':      { icon:'i-sparkle', bg:'#EFF2F6', fg:'#4E5968' },
    '사진·영상': { icon:'i-camera',  bg:'#EAF3FF', fg:'#2F6FEB' },
    '자기계발':  { icon:'i-chart',   bg:'#FFF7E3', fg:'#B98600' },
    '봉사활동':  { icon:'i-hands',   bg:'#FDEFF1', fg:'#D1476B' },
    '창업·재테크':{ icon:'i-chart',  bg:'#EFF6EC', fg:'#3F8A2E' },
    '텃밭·농촌': { icon:'i-leaf',    bg:'#EEF8E4', fg:'#5C8F1E' },
    '동네친구':  { icon:'i-users',   bg:'#EAF6F5', fg:'#0E8E8A' },
    '기타':      { icon:'i-sparkle', bg:'#F1F3F5', fg:'#6B7684' }
  };

  const MOIMS = [
    { id:'m1',  title:'퇴근 후 공도 러닝 크루', cat:'러닝', type:'번개ON', place:'공도읍 체육공원', when:'오늘 19:30', joined:5, cap:8, solo:false, host:'런런', desc:'5km 천천히, 말하면서 달려요. 처음 뛰어도 괜찮아요.' },
    { id:'m2',  title:'혼자 와도 어색하지 않은 요리 모임', cat:'요리', type:'체험ON', place:'공도읍 공유주방', when:'12.2(수) 19:00', joined:4, cap:6, solo:true, host:'밥심', desc:'이번 주 메뉴는 김치찌개. 재료비 8,000원 있어요.' },
    { id:'m3',  title:'안성 밤산책, 같이 걸어요', cat:'산책', type:'동네ON', place:'안성2동 청년톡톡 앞', when:'12.1(화) 20:00', joined:6, cap:10, solo:true, host:'달산책', desc:'1시간 반, 조용히 걷다가 마지막엔 다 같이 커피.' },
    { id:'m4',  title:'주말 텃밭 가꾸기 모임', cat:'텃밭·농촌', type:'정기ON', place:'미양면 청년텃밭', when:'12.6(일) 10:00', joined:7, cap:12, solo:false, host:'초록손', desc:'상추, 시금치 키워서 나눠 먹는 사이.' },
    { id:'m5',  title:'처음 배우는 기타', cat:'음악', type:'도전ON', place:'안성3동 연습실', when:'12.3(목) 19:30', joined:3, cap:6, solo:true, host:'기타줄', desc:'코드 4개로 한 곡 끝내기. 악기 없으면 빌려드려요.' },
    { id:'m6',  title:"독서 모임 '한 달에 한 권'", cat:'독서', type:'정기ON', place:'대덕면 작은도서관', when:'12.8(화) 19:00', joined:8, cap:10, solo:false, host:'책갈피', desc:'이달의 책은 「아무튼, 산책」. 읽다 말아도 와요.' },
    { id:'m7',  title:'반려견 산책 메이트', cat:'반려동물', type:'동네ON', place:'금광면 호수공원', when:'12.6(일) 10:30', joined:4, cap:8, solo:true, host:'콩이맘', desc:'중형견 위주로 천천히. 목줄만 챙겨주세요.' },
    { id:'m8',  title:'공도 카페 투어 3곳', cat:'카페·맛집', type:'번개ON', place:'공도읍 카페거리', when:'12.2(수) 15:00', joined:2, cap:6, solo:true, host:'라떼', desc:'각자 음료 한 잔, 사진 찍으면서 이동해요.' },
    { id:'m9',  title:'청년 창업 아이디어 회의', cat:'창업·재테크', type:'프로젝트ON', place:'청년톡톡 프로그램실1', when:'12.9(수) 19:00', joined:5, cap:8, solo:false, host:'대표님', desc:'아이디어만 있는 사람 환영. 발표 없이 편하게.' },
    { id:'m10', title:'사진으로 기록하는 안성', cat:'사진·영상', type:'체험ON', place:'안성1동 중앙시장', when:'12.12(토) 14:00', joined:3, cap:6, solo:true, host:'필름', desc:'폰카메라로 골목 사진 찍고 바로 보여주기.' },
    { id:'m11', title:'화요일 풋살 번개', cat:'운동', type:'번개ON', place:'공도 풋살파크', when:'12.1(화) 20:30', joined:9, cap:10, solo:false, host:'풋살왕', desc:'초보 환영, 2시간 경기. 운동화만 있으면 돼요.' },
    { id:'m12', title:'겨울 봉사 한 번 같이 해요', cat:'봉사활동', type:'체험ON', place:'안성2동 종합사회복지관', when:'12.13(일) 09:30', joined:6, cap:15, solo:true, host:'나눔', desc:'독거 어르신 반찬 나눔. 2시간이면 끝나요.' },
    { id:'m13', title:'주말 등산, 서운산', cat:'여행·캠핑', type:'도전ON', place:'서운면 서운산', when:'12.5(토) 08:30', joined:6, cap:8, solo:false, host:'산타', desc:'왕복 3시간 코스. 김밥은 각자 챙겨요.' },
    { id:'m14', title:'보드게임 밤 with 청년톡톡', cat:'게임', type:'체험ON', place:'청년톡톡 보드게임존', when:'12.4(금) 19:00', joined:5, cap:12, solo:true, host:'주사위', desc:'신작 10종 새로 들어왔대요. 무료!' }
  ];

  const STORES = [
    { id:'s1', name:'카페 온도', cat:'카페',  area:'공도읍 · 도보 3분', benefit:'아메리카노 1,500원 할인', icon:'i-cup',  bg:'#FFF4E4', fg:'#C07829' },
    { id:'s2', name:'공도식당', cat:'맛집',  area:'공도읍 · 도보 7분', benefit:'식사 메뉴 10% 할인', icon:'i-pot',   bg:'#FFF3E8', fg:'#D9773A' },
    { id:'s3', name:'클라이밍짐 그립', cat:'운동', area:'공도읍 · 차 5분', benefit:'1일권 30% 할인', icon:'i-ball', bg:'#EEF1FF', fg:'#4A5BE0' },
    { id:'s4', name:'안성시네마', cat:'문화', area:'안성2동 · 차 12분', benefit:'영화 2,000원 할인', icon:'i-sparkle', bg:'#FFEFF6', fg:'#D2457F' },
    { id:'s5', name:'베이커리 봄', cat:'카페', area:'공도읍 · 도보 5분', benefit:'음료 사이즈업 무료', icon:'i-cup', bg:'#FFF6E6', fg:'#B98600' },
    { id:'s6', name:'필라테스 숲', cat:'운동', area:'안성1동 · 차 10분', benefit:'첫 달 20% 할인', icon:'i-hands', bg:'#EAF8F0', fg:'#0E9F6E' },
    { id:'s7', name:'국수집 소담', cat:'맛집', area:'대덕면 · 차 8분', benefit:'1인 1,000원 할인', icon:'i-pot', bg:'#FFF1EC', fg:'#DE6E45' },
    { id:'s8', name:'청년책방 이음', cat:'문화', area:'안성3동 · 차 15분', benefit:'도서 10% 할인', icon:'i-book', bg:'#EEF4FF', fg:'#3770D6' }
  ];

  const POSTS = [
    { id:'p1', cat:'동네친구', title:'공도에서 같이 러닝하실 분 있나요?', body:'퇴근하고 8시쯤 체육공원에서 5km 뛰는데 혼자라 조금 심심해요. 천천히 같이 뛰실 분 있으면 좋겠어요.', author:'런런', area:'공도읍', time:'32분 전', likes:12, comments:[{ who:'밥심', text:'저요! 다음 주부터 가능해요', time:'20분 전' }] },
    { id:'p2', cat:'질문', title:'안성에 밤 10시까지 하는 카페 있을까요?', body:'야근하고 나면 다 닫혀 있어서요. 공도나 안성2동 쪽이면 더 좋아요.', author:'야근러', area:'안성2동', time:'1시간 전', likes:4, comments:[{ who:'라떼', text:'청년톡톡 금요일은 10시까지 해요!', time:'52분 전' },{ who:'커피콩', text:'공도 카페 온도가 9시 반까지예요', time:'40분 전' }] },
    { id:'p3', cat:'자유', title:'청년톡톡에 보드게임존 생긴 거 아세요?', body:'10종 새로 들어왔고 무료로 이용할 수 있대요. 주말에 가볼까 해요.', author:'주사위', area:'안성2동', time:'2시간 전', likes:23, comments:[{ who:'다움', text:'오 저도 이번 주말에 가보려고요', time:'1시간 전' }] },
    { id:'p4', cat:'동네친구', title:'이번 주말 중앙시장 같이 갈 사람?', body:'혼자 가면 이것저것 못 사는데 같이 가면 재밌을 것 같아요. 점심은 제가 살게요.', author:'시장러', area:'안성1동', time:'3시간 전', likes:9, comments:[] },
    { id:'p5', cat:'질문', title:'청년 지원금 신청해보신 분 계세요?', body:'안성청년포털에서 봤는데 서류가 생각보다 많아서요. 후기 있으면 듣고 싶어요.', author:'궁금이', area:'공도읍', time:'4시간 전', likes:6, comments:[{ who:'초록손', text:'주민센터 가면 같이 봐줘요', time:'3시간 전' }] },
    { id:'p6', cat:'자유', title:'안성 사진 찍기 좋은 자리 공유해요', body:'비봉산 올라가는 길에 해질 때가 제일 예뻐요. 아침에는 중앙시장 골목도 좋아요.', author:'필름', area:'안성3동', time:'어제', likes:31, comments:[] }
  ];

  const STAGES = [
    { key:'씨앗', min:0 },
    { key:'새싹', min:50 },
    { key:'뿌리', min:120 },
    { key:'성장', min:220 },
    { key:'열매', min:350 }
  ];

  const AVA_COLORS = ['#00A870','#2F6FEB','#D9773A','#6B4EE6','#D2457F','#0E9F8A','#B98600','#4E5968'];

  /* ────────────────────────── 2. 상태 ────────────────────────── */
  const STORE_KEY = 'cheongnyeon-on.user.v1';

  const defaultState = () => ({
    nickname:'', region:'', birth:'', joined:['m1','m3'], likes:[], comments:{}, posts:[], xpBase:150, sort:'deadline', regionFilter:''
  });

  let state = defaultState();

  function loadState () {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      const p = JSON.parse(raw);
      return Object.assign(defaultState(), p);
    } catch (e) { return null; }
  }
  function saveState () {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ────────────────────────── 3. 유틸 ────────────────────────── */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const pad2 = (n) => (n < 10 ? '0' + n : '' + n);

  function catStyle (cat) { return CAT_STYLE[cat] || CAT_STYLE['기타']; }
  function totalXp () { return state.xpBase + state.joined.length * 20 + state.likes.length * 2; }
  function stageInfo () {
    const xp = totalXp();
    let i = 0;
    for (let k = 0; k < STAGES.length; k++) if (xp >= STAGES[k].min) i = k;
    const cur = STAGES[i];
    const next = STAGES[i + 1] || null;
    const ratio = next ? Math.min(1, (xp - cur.min) / (next.min - cur.min)) : 1;
    return { xp, index:i, cur, next, ratio, remain: next ? Math.max(0, next.min - xp) : 0 };
  }
  function memberNo () {
    const nick = state.nickname || '청년';
    let h = 0;
    for (let i = 0; i < nick.length; i++) h = (h * 31 + nick.charCodeAt(i)) % 10000;
    return 'ON-2026-' + String(h).padStart(4, '0');
  }
  function avatarColor (name) {
    let h = 0;
    for (let i = 0; i < String(name).length; i++) h = (h * 17 + String(name).charCodeAt(i)) % 997;
    return AVA_COLORS[h % AVA_COLORS.length];
  }
  function todayLabel () {
    const d = new Date();
    const w = ['일','월','화','수','목','금','토'][d.getDay()];
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + w + '요일';
  }

  /* ────────────────────────── 4. QR 인코더 (버전4 · ECC L) ────────────────────────── */
  const QR = (function () {
    const SIZE = 33;          // version 4
    const DATA_CW = 80;       // v4-L 데이터 코드워드
    const ECC_CW = 20;        // v4-L 오류정정 코드워드

    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    (function initGF () {
      let x = 1;
      for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
      for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    })();
    const gmul = (a, b) => (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]];

    function utf8 (str) {
      const out = [];
      for (let i = 0; i < str.length; i++) {
        let c = str.charCodeAt(i);
        if (c < 0x80) out.push(c);
        else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
        else if (c >= 0xd800 && c <= 0xdbff) {
          const c2 = str.charCodeAt(++i);
          c = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
          out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
        } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
      }
      return out;
    }

    function rsEcc (data, ecLen) {
      let gen = [1];
      for (let i = 0; i < ecLen; i++) {
        const next = new Array(gen.length + 1).fill(0);
        for (let j = 0; j < gen.length; j++) {
          next[j] ^= gen[j];
          next[j + 1] ^= gmul(gen[j], EXP[i]);
        }
        gen = next;
      }
      const buf = data.concat(new Array(ecLen).fill(0));
      for (let i = 0; i < data.length; i++) {
        const coef = buf[i];
        if (!coef) continue;
        for (let j = 0; j < gen.length; j++) buf[i + j] ^= gmul(gen[j], coef);
      }
      return buf.slice(data.length);
    }

    function formatBits (mask) {
      const data = (1 << 3) | mask; // ECC level L = 1
      let rem = data;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      return ((data << 10) | rem) ^ 0x5412;
    }

    function make (text) {
      const bytes = utf8(text);
      if (bytes.length > 78) throw new Error('QR payload too long');

      // 1) 비트 스트림
      const bits = [];
      const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
      push(0b0100, 4);
      push(bytes.length, 8);
      bytes.forEach((b) => push(b, 8));
      const cap = DATA_CW * 8;
      for (let i = 0; i < 4 && bits.length < cap; i++) bits.push(0);
      while (bits.length % 8) bits.push(0);
      const cw = [];
      for (let i = 0; i < bits.length; i += 8) {
        let v = 0;
        for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
        cw.push(v);
      }
      const PAD = [0xec, 0x11];
      let pi = 0;
      while (cw.length < DATA_CW) cw.push(PAD[pi++ % 2]);
      const codewords = cw.concat(rsEcc(cw, ECC_CW));

      // 2) 기능 패턴
      const m = [], fn = [];
      for (let r = 0; r < SIZE; r++) { m.push(new Array(SIZE).fill(false)); fn.push(new Array(SIZE).fill(false)); }
      const setFn = (c, r, v) => { m[r][c] = v; fn[r][c] = true; };

      const finder = (c0, r0) => {
        for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
          const rr = r0 + r, cc = c0 + c;
          if (rr < 0 || cc < 0 || rr >= SIZE || cc >= SIZE) continue;
          const on = (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
                     (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
                     (r >= 2 && r <= 4 && c >= 2 && c <= 4);
          setFn(cc, rr, on);
        }
      };
      finder(0, 0); finder(SIZE - 7, 0); finder(0, SIZE - 7);

      for (let i = 8; i < SIZE - 8; i++) { setFn(i, 6, i % 2 === 0); setFn(6, i, i % 2 === 0); }

      // 정렬 패턴 (v4: 중심 26,26)
      (function alignment (cx, cy) {
        for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) {
          const on = Math.max(Math.abs(r), Math.abs(c)) !== 1;
          setFn(cx + c, cy + r, on);
        }
      })(26, 26);

      // 포맷 정보 자리 예약
      for (let i = 0; i <= 8; i++) { if (!fn[8][i]) setFn(i, 8, false); if (!fn[i][8]) setFn(8, i, false); }
      for (let i = 0; i < 8; i++) { setFn(SIZE - 1 - i, 8, false); setFn(8, SIZE - 1 - i, false); }
      setFn(8, SIZE - 8, true); // dark module

      // 3) 데이터 배치
      let bi = 0;
      for (let right = SIZE - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < SIZE; vert++) {
          for (let j = 0; j < 2; j++) {
            const x = right - j;
            const upward = ((right + 1) & 2) === 0;
            const y = upward ? SIZE - 1 - vert : vert;
            if (fn[y][x]) continue;
            if (bi < codewords.length * 8) {
              m[y][x] = ((codewords[bi >> 3] >> (7 - (bi & 7))) & 1) === 1;
              bi++;
            } else { m[y][x] = false; }
          }
        }
      }

      // 4) 마스크 선택
      const maskFn = [
        (r, c) => (r + c) % 2 === 0,
        (r, c) => r % 2 === 0,
        (r, c) => c % 3 === 0,
        (r, c) => (r + c) % 3 === 0,
        (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
        (r, c) => ((r * c) % 2 + (r * c) % 3) === 0,
        (r, c) => (((r * c) % 2 + (r * c) % 3) % 2) === 0,
        (r, c) => (((r + c) % 2 + (r * c) % 3) % 2) === 0
      ];

      function penalty (mm) {
        let p = 0;
        for (let r = 0; r < SIZE; r++) {
          let run = 1;
          for (let c = 1; c < SIZE; c++) {
            if (mm[r][c] === mm[r][c - 1]) run++;
            else { if (run >= 5) p += 3 + (run - 5); run = 1; }
          }
          if (run >= 5) p += 3 + (run - 5);
        }
        for (let c = 0; c < SIZE; c++) {
          let run = 1;
          for (let r = 1; r < SIZE; r++) {
            if (mm[r][c] === mm[r - 1][c]) run++;
            else { if (run >= 5) p += 3 + (run - 5); run = 1; }
          }
          if (run >= 5) p += 3 + (run - 5);
        }
        for (let r = 0; r < SIZE - 1; r++) for (let c = 0; c < SIZE - 1; c++) {
          const v = mm[r][c];
          if (v === mm[r][c + 1] && v === mm[r + 1][c] && v === mm[r + 1][c + 1]) p += 3;
        }
        let dark = 0;
        for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (mm[r][c]) dark++;
        const pct = dark * 100 / (SIZE * SIZE);
        p += Math.floor(Math.abs(pct - 50) / 5) * 10;
        return p;
      }

      let best = null, bestScore = Infinity, bestMask = 0;
      for (let mk = 0; mk < 8; mk++) {
        const mm = m.map((row) => row.slice());
        for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
          if (!fn[r][c] && maskFn[mk](r, c)) mm[r][c] = !mm[r][c];
        }
        const fb = formatBits(mk);
        const put = (c, r, i) => { mm[r][c] = ((fb >> i) & 1) === 1; };
        for (let i = 0; i < 6; i++) put(8, i, i);
        put(8, 7, 6); put(8, 8, 7); put(7, 8, 8);
        for (let i = 9; i < 15; i++) put(14 - i, 8, i);
        for (let i = 0; i < 8; i++) put(SIZE - 1 - i, 8, i);
        for (let i = 8; i < 15; i++) put(8, SIZE - 15 + i, i);
        mm[SIZE - 8][8] = true;

        const sc = penalty(mm);
        if (sc < bestScore) { bestScore = sc; best = mm; bestMask = mk; }
      }
      return best;
    }

    function svg (text, quiet) {
      quiet = quiet == null ? 3 : quiet;
      const mm = make(text);
      const n = SIZE + quiet * 2;
      let d = '';
      for (let r = 0; r < SIZE; r++) {
        let run = -1;
        for (let c = 0; c <= SIZE; c++) {
          const on = c < SIZE && mm[r][c];
          if (on && run < 0) run = c;
          if (!on && run >= 0) { d += 'M' + (run + quiet) + ' ' + (r + quiet) + 'h' + (c - run) + 'v1h-' + (c - run) + 'z'; run = -1; }
        }
      }
      return '<svg viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="청년ON 회원 인증 QR">' +
             '<rect width="' + n + '" height="' + n + '" fill="#fff"/><path d="' + d + '" fill="#111820"/></svg>';
    }
    return { svg: svg, make: make };
  })();

  /* ────────────────────────── 5. QR 갱신 ────────────────────────── */
  const CYCLE = 30000;
  let qrStart = Date.now();

  function qrPayload () {
    return 'https://anseong.go.kr/youth/on#M' + memberNo().replace(/-/g, '') + '.' + Math.floor(Date.now() / 1000).toString(36).toUpperCase();
  }
  function renderQrs () {
    const html = QR.svg(qrPayload());
    $$('[data-qr]').forEach((el) => { el.innerHTML = html; });
  }
  function tickQrs () {
    const elapsed = Date.now() - qrStart;
    if (elapsed >= CYCLE) { qrStart = Date.now(); renderQrs(); }
    const left = Math.max(0, CYCLE - (Date.now() - qrStart));
    $$('[data-qr-timer]').forEach((el) => { el.textContent = pad2(Math.ceil(left / 1000)) + '초 후 갱신'; });
    $$('[data-qr-bar]').forEach((el) => { el.style.width = (left / CYCLE * 100) + '%'; });
  }

  /* ────────────────────────── 6. 토스트 ────────────────────────── */
  let toastTimer = null;
  function toast (msg) {
    const t = $('#toast');
    t.innerHTML = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 2100);
  }

  /* ────────────────────────── 7. 시트/모달 ────────────────────────── */
  function closeOverlay () {
    const root = $('#overlay-root');
    const wrap = root.firstElementChild;
    if (!wrap) return;
    wrap.classList.remove('is-open');
    setTimeout(() => { root.innerHTML = ''; }, 240);
    document.removeEventListener('keydown', onOverlayKey);
  }
  function onOverlayKey (e) { if (e.key === 'Escape') closeOverlay(); }

  function openSheet (opts) {
    const root = $('#overlay-root');
    root.innerHTML =
      '<div class="sheet-wrap" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
        '<div class="dim" data-close="1"></div>' +
        '<div class="sheet">' +
          '<div class="sheet-grab" aria-hidden="true"></div>' +
          '<div class="sheet-head">' +
            '<div><h2>' + esc(opts.title) + '</h2>' + (opts.sub ? '<p>' + esc(opts.sub) + '</p>' : '') + '</div>' +
            '<button class="sheet-close" type="button" data-close="1" aria-label="닫기"><svg class="ic"><use href="#i-close"/></svg></button>' +
          '</div>' +
          (opts.body || '') +
        '</div>' +
      '</div>';
    const wrap = root.firstElementChild;
    requestAnimationFrame(() => wrap.classList.add('is-open'));
    root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeOverlay));
    document.addEventListener('keydown', onOverlayKey);
    if (opts.onMount) opts.onMount(root.firstElementChild);
    return root.firstElementChild;
  }

  function openModal (opts) {
    const root = $('#overlay-root');
    root.innerHTML =
      '<div class="modal-wrap" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '">' +
        '<div class="dim" data-close="1"></div>' +
        '<div class="modal">' +
          '<button class="modal-close" type="button" data-close="1" aria-label="닫기"><svg class="ic"><use href="#i-close"/></svg></button>' +
          '<h2>' + esc(opts.title) + '</h2>' +
          (opts.sub ? '<p class="modal-sub">' + opts.sub + '</p>' : '') +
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

  /* ────────────────────────── 8. 공통 조각 ────────────────────────── */
  function avatars (names) {
    return names.slice(0, 3).map((n) =>
      '<span class="ava" style="background:' + avatarColor(n) + '">' + esc(String(n).slice(0, 1)) + '</span>'
    ).join('');
  }

  function typeBadge (type) {
    return '<span class="badge badge-type ' + (TYPE_CLASS[type] || '') + '">' + esc(type) + '</span>';
  }

  /* ────────────────────────── 9. 온보딩 ────────────────────────── */
  function buildOnboarding () {
    const grid = $('#region-grid');
    grid.innerHTML = REGIONS.map((r) =>
      '<button type="button" class="region-chip" role="radio" aria-checked="false" data-region="' + esc(r) + '">' + esc(r) + '</button>'
    ).join('');

    const sel = $('#birth');
    const nowYear = new Date().getFullYear();
    let opts = '<option value="">연도를 골라주세요</option>';
    for (let y = nowYear - 19; y >= nowYear - 45; y--) opts += '<option value="' + y + '">' + y + '년</option>';
    sel.innerHTML = opts;

    grid.addEventListener('click', (e) => {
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
    sel.addEventListener('change', () => { state.birth = sel.value; validateOnboarding(); });

    $('#onb-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!isOnboardingValid()) { validateOnboarding(true); return; }
      state.nickname = $('#nickname').value.trim();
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

  /* ────────────────────────── 10. 앱 진입/탭 ────────────────────────── */
  const TAB_META = {
    home:  { title:'홈', sub:'' },
    moim:  { title:'모임ON', sub:'관심사로 이어지는 안성 청년 모임' },
    comm:  { title:'커뮤니티', sub:'우리 동네 이야기를 나눠요' },
    store: { title:'상권ON', sub:'회원증을 보여주면 동네 혜택' },
    my:    { title:'마이ON', sub:'나의 청년숲과 회원증' }
  };
  let currentTab = 'home';

  function enterApp () {
    $('#onb').hidden = true;
    $('#onb').style.display = 'none';
    $('#app-main').hidden = false;
    renderAll();
    switchTab('home');
    renderQrs();
    tickQrs();
  }

  function switchTab (tab) {
    currentTab = tab;
    $$('.panel').forEach((p) => { p.hidden = p.dataset.panel !== tab; });
    $$('.tab').forEach((t) => {
      const on = t.dataset.tab === tab;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    const isHome = tab === 'home';
    $('#topbar-home').hidden = !isHome;
    $('#topbar-title').hidden = isHome;
    if (!isHome) {
      $('#tb-title').textContent = TAB_META[tab].title;
      $('#tb-sub').textContent = TAB_META[tab].sub;
      $('#tb-sub').hidden = !TAB_META[tab].sub;
    }
    const action = $('#tb-action');
    if (tab === 'comm') {
      action.hidden = false;
      action.className = 'icon-btn';
      action.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-pencil"/></svg>';
      action.setAttribute('aria-label', '글쓰기');
      action.dataset.act = 'write-post';
    } else if (tab === 'moim') {
      action.hidden = false;
      action.className = 'icon-btn tb-cta';
      action.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-plus"/></svg><span>모임 만들기</span>';
      action.setAttribute('aria-label', '모임 만들기');
      action.dataset.act = 'create-moim';
    } else {
      action.hidden = true;
      action.className = 'icon-btn';
      action.dataset.act = '';
    }

    window.scrollTo(0, 0);
    if (tab === 'my') { renderQrs(); tickQrs(); }
  }

  /* ────────────────────────── 11. 홈 ────────────────────────── */
  function renderHome () {
    const s = stageInfo();
    $('#home-date').textContent = todayLabel() + ' · ' + (state.region || '안성');
    $('#loc-label').textContent = state.region || '안성';
    $('#home-nick').textContent = state.nickname || '청년';
    const open = MOIMS.length;
    $('#home-desc').textContent = (state.region || '안성') + ' 근처 청년 모임 ' + open + '개를 모았어요';

    $('#home-forest').innerHTML =
      '<div class="forest-mini">' +
        '<div class="forest-mini-ic"><svg class="ic" style="width:22px;height:22px"><use href="#i-leaf"/></svg></div>' +
        '<div class="forest-mini-body">' +
          '<div class="forest-mini-top"><strong>나의 청년숲</strong><span>' + s.cur.key + ' 단계</span></div>' +
          '<div class="forest-mini-bar"><i style="width:' + Math.round(s.ratio * 100) + '%"></i></div>' +
          '<p class="forest-mini-desc">' + (s.next ? s.next.key + '까지 ' + s.remain + 'P 남았어요' : '열매 단계예요!') + '</p>' +
        '</div>' +
        '<svg class="ic" style="color:#B0B8C1"><use href="#i-chevron"/></svg>' +
      '</div>';

    $('#home-news').innerHTML =
      '<a class="news-hero" href="https://www.anseong.go.kr/youth/contents.do?mId=0501000000" target="_blank" rel="noopener">' +
        '<span class="news-hero-kicker">무료 대관</span>' +
        '<h3>청년톡톡, 안성 청년이면<br />누구나 무료로 써요</h3>' +
        '<p>안성2동 인지2길 16-8 · 평일 10:00~21:00 · 토 10:00~18:00</p>' +
        '<div class="news-hero-foot">' +
          '<span class="date">만 19~39세 청년 대상</span>' +
          '<span class="btn">안성청년포털에서 보기</span>' +
        '</div>' +
      '</a>' +
      '<div class="news-rows">' +
        '<a class="news-row" href="https://www.anseong.go.kr/youth" target="_blank" rel="noopener">' +
          '<span class="news-row-ic"><svg class="ic ic-18"><use href="#i-chart"/></svg></span>' +
          '<span class="news-row-txt"><strong>안성청년포털 · 청년 지원사업 한눈에</strong><span>주거 · 일자리 · 문화 · 참여</span></span>' +
          '<svg class="ic ic-14"><use href="#i-chevron"/></svg>' +
        '</a>' +
        '<a class="news-row" href="https://www.anseong.go.kr/youth/contents.do?mId=0501000000" target="_blank" rel="noopener">' +
          '<span class="news-row-ic"><svg class="ic ic-18"><use href="#i-sparkle"/></svg></span>' +
          '<span class="news-row-txt"><strong>청년톡톡 · 보드게임존 새로 생겼어요</strong><span>금요일은 밤 10시까지 연장 운영</span></span>' +
          '<svg class="ic ic-14"><use href="#i-chevron"/></svg>' +
        '</a>' +
      '</div>';

    $('#home-moims').innerHTML = MOIMS.slice(0, 5).map((m) => {
      const st = catStyle(m.cat);
      return '<button class="mini-moim" type="button" data-goto="moim">' +
        '<span class="mini-moim-ic" style="background:' + st.bg + ';color:' + st.fg + '"><svg class="ic ic-18"><use href="#' + st.icon + '"/></svg></span>' +
        '<span class="mini-moim-badges">' + typeBadge(m.type) + (m.solo ? '<span class="badge badge-solo">혼자 왔어요</span>' : '') + '</span>' +
        '<h3>' + esc(m.title) + '</h3>' +
        '<p><svg class="ic ic-12"><use href="#i-pin"/></svg>' + esc(m.place) + '</p>' +
        '<span class="mini-moim-foot"><span class="ppl">' + m.joined + '/' + m.cap + '명</span><span class="ppl">' + esc(m.when) + '</span></span>' +
      '</button>';
    }).join('');

    $('#home-stores').innerHTML = STORES.slice(0, 3).map((s2) =>
      '<div class="store-row">' +
        '<span class="store-thumb" style="background:' + s2.bg + ';color:' + s2.fg + '"><svg class="ic"><use href="#' + s2.icon + '"/></svg></span>' +
        '<span class="store-row-body"><strong>' + esc(s2.name) + '</strong><span class="meta">' + esc(s2.cat) + ' · ' + esc(s2.area) + '</span></span>' +
        '<span class="badge badge-benefit">' + esc(s2.benefit) + '</span>' +
      '</div>'
    ).join('');

    $('#home-posts').innerHTML = POSTS.slice(0, 3).map(postCardCompact).join('');
  }

  /* ────────────────────────── 12. 모임ON ────────────────────────── */
  let moimCat = '전체';
  let moimQuery = '';

  function renderMoimChips () {
    $('#moim-chips').innerHTML = CATEGORIES.map((c) =>
      '<button class="chip ' + (c === moimCat ? 'is-on' : '') + '" type="button" role="tab" aria-selected="' + (c === moimCat) + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>'
    ).join('');
  }

  function filteredMoims () {
    let list = MOIMS.slice();
    if (moimCat !== '전체') list = list.filter((m) => m.cat === moimCat);
    if (moimQuery) {
      const q = moimQuery.trim();
      list = list.filter((m) => (m.title + m.cat + m.place).indexOf(q) >= 0);
    }
    if (state.sort === 'deadline') list.sort((a, b) => (b.joined / b.cap) - (a.joined / a.cap));
    return list;
  }

  function renderMoims () {
    renderMoimChips();
    $('#moim-sort').innerHTML = (state.sort === 'deadline' ? '마감임박 순' : '최신 순') +
      ' <svg class="ic ic-12" aria-hidden="true"><use href="#i-chevron-down"/></svg>';
    const list = filteredMoims();
    $('#moim-count').textContent = (moimCat === '전체' ? '모임 ' : moimCat + ' 모임 ') + list.length + '개';
    if (!list.length) {
      $('#moim-list').innerHTML = '<div class="empty"><svg class="ic"><use href="#i-search"/></svg>아직 이 카테고리 모임이 없어요.<br />첫 모임을 만들어 보세요.</div>';
      return;
    }
    $('#moim-list').innerHTML = list.map(moimCard).join('');
  }

  function moimCard (m) {
    const st = catStyle(m.cat);
    const isJoined = state.joined.indexOf(m.id) >= 0;
    const count = m.joined + (isJoined ? 1 : 0);
    const full = count >= m.cap && !isJoined;
    const names = [m.host, '밥심', '달산책', '라떼'].slice(0, Math.min(3, Math.max(1, count - 1)));
    return '<article class="moim-card ' + (isJoined ? 'is-joined' : '') + '">' +
      '<span class="moim-thumb" style="background:' + st.bg + ';color:' + st.fg + '"><svg class="ic"><use href="#' + st.icon + '"/></svg></span>' +
      '<div class="moim-body">' +
        '<div class="moim-badges">' + typeBadge(m.type) +
          (m.solo ? '<span class="badge badge-solo">혼자 왔어요</span>' : '') +
          (isJoined ? '<span class="badge badge-type">참여중</span>' : '') +
        '</div>' +
        '<span class="moim-title">' + esc(m.title) + '</span>' +
        '<p class="moim-meta"><svg class="ic"><use href="#i-pin"/></svg>' + esc(m.place) + ' · ' + esc(m.when) + '</p>' +
        '<div class="moim-foot">' +
          '<span class="ppl-stack">' + avatars(names) + '<span class="ppl-num"><b>' + count + '</b>/' + m.cap + '명</span></span>' +
          '<button class="join-btn ' + (isJoined ? 'is-on' : (full ? 'is-full' : '')) + '" type="button" data-act="join" data-id="' + m.id + '">' +
            (isJoined ? '참여완료' : (full ? '마감' : '참여하기')) +
          '</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  /* ────────────────────────── 13. 커뮤니티 ────────────────────────── */
  let commCat = '전체';

  function allPosts () {
    return state.posts.concat(POSTS);
  }

  function likeCount (p) {
    return p.likes + (state.likes.indexOf(p.id) >= 0 ? 1 : 0);
  }
  function commentsOf (p) {
    return (p.comments || []).concat(state.comments[p.id] || []);
  }

  function postCard (p) {
    const liked = state.likes.indexOf(p.id) >= 0;
    return '<article class="post">' +
      '<div class="post-top"><span class="post-cat">' + esc(p.cat) + '</span><span class="post-time">' + esc(p.time) + '</span></div>' +
      '<h3>' + esc(p.title) + '</h3>' +
      '<p>' + esc(p.body) + '</p>' +
      '<div class="post-foot">' +
        '<span class="post-author"><span class="ava" style="background:' + avatarColor(p.author) + '">' + esc(p.author.slice(0, 1)) + '</span>' + esc(p.author) + ' · ' + esc(p.area) + '</span>' +
        '<span class="post-acts">' +
          '<button class="act ' + (liked ? 'is-on' : '') + '" type="button" data-act="like" data-id="' + p.id + '" aria-pressed="' + liked + '"><svg class="ic"><use href="#i-heart"/></svg>' + likeCount(p) + '</button>' +
          '<button class="act" type="button" data-act="comments" data-id="' + p.id + '"><svg class="ic"><use href="#i-comm"/></svg>' + commentsOf(p).length + '</button>' +
        '</span>' +
      '</div>' +
    '</article>';
  }

  function postCardCompact (p) {
    return '<button class="post" type="button" data-act="comments" data-id="' + p.id + '">' +
      '<div class="post-top"><span class="post-cat">' + esc(p.cat) + '</span><span class="post-time">' + esc(p.time) + '</span></div>' +
      '<h3>' + esc(p.title) + '</h3>' +
      '<p>' + esc(p.body) + '</p>' +
      '<div class="post-foot">' +
        '<span class="post-author"><span class="ava" style="background:' + avatarColor(p.author) + '">' + esc(p.author.slice(0, 1)) + '</span>' + esc(p.author) + ' · ' + esc(p.area) + '</span>' +
        '<span class="post-acts"><span class="act"><svg class="ic"><use href="#i-heart"/></svg>' + likeCount(p) + '</span>' +
        '<span class="act"><svg class="ic"><use href="#i-comm"/></svg>' + commentsOf(p).length + '</span></span>' +
      '</div>' +
    '</button>';
  }

  function renderComm () {
    const list = allPosts().filter((p) => commCat === '전체' || p.cat === commCat);
    $('#comm-list').innerHTML = list.length ? list.map(postCard).join('')
      : '<div class="empty"><svg class="ic"><use href="#i-pencil"/></svg>아직 글이 없어요. 첫 글을 남겨보세요.</div>';
  }

  /* ────────────────────────── 14. 상권ON ────────────────────────── */
  let storeCat = '전체';
  const STORE_CATS = ['전체','카페','맛집','운동','문화'];

  function renderStores () {
    $('#store-chips').innerHTML = STORE_CATS.map((c) =>
      '<button class="chip chip-mint ' + (c === storeCat ? 'is-on' : '') + '" type="button" data-scat="' + esc(c) + '">' + esc(c) + '</button>'
    ).join('');
    const list = STORES.filter((s) => storeCat === '전체' || s.cat === storeCat);
    $('#store-list').innerHTML = list.map((s) =>
      '<button class="store-card" type="button" data-act="verify" data-id="' + s.id + '">' +
        '<span class="store-card-thumb" style="background:' + s.bg + ';color:' + s.fg + '"><svg class="ic"><use href="#' + s.icon + '"/></svg></span>' +
        '<span class="store-card-body">' +
          '<span class="store-card-top"><strong>' + esc(s.name) + '</strong><span class="badge badge-type">' + esc(s.cat) + '</span></span>' +
          '<span class="store-card-meta"><svg class="ic ic-12"><use href="#i-pin"/></svg>' + esc(s.area) + '</span>' +
          '<span class="store-card-benefit"><svg class="ic ic-12"><use href="#i-check"/></svg>' + esc(s.benefit) + '</span>' +
        '</span>' +
        '<svg class="ic ic-14 go"><use href="#i-chevron"/></svg>' +
      '</button>'
    ).join('');
  }

  /* ────────────────────────── 15. 마이ON ────────────────────────── */
  function renderMy () {
    const s = stageInfo();
    $('#my-profile').innerHTML =
      '<span class="profile-ava">' + esc((state.nickname || '청').slice(0, 1)) + '</span>' +
      '<div class="profile-body">' +
        '<div class="profile-name">' + esc(state.nickname || '청년') + '<span class="pill pill-soft">청년ON</span></div>' +
        '<div class="profile-meta"><svg class="ic ic-12"><use href="#i-pin"/></svg>' + esc(state.region || '안성') + ' · 회원번호 ' + memberNo() + '</div>' +
      '</div>' +
      '<button class="profile-edit" type="button" data-act="edit-profile">프로필 수정</button>';

    $('#my-card').innerHTML =
      '<div class="mycard">' +
        '<div class="mycard-top">' +
          '<span class="mycard-label"><svg class="ic ic-14"><use href="#i-leaf"/></svg> 안성 청년 모바일 회원증</span>' +
          '<span class="mycard-live"><i></i>LIVE</span>' +
        '</div>' +
        '<div class="mycard-main">' +
          '<div class="mycard-info">' +
            '<p class="mycard-name">' + esc(state.nickname || '청년') + '</p>' +
            '<span class="mycard-region"><svg class="ic"><use href="#i-pin"/></svg>' + esc(state.region || '안성') + '</span>' +
            '<p class="mycard-no">' + memberNo() + '</p>' +
          '</div>' +
          '<div class="qr-box" data-qr="1"></div>' +
        '</div>' +
        '<div class="mycard-timer">' +
          '<div class="mycard-timer-txt"><span>30초마다 새로 바뀌는 인증 QR</span><span data-qr-timer>30초 후 갱신</span></div>' +
          '<div class="mycard-timer-track"><i data-qr-bar style="width:100%"></i></div>' +
        '</div>' +
      '</div>';

    const dots = STAGES.map((st, i) => {
      const cls = i < s.index ? 'is-done' : (i === s.index ? 'is-now' : '');
      const ic = i === s.index ? '#i-leaf' : (i < s.index ? '#i-check' : '#i-sparkle');
      return '<div class="stage ' + cls + '"><span class="stage-dot"><svg class="ic"><use href="' + ic + '"/></svg></span><span class="stage-label">' + st.key + '</span></div>';
    }).join('');

    $('#my-forest').innerHTML =
      '<div class="forest-card">' +
        '<div class="forest-head"><h3>나의 청년숲</h3><span class="forest-xp">' + s.xp + 'P</span></div>' +
        '<div class="stage-rail">' +
          '<span class="stage-rail-fill" style="width:calc(' + Math.round((s.index + s.ratio) / (STAGES.length - 1) * 100) + '% - 0px)"></span>' +
          dots +
        '</div>' +
        '<div class="forest-progress">' +
          '<div class="forest-progress-bar"><i style="width:' + Math.round(s.ratio * 100) + '%"></i></div>' +
          '<div class="forest-progress-txt"><span>' + s.cur.key + ' 단계</span><span>' + (s.next ? s.next.key + '까지 ' + s.remain + 'P' : '최고 단계') + '</span></div>' +
        '</div>' +
        '<div class="forest-stats">' +
          '<div class="forest-stat"><span>참여 모임</span><strong>' + state.joined.length + '개</strong></div>' +
          '<div class="forest-stat"><span>나눈 이야기</span><strong>' + (Object.keys(state.comments).reduce((a, k) => a + state.comments[k].length, 0) + 1) + '개</strong></div>' +
          '<div class="forest-stat"><span>받은 응원</span><strong>' + (14 + state.likes.length) + '</strong></div>' +
        '</div>' +
      '</div>';

    const joined = MOIMS.filter((m) => state.joined.indexOf(m.id) >= 0);
    $('#my-moim-count').textContent = joined.length + '개';
    $('#my-moims').innerHTML = joined.length ? joined.map((m) => {
      const st = catStyle(m.cat);
      return '<div class="my-moim">' +
        '<span class="my-moim-ic" style="background:' + st.bg + ';color:' + st.fg + '"><svg class="ic"><use href="#' + st.icon + '"/></svg></span>' +
        '<span class="my-moim-body"><strong>' + esc(m.title) + '</strong><span><svg class="ic ic-12"><use href="#i-calendar"/></svg>' + esc(m.when) + ' · ' + esc(m.place) + '</span></span>' +
        '<span class="pill pill-soft">참여중</span>' +
      '</div>';
    }).join('') : '<div class="empty"><svg class="ic"><use href="#i-users"/></svg>아직 참여한 모임이 없어요.<br />모임ON에서 관심사를 찾아보세요.</div>';

    $('#my-info').innerHTML =
      '<a class="info-card" href="https://www.anseong.go.kr/youth" target="_blank" rel="noopener">' +
        '<span class="info-ic"><svg class="ic"><use href="#i-chart"/></svg></span>' +
        '<span class="info-body"><strong>안성청년포털</strong><p>청년 정책 · 주거 · 일자리 · 문화 지원사업을 한 곳에서 확인하세요.</p></span>' +
        '<svg class="ic ic-14 go"><use href="#i-chevron"/></svg>' +
      '</a>' +
      '<a class="info-card" href="https://www.anseong.go.kr/youth/contents.do?mId=0501000000" target="_blank" rel="noopener">' +
        '<span class="info-ic"><svg class="ic"><use href="#i-sparkle"/></svg></span>' +
        '<span class="info-body"><strong>청년톡톡</strong><p><b>안성2동 인지2길 16-8</b><br />평일 10:00~21:00 · 토 10:00~18:00 · 무료 대관</p></span>' +
        '<svg class="ic ic-14 go"><use href="#i-chevron"/></svg>' +
      '</a>' +
      '<div class="info-card">' +
        '<span class="info-ic"><svg class="ic"><use href="#i-lock"/></svg></span>' +
        '<span class="info-body"><strong>내 정보는 안전하게</strong><p>출생연도는 공개되지 않고, 회원증 QR은 30초마다 새로 발급돼요.</p></span>' +
      '</div>';
  }

  /* ────────────────────────── 16. 전체 렌더 ────────────────────────── */
  function renderAll () {
    renderHome();
    renderMoims();
    renderComm();
    renderStores();
    renderMy();
  }

  /* ────────────────────────── 17. 액션들 ────────────────────────── */
  function toggleJoin (id) {
    const m = MOIMS.find((x) => x.id === id);
    if (!m) return;
    const i = state.joined.indexOf(id);
    if (i >= 0) {
      state.joined.splice(i, 1);
      toast('참여를 취소했어요');
    } else {
      const count = m.joined + 1;
      if (count > m.cap) { toast('정원이 찼어요. 다음 모임을 찾아볼까요?'); return; }
      state.joined.push(id);
      toast('<b>참여 완료!</b> 청년숲 +20P 적립');
    }
    saveState();
    renderAll();
  }

  function openVerifyModal (storeName) {
    openModal({
      title: '청년ON 회원 인증',
      sub: (storeName ? '<b>' + esc(storeName) + '</b>에서<br />' : '') + '사장님께 이 화면을 보여주세요',
      body:
        '<div class="verify-card">' +
          '<p class="verify-name">' + esc(state.nickname || '청년') + '</p>' +
          '<p class="verify-region">' + esc(state.region || '안성') + ' · ' + memberNo() + '</p>' +
          '<div class="verify-qr" data-qr="1"></div>' +
          '<p class="verify-timer" data-qr-timer>30초 후 갱신</p>' +
        '</div>' +
        '<p class="verify-note">화면 밝기를 올리면 더 잘 인식돼요.<br />30초마다 새 QR로 바뀌어 캡처본은 쓸 수 없어요.</p>' +
        '<button class="btn btn-primary" type="button" data-close="1">확인했어요</button>',
      onMount: () => { renderQrs(); tickQrs(); }
    });
  }

  function openCreateMoim () {
    let cat = '러닝', type = '번개ON', cap = 6;
    const body =
      '<div class="form-field"><span class="form-label">카테고리</span><div class="pick-chips" data-pick="cat">' +
        CATEGORIES.filter((c) => c !== '전체').map((c) => '<button type="button" class="pick ' + (c === cat ? 'is-on' : '') + '" data-val="' + esc(c) + '">' + esc(c) + '</button>').join('') +
      '</div></div>' +
      '<div class="form-field"><label class="form-label" for="nm-title">모임 이름</label>' +
        '<input class="input" id="nm-title" type="text" maxlength="30" placeholder="예) 금요일 저녁 배드민턴" /></div>' +
      '<div class="form-field"><span class="form-label">모임 유형</span><div class="pick-chips" data-pick="type">' +
        MOIM_TYPES.map((t) => '<button type="button" class="pick ' + (t === type ? 'is-on' : '') + '" data-val="' + t + '">' + t + '</button>').join('') +
      '</div></div>' +
      '<div class="form-field"><label class="form-label" for="nm-when">언제, 어디서</label>' +
        '<div class="row-2"><input class="input" id="nm-when" type="text" maxlength="18" placeholder="12.05(토) 19:00" aria-label="날짜와 시간" /><input class="input" id="nm-place" type="text" placeholder="장소" aria-label="장소" /></div></div>' +
      '<div class="form-field"><span class="form-label">모집 인원</span>' +
        '<div class="stepper"><button type="button" data-step="-1" aria-label="인원 줄이기"><svg class="ic"><use href="#i-minus"/></svg></button>' +
        '<span id="nm-cap">6명</span>' +
        '<button type="button" data-step="1" aria-label="인원 늘리기"><svg class="ic"><use href="#i-plus"/></svg></button></div></div>' +
      '<div class="form-field"><label class="form-label" for="nm-desc">소개</label>' +
        '<textarea class="textarea" id="nm-desc" maxlength="120" placeholder="어떤 모임인지 한두 줄로 알려주세요"></textarea></div>' +
      '<p class="sheet-note"><svg class="ic ic-14"><use href="#i-lock"/></svg> 등록하면 ' + esc(state.region || '안성') + ' 청년들에게 공개돼요.</p>' +
      '<button class="btn btn-primary btn-lg" type="button" id="nm-submit">모임 등록하기</button>';

    openSheet({
      title: '모임 만들기', sub: '관심사만 같으면 바로 시작할 수 있어요', body,
      onMount: (wrap) => {
        wrap.addEventListener('click', (e) => {
          const pick = e.target.closest('[data-pick] .pick');
          if (pick) {
            const group = pick.parentElement;
            group.querySelectorAll('.pick').forEach((b) => b.classList.remove('is-on'));
            pick.classList.add('is-on');
            if (group.dataset.pick === 'cat') cat = pick.dataset.val; else type = pick.dataset.val;
            return;
          }
          const step = e.target.closest('[data-step]');
          if (step) {
            cap = Math.min(30, Math.max(2, cap + Number(step.dataset.step)));
            $('#nm-cap').textContent = cap + '명';
            return;
          }
          if (e.target.closest('#nm-submit')) {
            const title = $('#nm-title').value.trim();
            if (title.length < 2) { toast('모임 이름을 입력해 주세요'); $('#nm-title').focus(); return; }
            MOIMS.unshift({
              id: 'u' + Date.now(), title, cat, type,
              place: $('#nm-place').value.trim() || (state.region || '안성') + ' 일대',
              when: ($('#nm-when').value.trim() || '일정 조율 중'),
              joined: 1, cap, solo: true, host: state.nickname || '청년',
              desc: $('#nm-desc').value.trim()
            });
            state.sort = 'recent';
            saveState();
            closeOverlay();
            switchTab('moim');
            moimCat = '전체'; moimQuery = ''; $('#moim-search').value = '';
            $('#moim-sort').innerHTML = '최신 순 <svg class="ic ic-12" aria-hidden="true"><use href="#i-chevron-down"/></svg>';
            renderAll();
            toast('모임을 만들었어요. <b>' + esc(state.region || '안성') + '</b> 청년들에게 공개됩니다');
          }
        });
      }
    });
  }

  function openWritePost () {
    let cat = '자유';
    const body =
      '<div class="form-field"><span class="form-label">말머리</span><div class="pick-chips" data-pick="pcat">' +
        ['동네친구','자유','질문'].map((c) => '<button type="button" class="pick ' + (c === cat ? 'is-on' : '') + '" data-val="' + c + '">' + c + '</button>').join('') +
      '</div></div>' +
      '<div class="form-field"><label class="form-label" for="wp-title">제목</label><input class="input" id="wp-title" type="text" maxlength="40" placeholder="어떤 이야기인가요?" /></div>' +
      '<div class="form-field"><label class="form-label" for="wp-body">내용</label><textarea class="textarea" id="wp-body" maxlength="300" placeholder="동네 친구들과 나누고 싶은 이야기를 적어주세요"></textarea></div>' +
      '<p class="sheet-note"><svg class="ic ic-14"><use href="#i-users"/></svg> ' + esc(state.region || '안성') + ' 청년들에게 함께 보여요.</p>' +
      '<button class="btn btn-primary btn-lg" type="button" id="wp-submit">등록하기</button>';

    openSheet({
      title: '글쓰기', sub: '우리 동네 청년들과 이야기를 나눠요', body,
      onMount: (wrap) => {
        wrap.addEventListener('click', (e) => {
          const pick = e.target.closest('[data-pick] .pick');
          if (pick) {
            pick.parentElement.querySelectorAll('.pick').forEach((b) => b.classList.remove('is-on'));
            pick.classList.add('is-on'); cat = pick.dataset.val; return;
          }
          if (e.target.closest('#wp-submit')) {
            const title = $('#wp-title').value.trim();
            const text = $('#wp-body').value.trim();
            if (title.length < 2) { toast('제목을 입력해 주세요'); return; }
            state.posts.unshift({
              id: 'up' + Date.now(), cat, title, body: text || ' ', author: state.nickname || '청년',
              area: state.region || '안성', time: '방금 전', likes: 0, comments: []
            });
            saveState();
            closeOverlay();
            commCat = '전체';
            $$('#comm-tabs .seg').forEach((b) => b.classList.toggle('is-on', b.dataset.cat === '전체'));
            renderAll();
            toast('글을 등록했어요');
          }
        });
      }
    });
  }

  function openComments (postId) {
    const p = allPosts().find((x) => x.id === postId);
    if (!p) return;
    const list = () => commentsOf(p).map((c) =>
      '<div class="comment-item"><span class="ava" style="background:' + avatarColor(c.who) + '">' + esc(c.who.slice(0, 1)) + '</span>' +
      '<div class="comment-body"><strong>' + esc(c.who) + '</strong><p>' + esc(c.text) + '</p><span class="comment-time">' + esc(c.time) + '</span></div></div>'
    ).join('') || '<p class="modal-sub" style="text-align:left;margin:8px 0 0">첫 댓글을 남겨보세요.</p>';

    openSheet({
      title: p.title,
      sub: p.cat + ' · ' + p.author + ' · ' + p.time,
      body: '<div id="cm-list">' + list() + '</div>' +
        '<div class="comment-form"><input id="cm-input" type="text" maxlength="80" placeholder="댓글을 남겨보세요" aria-label="댓글" />' +
        '<button type="button" id="cm-send">등록</button></div>',
      onMount: (wrap) => {
        const send = () => {
          const inp = $('#cm-input');
          const v = inp.value.trim();
          if (!v) return;
          state.comments[p.id] = state.comments[p.id] || [];
          state.comments[p.id].push({ who: state.nickname || '청년', text: v, time: '방금 전' });
          saveState();
          inp.value = '';
          $('#cm-list').innerHTML = list();
          renderAll();
          toast('댓글을 남겼어요');
        };
        wrap.querySelector('#cm-send').addEventListener('click', send);
        wrap.querySelector('#cm-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
      }
    });
  }

  function openOwnerModal () {
    openSheet({
      title: '사장님ON',
      sub: '가게를 등록하고 청년 혜택을 알려보세요',
      body:
        '<div class="form-field"><label class="form-label" for="ow-name">가게 이름</label><input class="input" id="ow-name" type="text" maxlength="24" placeholder="예) 카페 온도" /></div>' +
        '<div class="form-field"><div class="row-2">' +
          '<select class="select" id="ow-cat" aria-label="업종">' +
            ['카페','맛집','운동','문화','기타'].map((c) => '<option>' + c + '</option>').join('') +
          '</select>' +
          '<input class="input" id="ow-contact" type="tel" placeholder="연락처" aria-label="연락처" />' +
        '</div></div>' +
        '<div class="form-field"><label class="form-label" for="ow-benefit">청년 혜택</label><input class="input" id="ow-benefit" type="text" maxlength="30" placeholder="예) 음료 10% 할인" /></div>' +
        '<p class="sheet-note"><svg class="ic ic-14"><use href="#i-check"/></svg> 확인 후 영업일 2일 안에 연락드려요.</p>' +
        '<button class="btn btn-primary btn-lg" type="button" id="ow-submit">등록 신청하기</button>',
      onMount: (wrap) => {
        wrap.querySelector('#ow-submit').addEventListener('click', () => {
          const name = $('#ow-name').value.trim();
          if (name.length < 2) { toast('가게 이름을 입력해 주세요'); return; }
          closeOverlay();
          toast('<b>' + esc(name) + '</b> 등록 신청을 받았어요');
        });
      }
    });
  }

  function openEditProfile () {
    let region = state.region;
    openSheet({
      title: '프로필 수정', sub: '닉네임과 활동 지역을 바꿀 수 있어요',
      body:
        '<div class="form-field"><label class="form-label" for="ep-nick">닉네임</label><input class="input" id="ep-nick" type="text" maxlength="10" value="' + esc(state.nickname) + '" /></div>' +
        '<div class="form-field"><span class="form-label">활동 지역</span><div class="region-grid" id="ep-regions" style="max-height:132px">' +
          REGIONS.map((r) => '<button type="button" class="region-chip ' + (r === region ? 'is-on' : '') + '" data-r="' + esc(r) + '">' + esc(r) + '</button>').join('') +
        '</div></div>' +
        '<p class="sheet-note"><svg class="ic ic-14"><use href="#i-lock"/></svg> 출생연도는 공개되지 않아요.</p>' +
        '<button class="btn btn-primary btn-lg" type="button" id="ep-save">저장하기</button>',
      onMount: (wrap) => {
        wrap.querySelector('#ep-regions').addEventListener('click', (e) => {
          const b = e.target.closest('[data-r]');
          if (!b) return;
          region = b.dataset.r;
          wrap.querySelectorAll('#ep-regions .region-chip').forEach((c) => c.classList.toggle('is-on', c.dataset.r === region));
        });
        wrap.querySelector('#ep-save').addEventListener('click', () => {
          const nick = $('#ep-nick').value.trim();
          if (nick.length < 2) { toast('닉네임은 2자 이상이에요'); return; }
          state.nickname = nick; state.region = region; saveState();
          closeOverlay(); renderAll(); renderQrs();
          toast('프로필을 저장했어요');
        });
      }
    });
  }

  function openNotifications () {
    openSheet({
      title: '알림', sub: '오늘 도착한 소식 2개',
      body:
        '<div class="news-rows" style="margin-top:0">' +
          '<div class="news-row"><span class="news-row-ic" style="background:#ECFDF5;color:#00905F"><svg class="ic ic-18"><use href="#i-moim"/></svg></span>' +
            '<span class="news-row-txt"><strong>참여한 모임 2개가 확정됐어요</strong><span>퇴근 후 공도 러닝 크루 외 1개 · 12분 전</span></span></div>' +
          '<div class="news-row"><span class="news-row-ic" style="background:#FFF4E4;color:#C07829"><svg class="ic ic-18"><use href="#i-store"/></svg></span>' +
            '<span class="news-row-txt"><strong>공도읍 제휴상점 3곳이 새로 열렸어요</strong><span>카페 온도 · 베이커리 봄 · 필라테스 숲</span></span></div>' +
        '</div>' +
        '<button class="btn btn-ghost btn-lg" type="button" data-close="1" style="margin-top:14px">닫기</button>'
    });
  }

  /* ────────────────────────── 18. 이벤트 위임 ────────────────────────── */
  function bindEvents () {
    $('.tabbar').addEventListener('click', (e) => {
      const b = e.target.closest('.tab');
      if (b) switchTab(b.dataset.tab);
    });

    document.addEventListener('click', (e) => {
      const goto = e.target.closest('[data-goto]');
      if (goto) { switchTab(goto.dataset.goto); return; }

      const join = e.target.closest('[data-act="join"]');
      if (join) { e.stopPropagation(); toggleJoin(join.dataset.id); return; }

      const like = e.target.closest('[data-act="like"]');
      if (like) {
        const id = like.dataset.id;
        const i = state.likes.indexOf(id);
        if (i >= 0) state.likes.splice(i, 1); else state.likes.push(id);
        saveState(); renderComm(); renderHome(); renderMy();
        return;
      }

      const cm = e.target.closest('[data-act="comments"]');
      if (cm) { openComments(cm.dataset.id); return; }

      const verify = e.target.closest('[data-act="verify"]');
      if (verify) {
        const s = STORES.find((x) => x.id === verify.dataset.id);
        openVerifyModal(s ? s.name : '');
        return;
      }

      const edit = e.target.closest('[data-act="edit-profile"]');
      if (edit) { openEditProfile(); return; }

      if (e.target.closest('#loc-btn')) { openEditProfile(); return; }
      if (e.target.closest('#bell-btn')) { openNotifications(); return; }

      const tbAct = e.target.closest('#tb-action');
      if (tbAct) {
        const act = tbAct.dataset.act;
        if (act === 'write-post') openWritePost();
        else if (act === 'create-moim') openCreateMoim();
        return;
      }
      if (e.target.closest('#owner-cta')) { openOwnerModal(); return; }
      if (e.target.closest('#hero-card-btn')) { openVerifyModal(''); return; }

      const chip = e.target.closest('#moim-chips [data-cat]');
      if (chip) { moimCat = chip.dataset.cat; renderMoims(); return; }

      const scat = e.target.closest('[data-scat]');
      if (scat) { storeCat = scat.dataset.scat; renderStores(); return; }

      const seg = e.target.closest('#comm-tabs .seg');
      if (seg) {
        commCat = seg.dataset.cat;
        $$('#comm-tabs .seg').forEach((b) => {
          const on = b === seg;
          b.classList.toggle('is-on', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        renderComm();
        return;
      }
    });

    $('#moim-search').addEventListener('input', (e) => { moimQuery = e.target.value; renderMoims(); });

    $('#moim-sort').addEventListener('click', () => {
      state.sort = state.sort === 'deadline' ? 'recent' : 'deadline';
      $('#moim-sort').innerHTML = (state.sort === 'deadline' ? '마감임박 순' : '최신 순') +
        ' <svg class="ic ic-12" aria-hidden="true"><use href="#i-chevron-down"/></svg>';
      renderMoims();
    });
  }

  /* ────────────────────────── 19. PWA ────────────────────────── */
  function registerSW () {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  /* ────────────────────────── 20. 시작 ────────────────────────── */
  function init () {
    buildOnboarding();
    bindEvents();

    const saved = loadState();
    if (saved && saved.nickname) {
      state = saved;
      $('#nickname').value = state.nickname;
      $('#nickname-count').textContent = state.nickname.length + '/10';
      if (state.region) {
        $$('.region-chip').forEach((c) => {
          const on = c.dataset.region === state.region;
          c.classList.toggle('is-on', on);
          c.setAttribute('aria-checked', on ? 'true' : 'false');
        });
      }
      if (state.birth) $('#birth').value = state.birth;
      validateOnboarding();
      enterApp();
    } else {
      validateOnboarding();
    }

    setInterval(tickQrs, 200);
    registerSW();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
