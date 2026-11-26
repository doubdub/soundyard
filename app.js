/* ==========================================================================
   SoundYard — app.js
   ========================================================================== */

'use strict';

/* ============================================================ 카카오 설정
   1) jsKey   : 카카오 디벨로퍼스 > 앱 키 > JavaScript 키.
                Kakao.init()과 Kakao.Auth.authorize()에 쓰고, 돌아온 인가 코드를
                토큰으로 교환할 때도 이 키를 client_id로 보냅니다. (Client Secret 사용 안 함)
   2) restKey : REST API 키. 현재 로그인 흐름에서는 쓰지 않습니다(참고용 보관).
   3) redirectUri : 비워 두면 현재 페이지 주소(예: https://doubdub.github.io/soundyard/)를
                사용합니다. 카카오 콘솔 > 카카오 로그인 > Redirect URI에 같은 값을 등록하세요.
   jsKey 가 비어 있으면 기존처럼 데모 계정(사운드러버)으로 로그인합니다.
   ======================================================================== */

const KAKAO_CONFIG = {
  jsKey: '27139f83a3a49f9970fc559b488aa181',
  restKey: 'c0fbe9568155ae1db86773f41e5d6485',
  redirectUri: ''
};

const CAT = {
  MIC: '마이크',
  OUTBOARD: '아웃보드(프리앰프, 컴프레서, EQ 등)',
  SPEAKER: '스피커&파워앰프',
  INTERFACE: '오인페&컨버터',
  MIXER: '믹서',
  SOFTWARE: '소프트웨어',
  KEYBOARD: '키보드&피아노',
  GUITAR: '기타&기타앰프',
  BASS: '베이스&베이스앰프',
  DRUM: '드럼&퍼커션',
  WIND: '관악기',
  STRING: '현악기',
  PEDAL: '페달',
  FURNITURE: '음악용 가구',
  CABLE: '케이블&액세서리',
  ETC: 'ETC'
};

const CATEGORIES = [
  CAT.MIC, CAT.OUTBOARD, CAT.SPEAKER, CAT.INTERFACE, CAT.MIXER, CAT.SOFTWARE,
  CAT.KEYBOARD, CAT.GUITAR, CAT.BASS, CAT.DRUM, CAT.WIND, CAT.STRING,
  CAT.PEDAL, CAT.FURNITURE, CAT.CABLE, CAT.ETC
];

const CATEGORY_IMAGES = {
  [CAT.MIC]: 'assets/mic-tlm103.svg',
  [CAT.OUTBOARD]: 'assets/outboard-neve1073.svg',
  [CAT.SPEAKER]: 'assets/speaker-genelec8030.svg',
  [CAT.INTERFACE]: 'assets/interface-apollo.svg',
  [CAT.MIXER]: 'assets/mixer-sslsix.svg',
  [CAT.SOFTWARE]: 'assets/software-ableton.svg',
  [CAT.KEYBOARD]: 'assets/keyboard-nord.svg',
  [CAT.GUITAR]: 'assets/guitar-strat.svg',
  [CAT.BASS]: 'assets/bass-jazz.svg',
  [CAT.DRUM]: 'assets/drums-td17.svg',
  [CAT.WIND]: 'assets/wind-sax.svg',
  [CAT.STRING]: 'assets/strings-violin.svg',
  [CAT.PEDAL]: 'assets/pedal-bigsky.svg',
  [CAT.FURNITURE]: 'assets/furniture-desk.svg',
  [CAT.CABLE]: 'assets/cable-xlr.svg',
  [CAT.ETC]: 'assets/etc-rackcase.svg'
};

/* 기본 샘플 매물은 두지 않는다. 목록에는 이 브라우저에서 등록한 매물만 보인다. */
const SEED = [];

/* --------------------------------------------------------------- seed inquiries */

const INQUIRY_SEED = [
  {
    id: 'q-seed-1',
    title: 'Neumann TLM 103 매물 문의',
    contact: '김도현, 010-2841-7730',
    body: '등록된 TLM 103 매물 관련해서 문의드립니다. 실제 작동 상태와 시연 가능 여부, 거래 가능한 시간대를 알려 주시면 감사하겠습니다.',
    createdAt: Date.now() - 1000 * 60 * 60 * 26
  },
  {
    id: 'q-seed-2',
    title: '판매 등록 시 사진이 계속 실패합니다',
    contact: '이서연, seoyeon.lee@example.com',
    body: '아이폰으로 찍은 HEIC 사진을 올리면 미리보기가 나오지 않습니다. 사진 용량 제한이 있는지, 어떤 형식을 올려야 하는지 알려 주세요.',
    createdAt: Date.now() - 1000 * 60 * 60 * 74
  }
];

/* ------------------------------------------------------------------ helpers */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

const won = (n) => Number(n).toLocaleString('ko-KR');

function timeAgo(ts) {
  const diff = Math.max(0, Date.now() - ts);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days === 1) return '어제';
  if (days < 7) return `${days}일 전`;
  return new Date(ts).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    /* 저장이 막힌 브라우저에서는 이번 세션에만 유지 */
    return false;
  }
}

/* --------------------------------------------------------- inquiry constants */

const INQUIRY_KEY = 'sy_inquiries';
const CHAT_KEY = 'sy_chats';
const CHAT_TEXT_MAX = 500;
/* 이 카카오 계정(회원번호)으로 로그인했을 때만 관리자가 된다. */
const ADMIN_KAKAO_IDS = ['5194797990'];

const heartIcon = (filled = false, size = '') => `<svg${size ? ` width="${size}" height="${size}"` : ''} viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" aria-hidden="true"><path d="M12 20.3S4.8 15.9 4.8 10.7A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.2 3.4c0 5.2-7.2 9.6-7.2 9.6z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`;

/* -------------------------------------------------------------------- state */

const seedListings = SEED.map((item) => ({
  ...item,
  postedAt: Date.now() - item.minutesAgo * 60000
}));

const state = {
  category: '전체',
  query: '',
  trades: new Set(),
  sort: 'latest',
  user: readJSON('sy_user', null),
  wishlist: new Set(readJSON('sy_wishlist', [])),
  custom: readJSON('sy_custom_listings', []).map((item) => ({
    ...item,
    image: item.image || CATEGORY_IMAGES[item.category] || CATEGORY_IMAGES[CAT.ETC]
  })),
  inquiries: readJSON(INQUIRY_KEY, INQUIRY_SEED),
  chats: readChats(),
  deleted: new Set(readJSON('sy_deleted_listings', []))
};

let currentDetailId = null;
let listScrollY = 0;
let pendingIntent = null;
let modalStack = [];
let mypageTab = 'wish';
let lastFocused = null;
let toastTimer = null;
let newCardTimer = null;
let pendingPhoto = null;
let photoBusy = false;
let activeRoomId = null;
const collapsedChatGroups = new Set();

/* -------------------------------------------------------------------- views */

const els = {
  nav: $('#category-nav'),
  grid: $('#listing-grid'),
  empty: $('#empty-state'),
  emptyIcon: $('#empty-icon'),
  emptyTitle: $('#empty-title'),
  emptyDesc: $('#empty-desc'),
  emptyAction: $('#empty-action'),
  filterBar: $('.filter-bar'),
  count: $('#result-count'),
  title: $('#list-title'),
  search: $('#search-input'),
  searchClear: $('#search-clear'),
  sort: $('#sort-select'),
  reset: $('#reset-filters'),
  authBtn: $('#auth-btn'),
  sellBtn: $('#sell-btn'),
  userMenu: $('#user-menu'),
  userAvatar: $('#user-avatar'),
  userName: $('#user-name'),
  authModal: $('#auth-modal'),
  kakaoNote: $('#kakao-mode-note'),
  kakaoError: $('#kakao-error'),
  mypageModal: $('#mypage-modal'),
  mypageProfile: $('#mypage-profile'),
  mypageAvatar: $('#mypage-avatar'),
  mypageName: $('#mypage-name'),
  mypageRole: $('#mypage-role'),
  mypageSub: $('#mypage-sub'),
  mypageLogout: $('#mypage-logout'),
  wishList: $('#wish-list'),
  postsList: $('#posts-list'),
  chatList: $('#chat-list'),
  wishCount: $('#wish-count'),
  postsCount: $('#posts-count'),
  chatsCount: $('#chats-count'),
  chatModal: $('#chat-modal'),
  chatLog: $('#chat-log'),
  chatForm: $('#chat-form'),
  chatInput: $('#chat-input'),
  chatListingThumb: $('#chat-listing-thumb'),
  chatListingTitle: $('#chat-listing-title'),
  chatListingPrice: $('#chat-listing-price'),
  chatPeerName: $('#chat-peer-name'),
  chatPeerRole: $('#chat-peer-role'),
  listView: $('#list-view'),
  detailView: $('#detail-view'),
  detailBack: $('#detail-back'),
  sellModal: $('#sell-modal'),
  inquiryModal: $('#inquiry-modal'),
  detailContent: $('#detail-content'),
  sellForm: $('#sell-form'),
  sellCategory: $('#sell-category'),
  sellPrice: $('#sell-price'),
  sellContact: $('#sell-contact'),
  sellDescription: $('#sell-description'),
  sellPhoto: $('#sell-photo'),
  photoDrop: $('#photo-drop'),
  photoPreview: $('#photo-preview'),
  photoPreviewImg: $('#photo-preview-img'),
  photoRemove: $('#photo-remove'),
  photoStatus: $('#photo-status'),
  sellError: $('#sell-error'),
  inquiryList: $('#inquiry-list'),
  inquiryForm: $('#inquiry-form'),
  inquiryWriteToggle: $('#inquiry-write-toggle'),
  inquiryError: $('#inquiry-error'),
  adminBar: $('#admin-bar'),
  adminState: $('#admin-state'),
  toast: $('#toast')
};

function allListings() {
  return [...state.custom, ...seedListings.filter((item) => !state.deleted.has(item.id))];
}

function isAdminKakaoId(id) {
  return ADMIN_KAKAO_IDS.includes(String(id == null ? '' : id).replace(/^kakao-/, ''));
}

function isAdminUser() {
  return Boolean(state.user && isAdminKakaoId(state.user.id));
}

/* 관리자 계정으로 로그인한 상태면 문의 게시판을 바로 열람 상태로 그린다. */
function syncAdminMode() {
  if (!isAdminUser()) return false;
  renderInquiries();
  return true;
}

/* 관리자는 모든 매물, 일반 회원은 본인이 등록한 매물만 삭제할 수 있다. */
function canDeleteListing(item) {
  if (!state.user || !item) return false;
  if (isAdminUser()) return true;
  return Boolean(item.custom && item.seller && item.seller.name === state.user.name);
}

function likeCount(item) {
  return item.likes + (state.wishlist.has(item.id) ? 1 : 0);
}

function buildNav() {
  const labels = ['전체', ...CATEGORIES];
  els.nav.innerHTML = labels.map((label) => (
    `<button type="button" class="cat-btn${label === state.category ? ' is-active' : ''}" data-category="${esc(label)}" title="${esc(label)}">${esc(label)}</button>`
  )).join('');
}

function syncNav() {
  $$('.cat-btn', els.nav).forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.category === state.category);
  });
  const active = $('.cat-btn.is-active', els.nav);
  if (active) {
    const left = active.offsetLeft - els.nav.offsetLeft;
    const right = left + active.offsetWidth;
    const visibleLeft = els.nav.scrollLeft + 24;
    const visibleRight = els.nav.scrollLeft + els.nav.clientWidth - 24;
    if (left < visibleLeft || right > visibleRight) {
      els.nav.scrollTo({ left: Math.max(0, left - 24), behavior: 'smooth' });
    }
  }
}

function filteredListings() {
  let list = allListings();

  if (state.category !== '전체') {
    list = list.filter((item) => item.category === state.category);
  }

  const query = state.query.trim().toLowerCase();
  if (query) {
    list = list.filter((item) => (
      [item.title, item.brand, item.region, item.category, item.desc]
        .filter(Boolean).join(' ').toLowerCase().includes(query)
    ));
  }

  if (state.trades.size > 0) {
    list = list.filter((item) => (item.trade || []).some((t) => state.trades.has(t)));
  }

  if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else list.sort((a, b) => b.postedAt - a.postedAt);

  return list;
}

function cardHTML(item) {
  const meta = item.region ? `, ${item.region}` : '';
  return `
    <article class="listing-card" role="button" tabindex="0" data-id="${esc(item.id)}" aria-label="${esc(item.title)}, ${won(item.price)}원${esc(meta)}">
      <div class="card-thumb">
        <img src="${esc(item.image)}" alt="${esc(item.title)} 상품 이미지" loading="lazy">
      </div>
      <div class="card-body">
        <h3 class="card-title">${esc(item.title)}</h3>
        <p class="card-price">${won(item.price)}<span class="won">원</span></p>
        <div class="card-foot">
          <span class="region-time">
            ${item.region ? `<span class="region">${esc(item.region)}</span><span class="dot">·</span>` : ''}
            <span>${timeAgo(item.postedAt)}</span>
          </span>
          <span class="card-likes">${heartIcon(false)}<span>${likeCount(item)}</span></span>
        </div>
      </div>
    </article>`;
}

const EMPTY_ICON_NO_LISTINGS = `
  <svg width="44" height="44" viewBox="0 0 24 24" fill="none">
    <path d="M3.6 8.2 12 4l8.4 4.2v7.6L12 20l-8.4-4.2V8.2Z" stroke="#C4C9D0" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M3.6 8.2 12 12.4l8.4-4.2M12 12.4V20" stroke="#C4C9D0" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`;

const EMPTY_ICON_NO_RESULTS = `
  <svg width="44" height="44" viewBox="0 0 24 24" fill="none">
    <circle cx="11" cy="11" r="7" stroke="#C4C9D0" stroke-width="1.6"/>
    <path d="M16.5 16.5L21 21" stroke="#C4C9D0" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M8.5 11h5" stroke="#C4C9D0" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`;

function render() {
  const all = allListings();
  const list = filteredListings();
  const hasListings = all.length > 0;

  els.grid.innerHTML = list.map(cardHTML).join('');
  els.count.innerHTML = `총 <strong>${list.length}</strong>개`;

  /* 매물이 하나도 없으면 필터는 숨기고 첫 등록을 권한다.
     매물은 있는데 조건에 맞는 게 없을 때는 검색·필터 안내를 보여 준다. */
  els.filterBar.hidden = !hasListings;
  els.empty.hidden = list.length > 0;
  if (!els.empty.hidden) {
    els.emptyIcon.innerHTML = hasListings ? EMPTY_ICON_NO_RESULTS : EMPTY_ICON_NO_LISTINGS;
    els.emptyTitle.textContent = hasListings ? '조건에 맞는 매물이 없습니다' : '등록된 매물이 없습니다';
    els.emptyDesc.textContent = hasListings
      ? '검색어나 필터를 바꿔서 다시 찾아보세요.'
      : '첫 매물을 등록하면 사운드야드에서 바로 보입니다.';
    els.emptyAction.textContent = hasListings ? '필터 초기화' : '매물 등록하기';
    els.emptyAction.className = hasListings ? 'btn btn-outline' : 'btn btn-primary';
    els.emptyAction.dataset.mode = hasListings ? 'reset' : 'sell';
  }

  els.title.textContent = state.category === '전체' ? '전체 매물' : state.category;

  $$('.chip').forEach((chip) => {
    chip.setAttribute('aria-pressed', state.trades.has(chip.dataset.value) ? 'true' : 'false');
  });

  const hasFilters = state.category !== '전체' || state.query.trim() || state.trades.size;
  els.reset.hidden = !hasFilters;
  els.searchClear.hidden = !state.query;

  syncNav();
}

/* ------------------------------------------ 상세 페이지 ↔ 브라우저 히스토리
   매물 상세는 모달이 아니라 main 안의 별도 화면(#detail-view)으로 그린다.
   - 상세로 들어가면 주소를 ?item=<id> 로 바꾸고 엔트리를 하나 쌓아,
     뒤로가기·새로고침·링크 공유가 모두 같은 상세 화면으로 이어지게 한다.
   - 모달을 열 때도 엔트리를 하나씩 쌓고(syDepth = 열린 모달 개수) 뒤로가기를
     한 단계씩 닫기로 연결한다. 상세 위에 뜬 모달은 syItem을 물려받아 닫으면
     보던 상세 화면으로 돌아온다.
   - 화면의 X·←·Escape로 모달을 닫을 때는 쌓아 둔 엔트리를 history.go(-n)으로
     함께 정리해 유령 히스토리가 남지 않게 한다.
   - 카카오 리다이렉트 복귀(?code=...) 후의 replaceState는 기존 히스토리 상태를 보존한다. */

const HISTORY_DEPTH_KEY = 'syDepth';
const HISTORY_STACK_KEY = 'syStack';
const ROUTE_ITEM_KEY = 'syItem';   /* 이 엔트리가 보여 주는 상세 매물 id (없으면 목록) */
const ROUTE_FROM_KEY = 'syFrom';   /* 이 상세 엔트리를 목록에서 열었는지('list') */
const SITE_TITLE = '사운드야드 - 중고 음향기기·악기 거래';

let historyEntryDepth = 0;      /* 지금 위치한 엔트리에 기록된 모달 깊이 */
let historyTrimScheduled = false;
let historyRestoring = false;   /* 히스토리 복원 중에는 엔트리를 새로 쌓지 않는다 */
let currentDetailFrom = '';     /* 지금 상세 엔트리의 syFrom 값 */

function readHistoryDepth(state) {
  return state && Number.isFinite(state[HISTORY_DEPTH_KEY]) ? state[HISTORY_DEPTH_KEY] : 0;
}

function readHistoryItem(state) {
  return state && typeof state[ROUTE_ITEM_KEY] === 'string' ? state[ROUTE_ITEM_KEY] : '';
}

/* 주소창의 ?item= 값 (새로고침·직접 접속 대비) */
function urlItemId() {
  try {
    return new URL(window.location.href).searchParams.get('item') || '';
  } catch (err) {
    return '';
  }
}

/* 현재 주소에서 ?item= 만 바꾼 경로 (다른 쿼리·해시는 그대로 둔다) */
function routeUrl(itemId) {
  const url = new URL(window.location.href);
  if (itemId) url.searchParams.set('item', itemId);
  else url.searchParams.delete('item');
  const query = url.searchParams.toString();
  return url.pathname + (query ? `?${query}` : '') + url.hash;
}

/* 되돌아왔을 때 다시 열어 줄 모달 설명 */
function describeModal(el) {
  if (!el) return null;
  const entry = { modal: el.id || '' };
  if (el === els.chatModal) entry.roomId = activeRoomId;
  else if (el === els.mypageModal) entry.tab = mypageTab;
  return entry;
}

function historyPayload(depth) {
  const payload = {};
  payload[HISTORY_DEPTH_KEY] = depth;
  payload[HISTORY_STACK_KEY] = modalStack.map(describeModal).filter(Boolean);
  payload[ROUTE_ITEM_KEY] = currentDetailId || '';
  payload[ROUTE_FROM_KEY] = currentDetailFrom || '';
  return payload;
}

/* 페이지에 처음 들어왔을 때(카카오 리다이렉트 복귀 포함) 현재 엔트리를 깊이 0으로 맞춘다.
   주소에 ?item= 이 있으면 그 엔트리가 상세 화면이라는 것도 함께 기록한다. */
function initHistoryBase() {
  const itemId = currentDetailId || '';
  try {
    const state = Object.assign({}, window.history.state || {});
    state[HISTORY_DEPTH_KEY] = 0;
    state[ROUTE_ITEM_KEY] = itemId;
    if (itemId) state[ROUTE_FROM_KEY] = '';
    else delete state[ROUTE_FROM_KEY];
    delete state[HISTORY_STACK_KEY];
    window.history.replaceState(state, '', window.location.href);
  } catch (err) { /* noop */ }
  historyEntryDepth = 0;
  historyTrimScheduled = false;
}

function pushModalHistory(el) {
  if (historyRestoring) return;
  const depth = modalStack.length;
  const payload = historyPayload(depth);
  try {
    if (depth <= historyEntryDepth) {
      /* 같은 깊이에서 모달만 바뀐 경우(예: 닫자마자 다른 모달을 연 경우) 엔트리를 새로 쌓지 않는다 */
      window.history.replaceState(payload, '', window.location.href);
    } else {
      window.history.pushState(payload, '', window.location.href);
    }
    historyEntryDepth = depth;
  } catch (err) { /* 히스토리 사용이 막힌 환경에서는 화면만 동작한다 */ }
}

/* 화면에서 모달을 닫았을 때 쌓아 둔 엔트리를 같은 수만큼 되돌려 정리한다.
   한 작업 안에서 여러 모달이 닫혀도 history.go()는 한 번만 부른다. */
function scheduleHistoryTrim() {
  if (historyTrimScheduled) return;
  historyTrimScheduled = true;
  const run = () => {
    historyTrimScheduled = false;
    const diff = historyEntryDepth - modalStack.length;
    if (diff <= 0) return;
    historyEntryDepth = modalStack.length;
    try { window.history.go(-diff); } catch (err) { /* noop */ }
  };
  if (typeof Promise !== 'undefined') Promise.resolve().then(run);
  else setTimeout(run, 0);
}

function openModalFromHistoryEntry(entry) {
  if (!entry || !entry.modal) return false;
  switch (entry.modal) {
    case 'chat-modal':
      if (!entry.roomId || !state.chats.some((room) => room.id === entry.roomId)) return false;
      openChatRoom(entry.roomId);
      return els.chatModal.classList.contains('is-open');
    case 'mypage-modal':
      if (!state.user) return false;
      openMypage();
      return els.mypageModal.classList.contains('is-open');
    case 'auth-modal':
      showAuth();
      return els.authModal.classList.contains('is-open');
    case 'sell-modal':
      openSell();
      return els.sellModal.classList.contains('is-open');
    case 'inquiry-modal':
      openInquiry();
      return els.inquiryModal.classList.contains('is-open');
    default:
      return false;
  }
}

/* 앞으로가기 등으로 이전 모달 엔트리에 다시 도착했을 때 그 모달들을 되살린다 */
function restoreModalChain(chain) {
  if (!Array.isArray(chain) || !chain.length) return;
  historyRestoring = true;
  try {
    chain.forEach((entry) => openModalFromHistoryEntry(entry));
  } finally {
    historyRestoring = false;
  }
}

/* popstate: 브라우저 뒤로/앞으로가기에 화면을 맞춘다 */
function applyHistoryState(state) {
  const depth = readHistoryDepth(state);
  historyEntryDepth = depth;

  /* 이미 닫힌 모달이 스택에 남아 있으면 먼저 걷어낸다 */
  while (modalStack.length && !modalStack[modalStack.length - 1].classList.contains('is-open')) {
    modalStack.pop();
  }

  while (modalStack.length > depth) {
    closeModal(modalStack[modalStack.length - 1], { fromHistory: true });
  }

  if (modalStack.length < depth) {
    restoreModalChain(state && state[HISTORY_STACK_KEY]);
  }

  if (modalStack.length !== depth) {
    /* 되살리지 못한 경우(로그아웃·삭제된 매물 등) 현재 화면에 맞춰 히스토리를 정리한다 */
    historyEntryDepth = modalStack.length;
    try { window.history.replaceState(historyPayload(historyEntryDepth), '', window.location.href); } catch (err) { /* noop */ }
  }

  /* 목록 ↔ 상세 화면도 엔트리에 맞춰 바꿔 준다 */
  syncRoute(state);
}

/* 엔트리가 가리키는 화면(목록/상세)을 그린다. 히스토리는 건드리지 않는다. */
function syncRoute(state) {
  const itemId = state ? readHistoryItem(state) : urlItemId();
  currentDetailFrom = state ? (state[ROUTE_FROM_KEY] || '') : '';

  if (itemId) {
    if (openDetail(itemId, { fromHistory: true })) return;
    /* 삭제되었거나 없는 매물: 목록으로 되돌리고 주소를 정리한다 */
    showListView();
    try { window.history.replaceState(historyPayload(modalStack.length), '', routeUrl('')); } catch (err) { /* noop */ }
    return;
  }

  if (!els.detailView.hidden) showListView();
}

/* ------------------------------------------------------------------- modals */

function openModal(el) {
  if (!el) return;
  lastFocused = document.activeElement;
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
  modalStack = modalStack.filter((m) => m !== el);
  modalStack.push(el);
  el.style.zIndex = String(100 + modalStack.length * 10);
  document.body.style.overflow = 'hidden';
  pushModalHistory(el);
  const focusTarget = $('.modal-close', el);
  if (focusTarget) setTimeout(() => focusTarget.focus(), 30);
}

function closeModal(el, options) {
  if (!el || !el.classList.contains('is-open')) return;
  el.classList.remove('is-open');
  el.setAttribute('aria-hidden', 'true');
  modalStack = modalStack.filter((m) => m !== el);
  if (el === els.authModal) {
    pendingIntent = null;
  }
  if (!modalStack.length) {
    document.body.style.overflow = '';
    if (lastFocused && document.contains(lastFocused)) lastFocused.focus();
  }
  /* 뒤로가기로 닫히는 경우는 히스토리가 이미 이동했으므로 정리하지 않는다 */
  if (!(options && options.fromHistory)) scheduleHistoryTrim();
}

/* ------------------------------------------------------------------- detail */

function detailHTML(item) {
  const wished = state.wishlist.has(item.id);
  const initial = item.seller.name.trim().charAt(0) || '판';
  const descText = String(item.desc || '').trim();
  const descHTML = descText
    ? `<p>${esc(descText)}</p>`
    : '<p class="detail-desc-empty">등록된 상세정보가 없습니다. 판매자 연락처로 문의해 주세요.</p>';
  const manageHTML = canDeleteListing(item)
    ? `
      <div class="detail-manage">
        <button type="button" class="btn-delete" data-delete>매물 삭제</button>
        <span class="detail-manage-note">${item.custom ? '내가 등록한 매물' : '관리자 권한'}</span>
      </div>`
    : '';
  const ownNote = isOwnListing(item)
    ? `<p class="detail-chat-note">내가 등록한 매물입니다. ${state.chats.some((room) => room.listingId === item.id)
      ? '구매자와 오간 대화는 마이페이지 > 채팅중인 매물에서 볼 수 있습니다.'
      : '구매자가 채팅을 시작하면 마이페이지 > 채팅중인 매물에서 확인할 수 있습니다.'}</p>`
    : '';

  return `
    <div class="detail-media">
      <img src="${esc(item.image)}" alt="${esc(item.title)} 상품 이미지">
    </div>
    <div class="detail-body">
      <p class="detail-eyebrow">${esc(item.category)}</p>
      <h2 class="detail-title" id="detail-title">${esc(item.title)}</h2>
      <p class="detail-price">${won(item.price)}<span class="won">원</span></p>
      <div class="detail-tags">
        ${(item.trade || []).map((t) => `<span class="detail-tag">${esc(t)}</span>`).join('')}
        ${item.region ? `<span class="detail-tag">${esc(item.region)}</span>` : ''}
      </div>

      ${item.contact ? `<p class="detail-contact">연락처 <b>${esc(item.contact)}</b></p>` : ''}

      <div class="detail-stats">
        <span>조회 ${won(item.views || 0)}</span>
        <span>찜 <b id="detail-like-count">${likeCount(item)}</b></span>
        <span>${timeAgo(item.postedAt)}</span>
      </div>

      <div class="detail-actions">
        <button type="button" class="btn btn-wish${wished ? ' is-active' : ''}" data-wish aria-pressed="${wished}">
          ${heartIcon(wished)}<span>${wished ? '찜한 매물' : '찜하기'}</span>
        </button>
        <button type="button" class="btn btn-chat" data-chat>채팅하기</button>
      </div>

      ${ownNote}

      ${manageHTML}
    </div>
    <div class="detail-desc">
      <h3>상세정보</h3>
      ${descHTML}
    </div>
    <div class="detail-seller">
      <div class="seller">
        <span class="seller-avatar" aria-hidden="true">${esc(initial)}</span>
        <div class="seller-info">
          <p class="seller-name">${esc(item.seller.name)}</p>
          <p class="seller-meta">가입 ${esc(item.seller.joined)} · 거래 ${item.seller.deals}회</p>
        </div>
        <div class="seller-stats">응답률 <b>${item.seller.response}%</b><br>보통 10분 내 응답</div>
      </div>
    </div>`;
}

/* ------------------------------------------------------- 목록 ↔ 상세 화면 */

function showDetailView(item) {
  els.detailContent.innerHTML = detailHTML(item);
  els.listView.hidden = true;
  els.detailView.hidden = false;
  document.title = `${item.title} - 사운드야드`;
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function showListView() {
  const wasDetail = !els.detailView.hidden;
  currentDetailId = null;
  currentDetailFrom = '';
  els.detailView.hidden = true;
  els.listView.hidden = false;
  document.title = SITE_TITLE;
  /* 목록을 보던 위치로 돌아간다 */
  if (wasDetail) window.scrollTo({ top: listScrollY, behavior: 'auto' });
}

/* 매물 카드·마이페이지·채팅 등 어디서든 상세 화면으로 이동한다.
   상세 위에 모달(마이페이지·채팅)이 떠 있었으면 먼저 닫고, 새 히스토리 엔트리를 쌓는다
   (모달 위에서 넘어온 경우에는 그 엔트리를 상세 화면으로 바꿔 쓴다). */
function openDetail(id, options) {
  const item = allListings().find((x) => x.id === id);
  if (!item) return false;

  const opts = options || {};

  /* 뒤로/앞으로가기·새로고침 복원: 화면만 맞춘다 */
  if (opts.fromHistory) {
    const same = currentDetailId === id && !els.detailView.hidden;
    currentDetailId = id;
    /* 이미 그 매물을 보고 있으면 다시 그리지 않는다(모달을 닫고 돌아올 때 스크롤이 튀지 않게) */
    if (!same) showDetailView(item);
    return true;
  }

  const hadModals = modalStack.length > 0;
  /* 모달이 떠 있으면 그 엔트리에 적힌 syItem 이 뒤에 있던 화면(목록/상세)을 알려 준다 */
  const behindItem = hadModals ? readHistoryItem(window.history.state) : '';
  const fromList = hadModals ? !behindItem : els.detailView.hidden;

  if (hadModals) {
    [...modalStack].reverse().forEach((m) => closeModal(m, { fromHistory: true }));
    historyEntryDepth = 0;
  }

  if (els.detailView.hidden) listScrollY = window.scrollY;

  currentDetailId = id;
  currentDetailFrom = fromList ? 'list' : 'detail';
  showDetailView(item);

  const payload = historyPayload(0);
  const url = routeUrl(id);
  try {
    if (hadModals || !fromList) window.history.replaceState(payload, '', url);
    else window.history.pushState(payload, '', url);
    historyEntryDepth = 0;
  } catch (err) { /* 히스토리 사용이 막힌 환경에서는 화면만 바뀐다 */ }
  return true;
}

/* ← 목록으로: 목록에서 들어왔으면 히스토리를 되돌리고,
   주소로 바로 들어온 상세라면 목록 주소로 바꿔 목록 화면을 보여 준다. */
function backToList() {
  if (els.detailView.hidden) return;
  if (currentDetailFrom === 'list') {
    try {
      window.history.back();
      return;
    } catch (err) { /* noop */ }
  }
  showListView();
  try { window.history.replaceState(historyPayload(modalStack.length), '', routeUrl('')); } catch (err) { /* noop */ }
}

/* 같은 매물의 상세 화면을 최신 데이터로 다시 그린다 (찜·조회수 변화) */
function refreshDetail() {
  if (!currentDetailId) return;
  const item = allListings().find((x) => x.id === currentDetailId);
  if (!item) return;

  const btn = $('[data-wish]', els.detailContent);
  if (btn) {
    const wished = state.wishlist.has(item.id);
    btn.classList.toggle('is-active', wished);
    btn.setAttribute('aria-pressed', String(wished));
    btn.innerHTML = `${heartIcon(wished)}<span>${wished ? '찜한 매물' : '찜하기'}</span>`;
  }
  const count = $('#detail-like-count');
  if (count) count.textContent = likeCount(item);
}

function toggleWish(id) {
  const item = allListings().find((x) => x.id === id);
  if (!item) return;

  const wished = state.wishlist.has(id);
  if (wished) {
    state.wishlist.delete(id);
    toast('찜 목록에서 삭제했습니다.');
  } else {
    state.wishlist.add(id);
    toast('찜한 매물에 담았습니다.');
  }
  writeJSON('sy_wishlist', Array.from(state.wishlist));

  if (id === currentDetailId) refreshDetail();
  render();
  if (els.mypageModal.classList.contains('is-open')) renderMypage();
}

/* ------------------------------------------------------------------ mypage */

function myListings() {
  if (!state.user) return [];
  const uid = state.user.id;
  return state.custom.filter((item) => {
    if (uid && item.ownerId) return item.ownerId === uid;
    /* ownerId가 없는 초기 등록분은 판매자 닉네임으로 맞춘다 */
    return Boolean(item.seller && item.seller.name === state.user.name);
  });
}

function wishListings() {
  const all = allListings();
  return Array.from(state.wishlist).reverse()
    .map((id) => all.find((item) => item.id === id))
    .filter(Boolean);
}

function mypageEmptyHTML(title, desc, action) {
  return `
    <li class="mypage-empty">
      <p class="mypage-empty-title">${esc(title)}</p>
      <p class="mypage-empty-desc">${esc(desc)}</p>
      ${action || ''}
    </li>`;
}

function mypageRowHTML(item, kind) {
  const action = kind === 'wish'
    ? `<button type="button" class="mypage-action" data-mypage-unwish="${esc(item.id)}" aria-label="${esc(item.title)} 찜 해제">${heartIcon(true)}<span>해제</span></button>`
    : `<button type="button" class="mypage-action is-delete" data-mypage-delete="${esc(item.id)}" aria-label="${esc(item.title)} 삭제">삭제</button>`;
  const meta = [item.region, timeAgo(item.postedAt)].filter(Boolean).join(' · ');

  return `
    <li class="mypage-item">
      <button type="button" class="mypage-item-main" data-mypage-open="${esc(item.id)}" aria-label="${esc(item.title)} 상세 열기">
        <span class="mypage-thumb"><img src="${esc(item.image)}" alt="" loading="lazy"></span>
        <span class="mypage-item-body">
          <span class="mypage-item-title">${esc(item.title)}</span>
          <span class="mypage-item-price">${won(item.price)}<span class="won">원</span></span>
          ${meta ? `<span class="mypage-item-meta">${esc(meta)}</span>` : ''}
        </span>
      </button>
      ${action}
    </li>`;
}

function setMypageTab(tab) {
  mypageTab = tab === 'posts' ? 'posts' : tab === 'chats' ? 'chats' : 'wish';
  $$('.mypage-tab').forEach((btn) => {
    const active = btn.dataset.tab === mypageTab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  $('#mypage-panel-wish').hidden = mypageTab !== 'wish';
  $('#mypage-panel-posts').hidden = mypageTab !== 'posts';
  $('#mypage-panel-chats').hidden = mypageTab !== 'chats';
}

function renderMypage() {
  if (!state.user) return;

  const name = state.user.name || '회원';
  const admin = isAdminUser();

  els.mypageName.textContent = name;
  els.mypageAvatar.textContent = name.trim().charAt(0) || '회';
  els.mypageRole.textContent = admin ? '관리자' : '카카오 회원';
  els.mypageRole.className = `role-badge${admin ? ' is-admin' : ''}`;
  els.mypageProfile.classList.toggle('is-admin', admin);

  let sub;
  if (admin) sub = '카카오 로그인 · 관리자 모드';
  else if (state.user.demo) sub = '데모 계정 · 실제 카카오 로그인이 아닙니다';
  else sub = `${state.user.provider || '카카오'} 계정으로 로그인${state.user.email ? ` · ${state.user.email}` : ''}`;
  els.mypageSub.textContent = sub;

  const wishes = wishListings();
  const posts = myListings();
  els.wishCount.textContent = wishes.length;
  els.postsCount.textContent = posts.length;

  els.wishList.innerHTML = wishes.length
    ? wishes.map((item) => mypageRowHTML(item, 'wish')).join('')
    : mypageEmptyHTML('찜한 매물이 없습니다', '마음에 드는 매물의 하트를 눌러 여기에 모아 보세요.');

  els.postsList.innerHTML = posts.length
    ? posts.map((item) => mypageRowHTML(item, 'posts')).join('')
    : mypageEmptyHTML(
      '아직 올린 글이 없습니다',
      '헤더의 판매하기로 첫 매물을 등록해 보세요.',
      '<button type="button" class="btn btn-primary btn-sm" data-mypage-sell>판매하기</button>'
    );

  const groups = chatGroups();
  els.chatsCount.textContent = groups.length;
  els.chatList.innerHTML = groups.length
    ? groups.map(chatGroupHTML).join('')
    : mypageEmptyHTML('아직 진행 중인 채팅이 없습니다', '매물 상세에서 채팅하기를 눌러 대화를 시작해 보세요.');

  setMypageTab(mypageTab);
}

function openMypage() {
  if (!state.user) {
    showAuth();
    toast('로그인 후 마이페이지를 볼 수 있습니다.');
    return;
  }
  renderMypage();
  openModal(els.mypageModal);
}

/* --------------------------------------------------------------------- chat */

function userKey() {
  if (!state.user) return '';
  return String(state.user.id || state.user.name || '');
}

/* 매물 주인 키: 직접 등록한 매물은 ownerId, 기본 매물은 판매자 닉네임으로 구분 */
function ownerKey(item) {
  if (!item) return '';
  if (item.ownerId) return String(item.ownerId);
  return `seed:${item.seller ? item.seller.name : item.id}`;
}

function isOwnListing(item) {
  return Boolean(item && state.user && ownerKey(item) === userKey());
}

function chatListingMeta(room) {
  const item = allListings().find((x) => x.id === room.listingId);
  if (item) return { title: item.title, price: item.price, image: item.image, exists: true };
  return {
    title: room.listingTitle || '삭제된 매물',
    price: room.listingPrice || 0,
    image: room.listingImage || CATEGORY_IMAGES[CAT.ETC],
    exists: false
  };
}

function myRooms() {
  const uid = userKey();
  if (!uid) return [];
  return state.chats.filter((room) => room.sellerId === uid || room.buyerId === uid);
}

function chatCounterpart(room) {
  if (room.sellerId === userKey()) {
    return { id: room.buyerId, name: room.buyerName || '구매자', role: '구매자' };
  }
  return { id: room.sellerId, name: room.sellerName || '판매자', role: '판매자' };
}

function roomLastMessage(room) {
  return room.messages && room.messages.length ? room.messages[room.messages.length - 1] : null;
}

function readChats() {
  const raw = readJSON(CHAT_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((room) => room && room.id && room.listingId)
    .map((room) => ({ ...room, messages: Array.isArray(room.messages) ? room.messages : [] }));
}

function roomUpdatedAt(room) {
  const last = roomLastMessage(room);
  return room.updatedAt || (last ? last.createdAt : room.createdAt) || 0;
}

function saveChats() {
  return writeJSON(CHAT_KEY, state.chats);
}

function chatClock(ts) {
  return new Date(ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function chatDayKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function chatDayLabel(ts) {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (chatDayKey(ts) === chatDayKey(today.getTime())) return '오늘';
  if (chatDayKey(ts) === chatDayKey(yesterday.getTime())) return '어제';
  return new Date(ts).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
}

/* 같은 매물에 오간 대화를 매물 단위로 묶어 최근 대화순으로 정리한다. */
function chatGroups() {
  const map = new Map();
  myRooms().forEach((room) => {
    if (!map.has(room.listingId)) {
      map.set(room.listingId, { listingId: room.listingId, rooms: [], updatedAt: 0 });
    }
    const group = map.get(room.listingId);
    group.rooms.push(room);
    group.updatedAt = Math.max(group.updatedAt, roomUpdatedAt(room));
  });

  const groups = Array.from(map.values());
  groups.forEach((group) => group.rooms.sort((a, b) => roomUpdatedAt(b) - roomUpdatedAt(a)));
  groups.sort((a, b) => b.updatedAt - a.updatedAt);
  return groups;
}

function chatThreadHTML(room) {
  const peer = chatCounterpart(room);
  const last = roomLastMessage(room);
  return `
    <li class="chat-thread">
      <button type="button" data-chat-open="${esc(room.id)}" aria-label="${esc(peer.name)}님과의 대화 열기">
        <span class="chat-thread-avatar" aria-hidden="true">${esc(peer.name.trim().charAt(0) || '?')}</span>
        <span class="chat-thread-body">
          <span class="chat-thread-top"><b>${esc(peer.name)}</b><span class="chat-thread-time">${timeAgo(roomUpdatedAt(room))}</span></span>
          <span class="chat-thread-preview">${esc(last ? last.text : '아직 메시지가 없습니다')}</span>
        </span>
      </button>
    </li>`;
}

function chatGroupHTML(group) {
  const meta = chatListingMeta(group.rooms[0]);
  const latest = group.rooms[0];
  const last = roomLastMessage(latest);
  const multi = group.rooms.length > 1;
  const collapsed = collapsedChatGroups.has(group.listingId);
  const iAmSeller = latest.sellerId === userKey();
  const peerName = chatCounterpart(latest).name;
  const lastText = last ? last.text : '아직 메시지가 없습니다';
  const sub = multi ? `${peerName} 외 ${group.rooms.length - 1}명 · ${lastText}` : `${peerName} · ${lastText}`;

  return `
    <li class="chat-group${collapsed ? ' is-collapsed' : ''}">
      <button type="button" class="chat-group-head"
        ${multi
          ? `data-chat-toggle="${esc(group.listingId)}" aria-expanded="${!collapsed}" aria-label="${esc(meta.title)} 대화 ${group.rooms.length}개 펼치기"`
          : `data-chat-open="${esc(latest.id)}" aria-label="${esc(meta.title)} 대화 열기"`}>
        <span class="mypage-thumb"><img src="${esc(meta.image)}" alt="" loading="lazy"></span>
        <span class="chat-group-body">
          <span class="chat-group-title">${esc(meta.title)}</span>
          <span class="chat-group-price">${won(meta.price)}<span class="won">원</span>${iAmSeller ? '<span class="chat-tag">내 매물</span>' : ''}</span>
          <span class="chat-group-sub">${esc(sub)}</span>
        </span>
        <span class="chat-group-meta">
          <span class="chat-group-time">${timeAgo(group.updatedAt)}</span>
          ${multi ? `<span class="chat-count">대화 ${group.rooms.length}</span>` : ''}
        </span>
      </button>
      ${multi ? `<ul class="chat-threads"${collapsed ? ' hidden' : ''}>${group.rooms.map(chatThreadHTML).join('')}</ul>` : ''}
    </li>`;
}

function chatLogHTML(room) {
  const uid = userKey();
  if (!room.messages.length) {
    return `
      <div class="chat-empty">
        <p class="chat-empty-title">아직 메시지가 없습니다</p>
        <p class="chat-empty-desc">${esc(chatCounterpart(room).name)}님에게 첫 메시지를 보내 대화를 시작해 보세요.</p>
      </div>`;
  }

  const blocks = [];
  let day = '';
  let prevSender = '';

  room.messages.forEach((msg) => {
    const key = chatDayKey(msg.createdAt);
    if (key !== day) {
      day = key;
      prevSender = '';
      blocks.push(`<div class="chat-day"><span>${esc(chatDayLabel(msg.createdAt))}</span></div>`);
    }

    const mine = msg.senderId === uid;
    const nameHTML = !mine && prevSender !== msg.senderId
      ? `<span class="chat-msg-name">${esc(msg.senderName || '')}</span>`
      : '';
    prevSender = msg.senderId;

    blocks.push(`
      <div class="chat-msg${mine ? ' is-mine' : ''}">
        ${nameHTML}
        <div class="chat-bubble">${esc(msg.text)}</div>
        <span class="chat-msg-time">${chatClock(msg.createdAt)}</span>
      </div>`);
  });

  return blocks.join('');
}

function scrollChatToEnd() {
  if (els.chatLog) els.chatLog.scrollTop = els.chatLog.scrollHeight;
}

function renderChatRoom() {
  const room = state.chats.find((r) => r.id === activeRoomId);
  if (!room) return;

  const meta = chatListingMeta(room);
  const peer = chatCounterpart(room);

  els.chatListingThumb.src = meta.image;
  els.chatListingThumb.alt = meta.title;
  els.chatListingTitle.textContent = meta.title;
  els.chatListingPrice.textContent = `${won(meta.price)}원`;
  els.chatPeerName.textContent = peer.name;
  els.chatPeerRole.textContent = peer.role;
  els.chatLog.innerHTML = chatLogHTML(room);
}

function openChatRoom(roomId) {
  const room = state.chats.find((r) => r.id === roomId);
  if (!room) return;

  activeRoomId = roomId;
  renderChatRoom();
  openModal(els.chatModal);

  setTimeout(() => {
    scrollChatToEnd();
    if (window.innerWidth > 760) els.chatInput.focus();
  }, 60);
}

/* 매물 상세의 [채팅하기] — 구매자는 매물당 하나의 대화방을 열고, 판매자는 받은 대화를 연다. */
function openChatForListing(listingId) {
  const item = allListings().find((x) => x.id === listingId);
  if (!item) {
    toast('삭제된 매물입니다.');
    return;
  }
  if (!state.user) {
    pendingIntent = 'chat';
    showAuth();
    toast('로그인 후 판매자와 채팅할 수 있습니다.');
    return;
  }

  const uid = userKey();
  const rooms = state.chats
    .filter((room) => room.listingId === item.id && (room.sellerId === uid || room.buyerId === uid))
    .sort((a, b) => roomUpdatedAt(b) - roomUpdatedAt(a));

  if (ownerKey(item) === uid) {
    if (!rooms.length) {
      toast('내가 등록한 매물입니다. 구매자가 채팅을 시작하면 마이페이지 > 채팅중인 매물에서 확인할 수 있습니다.');
      return;
    }
    if (rooms.length === 1) {
      openChatRoom(rooms[0].id);
      return;
    }
    collapsedChatGroups.delete(item.id);
    mypageTab = 'chats';
    renderMypage();
    if (!els.mypageModal.classList.contains('is-open')) openModal(els.mypageModal);
    return;
  }

  let room = state.chats.find((r) => r.listingId === item.id && r.buyerId === uid) || null;
  if (!room) {
    room = {
      id: `room-${Date.now()}`,
      listingId: item.id,
      listingTitle: item.title,
      listingPrice: item.price,
      listingImage: item.image,
      sellerId: ownerKey(item),
      sellerName: item.seller ? item.seller.name : '판매자',
      buyerId: uid,
      buyerName: state.user.name || '회원',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: []
    };
    state.chats.push(room);
    saveChats();
  }
  openChatRoom(room.id);
}

function sendChatMessage(event) {
  if (event) event.preventDefault();

  const room = state.chats.find((r) => r.id === activeRoomId);
  if (!room || !state.user) return;

  const text = els.chatInput.value.trim();
  if (!text) {
    els.chatInput.focus();
    return;
  }

  const message = {
    id: `m-${Date.now()}`,
    senderId: userKey(),
    senderName: state.user.name || '회원',
    text: text.slice(0, CHAT_TEXT_MAX),
    createdAt: Date.now()
  };

  room.messages.push(message);
  room.updatedAt = message.createdAt;

  if (!saveChats()) {
    room.messages.pop();
    toast('브라우저 저장 공간이 부족해 메시지를 보내지 못했습니다.');
    return;
  }

  els.chatInput.value = '';
  renderChatRoom();
  scrollChatToEnd();
  if (els.mypageModal.classList.contains('is-open')) renderMypage();
}

function openChatListingDetail() {
  const room = state.chats.find((r) => r.id === activeRoomId);
  if (!room) return;

  const item = allListings().find((x) => x.id === room.listingId);
  if (!item) {
    toast('삭제된 매물입니다.');
    return;
  }

  /* 채팅 모달을 닫고 해당 매물 상세 화면으로 이동한다 */
  openDetail(item.id);
}

/* ------------------------------------------------------------------ delete */

function deleteListing(id) {
  const item = allListings().find((x) => x.id === id);
  if (!item) return;
  if (!canDeleteListing(item)) {
    toast('삭제 권한이 없습니다.');
    return;
  }
  if (!window.confirm(`“${item.title}” 매물을 삭제할까요?`)) return;

  if (item.custom) {
    const next = state.custom.filter((x) => x.id !== id);
    if (!writeJSON('sy_custom_listings', next)) {
      toast('브라우저 저장 공간이 부족해 삭제하지 못했습니다.');
      return;
    }
    state.custom = next;
  } else {
    state.deleted.add(id);
    writeJSON('sy_deleted_listings', Array.from(state.deleted));
  }

  if (state.wishlist.delete(id)) writeJSON('sy_wishlist', Array.from(state.wishlist));

  if (currentDetailId === id) {
    /* 보고 있던 매물을 지웠으면 목록으로 돌아가고 주소도 정리한다 */
    const depth = modalStack.length;
    showListView();
    try { window.history.replaceState(historyPayload(depth), '', routeUrl('')); } catch (err) { /* noop */ }
    historyEntryDepth = depth;
  }
  render();
  if (els.mypageModal.classList.contains('is-open')) renderMypage();
  toast('매물이 삭제되었습니다.');
}

/* --------------------------------------------------------------------- auth */

function showAuth() {
  openModal(els.authModal);
  const kakao = $('#kakao-login');
  if (kakao) setTimeout(() => kakao.focus(), 60);
}

function renderHeader() {
  const loggedIn = Boolean(state.user);
  els.authBtn.hidden = loggedIn;
  els.userMenu.hidden = !loggedIn;

  if (loggedIn) {
    const name = state.user.name || '회원';
    els.userName.textContent = name;
    els.userAvatar.textContent = name.trim().charAt(0) || '회';
    els.userMenu.setAttribute('aria-label', `${name}님 마이페이지 열기`);
  }
  els.userMenu.classList.toggle('is-admin', loggedIn && isAdminUser());
}

function loginUser(user, message) {
  state.user = user;
  writeJSON('sy_user', user);
  syncAdminMode();
  renderHeader();

  const intent = pendingIntent;
  pendingIntent = null;
  closeModal(els.authModal);
  toast(message || `${user.name}님, 로그인되었습니다.`);

  if (intent === 'sell') {
    setTimeout(openSell, 180);
  } else if (intent === 'chat' && currentDetailId) {
    setTimeout(() => openChatForListing(currentDetailId), 160);
  }
}

function loginWithProvider(provider) {
  loginUser(
    {
      id: 'demo-soundlover',
      name: '사운드러버',
      email: 'soundlover@soundyard.kr',
      provider,
      role: 'member',
      demo: true
    },
    `${provider} 계정으로 로그인되었습니다. (데모)`
  );
}

function logoutUser() {
  const sdk = kakaoSdk();
  const kakaoToken = Boolean(sdk && sdk.isInitialized() && sdk.Auth.getAccessToken());

  state.user = null;
  try { localStorage.removeItem('sy_user'); } catch (err) { /* noop */ }
  renderHeader();
  renderInquiries();
  closeModal(els.chatModal);
  closeModal(els.mypageModal);

  /* SDK에 할당된 카카오 토큰도 서버에서 폐기한다 */
  if (kakaoToken) {
    sdk.Auth.logout().catch((err) => console.warn('[SoundYard] 카카오 토큰 폐기 실패', err));
  }

  toast('로그아웃되었습니다.');
}

/* --------------------------------------------------------------- kakao sdk */

const KAKAO_INTENT_KEY = 'sy_kakao_intent';

function kakaoRedirectUri() {
  if (KAKAO_CONFIG.redirectUri) return KAKAO_CONFIG.redirectUri;
  if (window.location.protocol === 'file:') {
    return window.location.href.split('?')[0].split('#')[0];
  }
  const path = window.location.pathname.replace(/index\.html$/, '');
  return window.location.origin + path;
}

function kakaoSdk() {
  const sdk = window.Kakao;
  return sdk && typeof sdk.init === 'function' ? sdk : null;
}

function initKakao() {
  if (!KAKAO_CONFIG.jsKey) return null;
  const sdk = kakaoSdk();
  if (!sdk) {
    console.error('[SoundYard] 카카오 SDK 스크립트를 불러오지 못했습니다. index.html의 SDK 스크립트 태그를 확인하세요.');
    return null;
  }
  if (!sdk.isInitialized()) {
    try {
      sdk.init(KAKAO_CONFIG.jsKey);
    } catch (err) {
      console.error('[SoundYard] Kakao.init 실패', err);
      return null;
    }
  }
  return sdk.isInitialized() ? sdk : null;
}

function setKakaoNote(message, tone) {
  if (!els.kakaoNote) return;
  els.kakaoNote.hidden = !message;
  els.kakaoNote.textContent = message || '';
  els.kakaoNote.dataset.tone = tone || '';
}

function showKakaoError(message) {
  if (!els.kakaoError) return;
  els.kakaoError.textContent = message || '';
  els.kakaoError.hidden = !message;
}

/* 콘솔에 카카오 디벨로퍼스에서 확인해야 할 설정을 그대로 찍어 둔다 */
function kakaoSetupGuide(reason) {
  const lines = [
    `[SoundYard] 카카오 로그인 실패: ${reason}`,
    '카카오 디벨로퍼스 설정을 확인하세요.',
    `  1) JavaScript 키 → app.js KAKAO_CONFIG.jsKey (현재 ${KAKAO_CONFIG.jsKey ? '입력됨' : '비어 있음'})`,
    `  2) 토큰 교환 client_id는 JavaScript 키 사용 (REST API 키 입력 여부: ${KAKAO_CONFIG.restKey ? '입력됨' : '비어 있음'} · 교환에는 불필요)`,
    `  3) 플랫폼 > Web > 사이트 도메인에 ${kakaoRedirectUri()} 의 오리진 등록`,
    `  4) 카카오 로그인 > Redirect URI에 ${kakaoRedirectUri()} 를 정확히 같은 값으로 등록`,
    '  5) 카카오 로그인 > 일반 > 카카오 로그인 활성화 ON',
    '  6) 카카오 로그인 > 보안 > Client Secret 사용 안 함 (정적 페이지는 브라우저가 직접 토큰을 교환)',
    '  7) 동의항목 > 카카오계정(닉네임) 사용 설정'
  ];
  console.error(lines.join('\n'));
}

function initKakaoMode() {
  if (!KAKAO_CONFIG.jsKey) {
    console.info('[SoundYard] 카카오 로그인: 데모 모드 — KAKAO_CONFIG.jsKey가 비어 있어 "사운드러버" 데모 계정으로 로그인합니다.');
    setKakaoNote('데모 모드 · 카카오 JS 키가 아직 등록되지 않았습니다', 'demo');
    return;
  }

  const sdk = initKakao();
  if (!sdk) {
    setKakaoNote('카카오 SDK 초기화 실패 · 콘솔을 확인해 주세요', 'warn');
    return;
  }

  console.info('[SoundYard] 카카오 로그인: 실제 SDK 모드', {
    redirectUri: kakaoRedirectUri(),
    tokenClientId: 'jsKey'
  });

  setKakaoNote('');
}

function saveKakaoIntent() {
  if (!pendingIntent) return;
  try {
    sessionStorage.setItem(KAKAO_INTENT_KEY, JSON.stringify({
      intent: pendingIntent,
      detailId: currentDetailId
    }));
  } catch (err) { /* noop */ }
}

/* 카카오 리다이렉트를 거치면 메모리 상태가 날아가므로 세션에 담아 둔 의도를 되살린다 */
function restoreKakaoIntent() {
  try {
    const raw = sessionStorage.getItem(KAKAO_INTENT_KEY);
    sessionStorage.removeItem(KAKAO_INTENT_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.intent === 'chat' && saved.detailId) openDetail(saved.detailId);
    pendingIntent = saved.intent || null;
  } catch (err) { /* noop */ }
}

function stripKakaoQuery() {
  const url = new URL(window.location.href);
  ['code', 'state', 'error', 'error_description'].forEach((key) => url.searchParams.delete(key));
  const query = url.searchParams.toString();
  /* 히스토리 상태(syDepth 등)는 그대로 두고 주소만 바꿔 모달 히스토리 연동과 충돌하지 않게 한다 */
  window.history.replaceState(window.history.state || {}, '', url.pathname + (query ? `?${query}` : '') + url.hash);
}

function startKakaoLogin() {
  /* 키 미등록: 기존 데모 로그인 */
  if (!KAKAO_CONFIG.jsKey) {
    loginWithProvider('카카오');
    return;
  }

  const sdk = initKakao();
  if (!sdk) {
    showKakaoError('카카오 SDK를 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.');
    return;
  }
  showKakaoError('');
  saveKakaoIntent();
  try {
    sdk.Auth.authorize({ redirectUri: kakaoRedirectUri() });
  } catch (err) {
    showKakaoError('카카오 로그인을 시작하지 못했습니다. 콘솔을 확인해 주세요.');
    kakaoSetupGuide((err && err.message) || String(err));
  }
}

/* 인가 코드 → 토큰 교환 (정적 페이지라 브라우저에서 직접 호출, Client Secret 꺼진 앱 전용)
   Kakao.Auth.authorize()가 JavaScript 키로 인가 코드를 발급하므로 토큰 교환도 같은 JavaScript 키를 client_id로 보낸다. */
async function requestKakaoToken(code) {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: KAKAO_CONFIG.jsKey,
    redirect_uri: kakaoRedirectUri(),
    code
  });

  const res = await fetch('https://kauth.kakao.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
    body: body.toString()
  });
  const data = await res.json().catch(() => ({}));

  if (!res.ok || !data.access_token) {
    const reason = data.error_description || data.error || `HTTP ${res.status}`;
    throw new Error(reason);
  }
  return data;
}

async function requestKakaoProfile(accessToken) {
  const sdk = initKakao();
  if (!sdk) throw new Error('카카오 SDK 초기화 실패');

  sdk.Auth.setAccessToken(accessToken);
  const me = await sdk.API.request({ url: '/v2/user/me' });
  const account = me.kakao_account || {};
  const profile = account.profile || me.properties || {};
  const nickname = String(profile.nickname || '').trim() || '카카오 회원';

  return {
    id: me.id,
    nickname,
    email: account.email || '',
    image: profile.profile_image_url || profile.thumbnail_image || ''
  };
}

function openAuthWithKakaoError(message) {
  showKakaoError(message);
  openModal(els.authModal);
}

/* 페이지 로드 시 ?code= / ?error= 를 확인해 카카오 로그인을 마무리한다 */
async function completeKakaoLogin() {
  if (!KAKAO_CONFIG.jsKey) return false;

  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const error = params.get('error');
  if (!code && !error) return false;

  const description = params.get('error_description') || '';
  stripKakaoQuery();

  if (error) {
    const message = error === 'KOE320'
      ? '카카오 로그인을 취소했습니다.'
      : `카카오 로그인에 실패했습니다. (${error}${description ? ` · ${description}` : ''})`;
    console.warn('[SoundYard] 카카오 인가 요청 실패', { error, description });
    openAuthWithKakaoError(message);
    return true;
  }

  try {
    const token = await requestKakaoToken(code);
    const profile = await requestKakaoProfile(token.access_token);
    const admin = isAdminKakaoId(profile.id);
    restoreKakaoIntent();
    loginUser(
      {
        id: `kakao-${profile.id}`,
        name: profile.nickname,
        email: profile.email,
        provider: '카카오',
        role: admin ? 'admin' : 'member'
      },
      `${profile.nickname}님, 카카오 계정으로 로그인되었습니다.`
    );
  } catch (err) {
    const reason = (err && err.message) || '알 수 없는 오류';
    openAuthWithKakaoError(`카카오 로그인을 완료하지 못했습니다. (${reason})`);
    kakaoSetupGuide(reason);
  }
  return true;
}

/* --------------------------------------------------------------------- sell */

const PHOTO_MAX_EDGE = 1200;
const PHOTO_QUALITY = 0.8;
const PHOTO_MAX_BYTES = 20 * 1024 * 1024;

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  return `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

function dataUrlBytes(dataUrl) {
  const base64 = String(dataUrl).split(',')[1] || '';
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('이미지 파일을 읽을 수 없습니다.'));
    };
    img.src = url;
  });
}

/* 브라우저 canvas로 긴 변 1200px까지 줄이고 WebP(0.8)로 변환한다. */
async function compressPhoto(file) {
  const { img, url } = await loadImageFile(file);
  const width0 = img.naturalWidth || img.width;
  const height0 = img.naturalHeight || img.height;
  if (!width0 || !height0) {
    URL.revokeObjectURL(url);
    throw new Error('이미지 크기를 확인할 수 없습니다.');
  }

  const scale = Math.min(1, PHOTO_MAX_EDGE / Math.max(width0, height0));
  const width = Math.max(1, Math.round(width0 * scale));
  const height = Math.max(1, Math.round(height0 * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  /* 투명 PNG도 WebP/JPEG에서 검게 나오지 않도록 흰 배경을 깐다 */
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  URL.revokeObjectURL(url);

  let dataUrl = canvas.toDataURL('image/webp', PHOTO_QUALITY);
  let type = 'image/webp';
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', PHOTO_QUALITY);
    type = 'image/jpeg';
  }

  return {
    dataUrl,
    type,
    width,
    height,
    originalBytes: file.size,
    bytes: dataUrlBytes(dataUrl),
    fileName: file.name
  };
}

function setPhotoStatus(message) {
  els.photoStatus.hidden = !message;
  els.photoStatus.textContent = message || '';
}

function resetPhoto() {
  pendingPhoto = null;
  photoBusy = false;
  els.sellPhoto.value = '';
  els.photoPreview.hidden = true;
  els.photoPreviewImg.removeAttribute('src');
  els.photoDrop.hidden = false;
  els.photoRemove.hidden = true;
  setPhotoStatus('');
}

function showPhotoResult(photo) {
  pendingPhoto = photo;
  els.photoPreviewImg.src = photo.dataUrl;
  els.photoPreview.hidden = false;
  els.photoDrop.hidden = true;
  els.photoRemove.hidden = false;

  const saving = photo.originalBytes
    ? Math.round((1 - photo.bytes / photo.originalBytes) * 100)
    : 0;
  const label = photo.type === 'image/webp' ? 'WebP' : 'JPEG (WebP 미지원 브라우저)';
  const dimension = `${photo.width}×${photo.height}`;
  const change = saving > 0
    ? `${formatBytes(photo.originalBytes)} → ${formatBytes(photo.bytes)} (${saving}% 감소)`
    : `${formatBytes(photo.bytes)}`;
  setPhotoStatus(`${label} 변환 완료 · ${change} · ${dimension}px`);
}

async function handlePhotoChange(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  els.sellPhoto.value = '';
  if (!file.type.startsWith('image/')) {
    setPhotoStatus('');
    els.sellError.textContent = '이미지 파일만 첨부할 수 있습니다.';
    els.sellError.hidden = false;
    return;
  }
  if (file.size > PHOTO_MAX_BYTES) {
    els.sellError.textContent = `사진 용량이 너무 큽니다. ${formatBytes(PHOTO_MAX_BYTES)} 이하 파일을 선택해 주세요.`;
    els.sellError.hidden = false;
    return;
  }

  els.sellError.hidden = true;
  photoBusy = true;
  els.photoDrop.classList.add('is-busy');
  setPhotoStatus('사진을 WebP로 압축하는 중…');

  try {
    const photo = await compressPhoto(file);
    showPhotoResult(photo);
  } catch (err) {
    resetPhoto();
    els.sellError.textContent = err && err.message ? err.message : '사진을 변환하지 못했습니다. 다른 사진으로 시도해 주세요.';
    els.sellError.hidden = false;
  } finally {
    photoBusy = false;
    els.photoDrop.classList.remove('is-busy');
  }
}

function openSell() {
  if (!state.user) {
    pendingIntent = 'sell';
    showAuth();
    toast('로그인 후 판매할 수 있습니다.');
    return;
  }
  els.sellForm.reset();
  els.sellError.hidden = true;
  resetPhoto();
  openModal(els.sellModal);
}

function formatPriceInput(event) {
  const digits = event.target.value.replace(/\D/g, '').slice(0, 9);
  event.target.value = digits ? Number(digits).toLocaleString('ko-KR') : '';
}

function handleSell(event) {
  event.preventDefault();

  const category = els.sellCategory.value;
  const title = $('#sell-title').value.trim();
  const price = Number(els.sellPrice.value.replace(/\D/g, ''));
  const contact = els.sellContact.value.trim();
  const description = els.sellDescription.value.trim();

  const fail = (message, field) => {
    els.sellError.textContent = message;
    els.sellError.hidden = false;
    if (field) field.focus();
  };

  if (!category) return fail('카테고리를 선택해 주세요.', els.sellCategory);
  if (title.length < 2) return fail('품명을 2자 이상 입력해 주세요.', $('#sell-title'));
  if (!price) return fail('가격을 입력해 주세요.', els.sellPrice);
  if (contact.length < 5) return fail('연락처를 입력해 주세요.', els.sellContact);
  if (photoBusy) return fail('사진 변환이 끝난 뒤에 등록해 주세요.', els.sellPhoto);

  const item = {
    id: `u-${Date.now()}`,
    ownerId: state.user.id || state.user.name,
    title,
    category,
    price,
    trade: [],
    region: '',
    contact,
    postedAt: Date.now(),
    likes: 0,
    views: 0,
    seller: {
      name: state.user.name,
      joined: `${new Date().getFullYear()}.${String(new Date().getMonth() + 1).padStart(2, '0')}`,
      deals: 0,
      response: 100
    },
    desc: description,
    image: pendingPhoto ? pendingPhoto.dataUrl : (CATEGORY_IMAGES[category] || CATEGORY_IMAGES[CAT.ETC]),
    photoType: pendingPhoto ? pendingPhoto.type : null,
    custom: true
  };

  state.custom.unshift(item);
  const stored = writeJSON('sy_custom_listings', state.custom);
  if (!stored) {
    state.custom.shift();
    fail('브라우저 저장 공간이 부족해 등록하지 못했습니다. 사진을 작게 바꾸거나 다른 매물을 정리한 뒤 다시 시도해 주세요.');
    return;
  }

  const photoSummary = pendingPhoto && pendingPhoto.type === 'image/webp'
    ? ` (사진 WebP ${formatBytes(pendingPhoto.bytes)})`
    : '';

  closeModal(els.sellModal);
  resetAll(true);
  render();
  toast(`매물이 등록되었습니다.${photoSummary}`);

  window.scrollTo({ top: 0, behavior: 'smooth' });

  requestAnimationFrame(() => {
    const card = $(`.listing-card[data-id="${item.id}"]`);
    if (card) {
      card.classList.add('is-new');
      clearTimeout(newCardTimer);
      newCardTimer = setTimeout(() => card.classList.remove('is-new'), 2600);
    }
  });
}

/* --------------------------------------------------------- inquiry board */

function formatInquiryDate(ts) {
  return new Date(ts).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
}

function renderInquiries() {
  const admin = isAdminUser();
  const list = state.inquiries.slice().sort((a, b) => b.createdAt - a.createdAt);

  els.adminState.textContent = admin
    ? '관리자 모드 · 문의 제목과 내용이 모두 표시됩니다'
    : '비밀글 보호 중 · 관리자 계정 로그인 시 열람 가능';
  els.adminBar.classList.toggle('is-admin', admin);

  if (!list.length) {
    els.inquiryList.innerHTML = '<li class="inquiry-empty">아직 등록된 문의가 없습니다.</li>';
    return;
  }

  els.inquiryList.innerHTML = list.map((item) => {
    if (!admin) {
      return `
        <li class="inquiry-item is-locked">
          <div class="inquiry-row">
            <span class="inquiry-lock" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><rect x="5" y="10" width="14" height="10" rx="2" stroke="#6B7280" stroke-width="1.8"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="#6B7280" stroke-width="1.8"/></svg>
            </span>
            <span class="inquiry-title">비밀글입니다 (관리자만 열람 가능)</span>
            <span class="inquiry-date">${formatInquiryDate(item.createdAt)}</span>
          </div>
          <p class="inquiry-meta">작성자 비공개</p>
        </li>`;
    }
    return `
      <li class="inquiry-item is-admin-view">
        <div class="inquiry-row">
          <span class="inquiry-title">${esc(item.title)}</span>
          <span class="inquiry-date">${formatInquiryDate(item.createdAt)}</span>
        </div>
        <p class="inquiry-meta">${esc(item.contact)} · 관리자 열람</p>
        <p class="inquiry-body">${esc(item.body)}</p>
      </li>`;
  }).join('');
}

function openInquiry() {
  els.inquiryForm.hidden = true;
  els.inquiryError.hidden = true;
  els.inquiryWriteToggle.hidden = false;
  renderInquiries();
  openModal(els.inquiryModal);
}

function submitInquiry(event) {
  event.preventDefault();
  const title = $('#inquiry-title').value.trim();
  const contact = $('#inquiry-contact').value.trim();
  const body = $('#inquiry-body').value.trim();

  const fail = (message, field) => {
    els.inquiryError.textContent = message;
    els.inquiryError.hidden = false;
    if (field) field.focus();
  };

  if (title.length < 2) return fail('제목을 2자 이상 입력해 주세요.', $('#inquiry-title'));
  if (contact.length < 2) return fail('작성자 또는 연락처를 입력해 주세요.', $('#inquiry-contact'));
  if (body.length < 2) return fail('문의 내용을 입력해 주세요.', $('#inquiry-body'));

  state.inquiries.unshift({
    id: `q-${Date.now()}`,
    title,
    contact,
    body,
    createdAt: Date.now()
  });
  if (!writeJSON(INQUIRY_KEY, state.inquiries)) {
    state.inquiries.shift();
    return fail('브라우저 저장 공간이 부족해 문의를 등록하지 못했습니다.');
  }

  els.inquiryForm.reset();
  els.inquiryForm.hidden = true;
  els.inquiryWriteToggle.hidden = false;
  els.inquiryError.hidden = true;
  renderInquiries();
  toast('문의가 등록되었습니다. 관리자만 열람할 수 있습니다.');
}

/* ------------------------------------------------------------------ controls */

function resetAll(clearSort = true) {
  state.category = '전체';
  state.query = '';
  state.trades.clear();
  if (clearSort) state.sort = 'latest';
  els.search.value = '';
  els.searchClear.hidden = true;
  els.sort.value = state.sort;
}

function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('is-show'), 2400);
}

/* ---------------------------------------------------------------------- init */

function init() {
  /* 제거된 '관리자 테스트 로그인' 계정으로 남아 있는 세션은 정리한다 */
  if (state.user && state.user.id === 'admin') {
    state.user = null;
    try { localStorage.removeItem('sy_user'); } catch (err) { /* noop */ }
  }

  buildNav();

  /* 주소의 ?item= 을 먼저 읽어 두면 initHistoryBase가 엔트리를 상세 화면으로 기록한다 */
  currentDetailId = urlItemId() || null;
  currentDetailFrom = '';

  /* 브라우저/안드로이드 뒤로가기를 모달 닫기·목록 복귀로 연결한다 */
  initHistoryBase();
  window.addEventListener('popstate', (event) => applyHistoryState(event.state));
  els.sellCategory.insertAdjacentHTML(
    'beforeend',
    CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')
  );

  renderHeader();
  syncAdminMode();
  render();

  /* 주소에 ?item= 이 있으면(새로고침·공유 링크) 바로 상세 화면을 연다 */
  if (currentDetailId) {
    if (!openDetail(currentDetailId, { fromHistory: true })) {
      currentDetailId = null;
      showListView();
      try { window.history.replaceState(historyPayload(0), '', routeUrl('')); } catch (err) { /* noop */ }
    }
  }

  /* 상세 페이지의 ← 목록으로 */
  els.detailBack.addEventListener('click', backToList);

  /* 로고(사운드야드 홈)를 누르면 상세 페이지에서는 목록으로 돌아온다 */
  $('.logo').addEventListener('click', (event) => {
    if (els.detailView.hidden) return;
    event.preventDefault();
    backToList();
    state.category = '전체';
    state.query = '';
    els.search.value = '';
    render();
  });

  /* category nav */
  els.nav.addEventListener('click', (event) => {
    const btn = event.target.closest('.cat-btn');
    if (!btn) return;
    if (!els.detailView.hidden) backToList();
    state.category = btn.dataset.category;
    render();
  });

  /* search */
  els.search.addEventListener('input', (event) => {
    if (!els.detailView.hidden) backToList();
    state.query = event.target.value;
    render();
  });

  els.search.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') event.preventDefault();
  });

  $('#search-form').addEventListener('submit', (event) => event.preventDefault());

  els.searchClear.addEventListener('click', () => {
    if (!els.detailView.hidden) backToList();
    state.query = '';
    els.search.value = '';
    els.search.focus();
    render();
  });

  /* filters */
  $$('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const value = chip.dataset.value;
      if (state.trades.has(value)) state.trades.delete(value);
      else state.trades.add(value);
      render();
    });
  });

  els.sort.addEventListener('change', (event) => {
    state.sort = event.target.value;
    render();
  });

  els.reset.addEventListener('click', () => {
    resetAll();
    render();
  });

  $('#empty-action').addEventListener('click', (event) => {
    if (event.currentTarget.dataset.mode === 'sell') {
      openSell();
      return;
    }
    resetAll();
    render();
  });

  /* listing open + wish */
  const openFromTarget = (target) => {
    const card = target.closest('.listing-card');
    if (card) openDetail(card.dataset.id);
  };

  els.grid.addEventListener('click', (event) => openFromTarget(event.target));
  els.grid.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (!event.target.closest('.listing-card')) return;
    event.preventDefault();
    openFromTarget(event.target);
  });

  /* detail actions */
  els.detailContent.addEventListener('click', (event) => {
    if (event.target.closest('[data-wish]')) {
      if (currentDetailId) toggleWish(currentDetailId);
      return;
    }

    if (event.target.closest('[data-delete]')) {
      if (currentDetailId) deleteListing(currentDetailId);
      return;
    }

    if (event.target.closest('[data-chat]')) {
      if (currentDetailId) openChatForListing(currentDetailId);
      return;
    }
  });

  /* auth */
  $('#auth-btn').addEventListener('click', () => showAuth());
  $('#kakao-login').addEventListener('click', startKakaoLogin);

  /* mypage */
  els.userMenu.addEventListener('click', openMypage);
  els.mypageLogout.addEventListener('click', logoutUser);
  els.mypageModal.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-tab]');
    if (tab) {
      setMypageTab(tab.dataset.tab);
      return;
    }

    const sell = event.target.closest('[data-mypage-sell]');
    if (sell) {
      closeModal(els.mypageModal);
      setTimeout(openSell, 120);
      return;
    }

    const toggle = event.target.closest('[data-chat-toggle]');
    if (toggle) {
      const id = toggle.dataset.chatToggle;
      if (collapsedChatGroups.has(id)) collapsedChatGroups.delete(id);
      else collapsedChatGroups.add(id);
      renderMypage();
      return;
    }

    const chatOpen = event.target.closest('[data-chat-open]');
    if (chatOpen) {
      openChatRoom(chatOpen.dataset.chatOpen);
      return;
    }

    const open = event.target.closest('[data-mypage-open]');
    if (open) {
      openDetail(open.dataset.mypageOpen);
      return;
    }

    const unwish = event.target.closest('[data-mypage-unwish]');
    if (unwish) {
      toggleWish(unwish.dataset.mypageUnwish);
      return;
    }

    const remove = event.target.closest('[data-mypage-delete]');
    if (remove) {
      deleteListing(remove.dataset.mypageDelete);
    }
  });

  /* sell */
  els.sellBtn.addEventListener('click', openSell);
  els.sellForm.addEventListener('submit', handleSell);
  els.sellPrice.addEventListener('input', formatPriceInput);
  els.sellPhoto.addEventListener('change', handlePhotoChange);
  els.photoRemove.addEventListener('click', () => {
    resetPhoto();
    els.sellPhoto.focus();
  });

  /* inquiry board */
  $('#inquiry-btn').addEventListener('click', openInquiry);
  $('#footer-inquiry').addEventListener('click', (event) => {
    event.preventDefault();
    openInquiry();
  });
  els.inquiryWriteToggle.addEventListener('click', () => {
    els.inquiryForm.hidden = false;
    els.inquiryWriteToggle.hidden = true;
    els.inquiryError.hidden = true;
    $('#inquiry-title').focus();
  });
  $('#inquiry-cancel').addEventListener('click', () => {
    els.inquiryForm.reset();
    els.inquiryForm.hidden = true;
    els.inquiryWriteToggle.hidden = false;
    els.inquiryError.hidden = true;
  });
  els.inquiryForm.addEventListener('submit', submitInquiry);


  /* chat */
  $('#chat-back').addEventListener('click', () => {
    closeModal(els.chatModal);
    if (els.mypageModal.classList.contains('is-open')) renderMypage();
  });
  $('#chat-listing').addEventListener('click', openChatListingDetail);
  els.chatForm.addEventListener('submit', sendChatMessage);

  /* modal close */
  document.addEventListener('click', (event) => {
    const closer = event.target.closest('[data-close]');
    if (!closer) return;
    closeModal(closer.closest('.modal'));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const top = modalStack[modalStack.length - 1];
    if (top) closeModal(top);
    else if (!els.detailView.hidden) backToList();
  });

  /* inert placeholder links */
  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-noop]');
    if (link) {
      event.preventDefault();
      toast('데모 화면에서는 지원하지 않는 기능입니다.');
    }
  });

  /* 카카오 로그인 모드 표시 + 리다이렉트 복귀 처리 */
  initKakaoMode();
  completeKakaoLogin();
}

init();
