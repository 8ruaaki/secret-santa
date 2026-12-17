/* =====================================================================
 * 北極通販 アプリ本体
 * 設定値（GASのURL・商品マスタ・画像パス）は config.js にあります。
 * ===================================================================== */
(function () {
  'use strict';

  // ---------- 状態 ----------
  const state = {
    entered: false,
    cart: {},          // { '01': 2, '05': 1 }
    submitting: false,
  };

  const $ = (sel) => document.querySelector(sel);
  const usedCoins = () => Object.values(state.cart).reduce((a, b) => a + b, 0);
  const remainCoins = () => (state.entered ? INITIAL_COINS - usedCoins() : 0);
  const productById = (id) => PRODUCTS.find((p) => p.id === id);

  // =====================================================================
  // 画像スロット（未設定・読み込み失敗時はプレースホルダー表示）
  // ローカル画像は .png / .jpg / .jpeg / .webp を自動で順に探索する
  // =====================================================================
  const IMAGE_EXTS = ['.png', '.jpg', '.jpeg', '.webp'];

  function imageCandidates(src) {
    if (!src) return [];
    if (/^(https?:|data:|blob:)/i.test(src)) return [src];
    const m = src.match(/^(.*)\.(png|jpe?g|webp)$/i);
    if (!m) return [src];
    const base = m[1];
    const list = [src];
    IMAGE_EXTS.forEach((ext) => {
      const cand = base + ext;
      if (cand.toLowerCase() !== src.toLowerCase()) list.push(cand);
    });
    return list;
  }

  /**
   * @param {HTMLElement} slot  .img-slot 要素
   * @param {string} src        画像パス（空ならプレースホルダー）
   * @param {string} fallback   プレースホルダーに出す文字（🎁 や番号）
   */
  function fillImageSlot(slot, src, fallback, eager) {
    slot.innerHTML = '';
    slot.classList.remove('is-loaded');
    slot.classList.add('is-fallback');
    slot.dataset.fallback = fallback || '🎁';
    const candidates = imageCandidates(src);
    if (candidates.length === 0) return;

    let idx = 0;
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    if (eager) {
      img.fetchPriority = 'high';
    } else {
      img.loading = 'lazy';
    }
    img.addEventListener('load', () => {
      slot.classList.remove('is-fallback');
      slot.classList.add('is-loaded');
    });
    img.addEventListener('error', () => {
      idx += 1;
      if (idx < candidates.length) {
        img.src = candidates[idx];
      } else {
        img.remove(); // 壊れた画像アイコンを出さない
        slot.classList.add('is-fallback');
      }
    });
    img.src = candidates[0];
    slot.appendChild(img);
  }

  function initStaticImages() {
    document.querySelectorAll('.img-slot[data-img]').forEach((slot) => {
      const key = slot.dataset.img;
      fillImageSlot(slot, IMAGES[key], slot.dataset.fallback, key === 'santaHero');
    });
  }

  /** 画面①を見ている間に商品画像を裏で先読みし、入店時の表示を即座にする */
  function preloadShopImages() {
    const start = () => {
      PRODUCTS.forEach((p) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = p.imageUrl;
      });
    };
    if (document.readyState === 'complete') setTimeout(start, 200);
    else window.addEventListener('load', () => setTimeout(start, 200), { once: true });
  }

  // =====================================================================
  // 画面遷移
  // =====================================================================
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('is-active', s.id === id));
    document.body.dataset.screen = id;
    window.scrollTo(0, 0);
    if (id === 'screen-cart') renderCart();
  }

  // =====================================================================
  // トースト
  // =====================================================================
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 2400);
  }

  // =====================================================================
  // ヘッダー（所持コイン・カートバッジ）
  // =====================================================================
  function renderHeader() {
    const wallet = $('#walletCoins');
    if (!state.entered) {
      wallet.innerHTML = '<span class="coin-zero">0</span>';
    } else {
      const remain = remainCoins();
      let html = '';
      for (let i = 0; i < INITIAL_COINS; i++) {
        html += `<span class="coin ${i < remain ? '' : 'is-used'}">🪙</span>`;
      }
      wallet.innerHTML = html;
    }
    const badge = $('#cartBadge');
    const used = usedCoins();
    badge.textContent = used;
    badge.hidden = used === 0;
  }

  function bumpWallet() {
    const w = $('#wallet');
    w.classList.remove('is-bump');
    void w.offsetWidth;
    w.classList.add('is-bump');
  }

  // =====================================================================
  // 画面① カウントダウン
  // =====================================================================
  function startCountdown() {
    const deadline = new Date(SALE_DEADLINE).getTime();
    const el = $('#countdownTime');
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      let diff = Math.max(0, deadline - Date.now());
      if (diff === 0) {
        el.textContent = 'まもなく終了';
        return;
      }
      const d = Math.floor(diff / 86400000); diff %= 86400000;
      const h = Math.floor(diff / 3600000); diff %= 3600000;
      const m = Math.floor(diff / 60000); diff %= 60000;
      const s = Math.floor(diff / 1000);
      el.textContent = `${d}日 ${pad(h)}:${pad(m)}:${pad(s)}`;
    };
    tick();
    setInterval(tick, 1000);
  }

  // =====================================================================
  // 画面① 入店（コインが飛ぶ演出）
  // =====================================================================
  function enterShop() {
    const btn = $('#enterBtn');
    if (btn.disabled) return;
    btn.disabled = true;

    const from = btn.getBoundingClientRect();
    const to = $('#wallet').getBoundingClientRect();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const flights = [];
    if (!reduce) {
      for (let i = 0; i < INITIAL_COINS; i++) {
        const coin = document.createElement('div');
        coin.className = 'flying-coin';
        coin.textContent = '🪙';
        const sx = from.left + from.width / 2 + (i - 1) * 36;
        const sy = from.top + from.height / 2;
        coin.style.left = sx + 'px';
        coin.style.top = sy + 'px';
        document.body.appendChild(coin);
        const dx = to.left + to.width / 2 - sx;
        const dy = to.top + to.height / 2 - sy;
        const anim = coin.animate(
          [
            { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
            { transform: `translate(calc(-50% + ${dx * 0.4}px), calc(-50% + ${dy * 0.4 - 80}px)) scale(1.4)`, opacity: 1, offset: 0.45 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.5)`, opacity: 0.9 },
          ],
          { duration: 850, delay: i * 140, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }
        );
        flights.push(anim.finished.then(() => coin.remove()));
      }
    }

    Promise.all(flights).then(() => {
      state.entered = true;
      renderHeader();
      bumpWallet();
      toast('🪙 3サンタコインを獲得しました！');
      setTimeout(() => {
        showScreen('screen-shop');
        renderShop();
      }, reduce ? 300 : 500);
    });
  }

  // =====================================================================
  // 画面② 商品一覧
  // =====================================================================
  function renderShop() {
    const grid = $('#productGrid');
    if (!grid.dataset.built) {
      grid.innerHTML = '';
      PRODUCTS.forEach((p) => {
        const card = document.createElement('article');
        card.className = 'product-card';
        card.dataset.id = p.id;
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', `${p.title}の詳細を見る`);
        card.innerHTML = `
          <div class="img-slot product-img">
          </div>
          <span class="badge">${escapeHtml(p.badge)}</span>
          <span class="qty-badge" hidden>×<b>0</b></span>
          <div class="product-body">
            <h3 class="product-title">${escapeHtml(p.title)}</h3>
            <p class="product-price"><span class="price-num">1</span> サンタコイン</p>
            <button type="button" class="btn btn-cart btn-block" data-add="${p.id}">カートに入れる</button>
          </div>`;
        const slot = card.querySelector('.img-slot');
        fillImageSlot(slot, p.imageUrl, `🎁\nNo.${p.id}`);
        grid.appendChild(card);
      });
      grid.dataset.built = '1';

      grid.addEventListener('click', (e) => {
        const addBtn = e.target.closest('[data-add]');
        if (addBtn) {
          e.stopPropagation();
          addToCart(addBtn.dataset.add, addBtn);
          return;
        }
        const card = e.target.closest('.product-card');
        if (card) openModal(card.dataset.id);
      });
      grid.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('product-card')) {
          e.preventDefault();
          openModal(e.target.dataset.id);
        }
      });
    }
    refreshShop();
  }

  function refreshShop() {
    const remain = remainCoins();
    document.querySelectorAll('.product-card').forEach((card) => {
      const qty = state.cart[card.dataset.id] || 0;
      const qb = card.querySelector('.qty-badge');
      qb.hidden = qty === 0;
      qb.querySelector('b').textContent = qty;
      card.classList.toggle('in-cart', qty > 0);
      const btn = card.querySelector('[data-add]');
      btn.disabled = remain <= 0;
      btn.textContent = remain <= 0 ? 'コインを使い切りました' : 'カートに入れる';
    });
    const used = usedCoins();
    $('#usedCount').textContent = used;
    const toCart = $('#toCartBtn');
    toCart.disabled = used === 0;
    $('#bottomBar').classList.toggle('is-complete', remain === 0 && used > 0);
    renderHeader();
  }

  function addToCart(id, sourceEl) {
    if (remainCoins() <= 0) {
      toast('コインを使い切りました。レジへお進みください');
      return false;
    }
    state.cart[id] = (state.cart[id] || 0) + 1;
    const p = productById(id);
    if (sourceEl) popAnim(sourceEl);
    bumpWallet();
    refreshShop();
    if (remainCoins() === 0) toast('🎉 3コイン使い切り！レジへお進みください');
    else toast(`「${p.title}」をカートに入れました`);
    return true;
  }

  function changeQty(id, delta) {
    const cur = state.cart[id] || 0;
    if (delta > 0 && remainCoins() <= 0) {
      toast('残りコインがありません');
      return;
    }
    const next = Math.max(0, cur + delta);
    if (next === 0) delete state.cart[id];
    else state.cart[id] = next;
    refreshShop();
  }

  function popAnim(el) {
    el.classList.remove('is-pop');
    void el.offsetWidth;
    el.classList.add('is-pop');
  }

  // =====================================================================
  // 商品詳細モーダル
  // =====================================================================
  let modalId = null;
  function openModal(id) {
    const p = productById(id);
    if (!p) return;
    modalId = id;
    const slot = $('#modalImg');
    fillImageSlot(slot, p.imageUrl, `🎁\nNo.${p.id}`);
    const badge = document.createElement('span');
    badge.className = 'badge badge-lg';
    badge.textContent = p.badge;
    slot.appendChild(badge);
    $('#modalTitle').textContent = p.title;
    $('#modalCopy').textContent = p.copy;
    refreshModal();
    const modal = $('#modal');
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('is-open'));
    document.body.classList.add('no-scroll');
  }

  function refreshModal() {
    if (!modalId) return;
    const qty = state.cart[modalId] || 0;
    $('#modalQty').textContent = qty;
    $('#modalRemain').textContent = remainCoins();
    $('#modalMinus').disabled = qty === 0;
    $('#modalPlus').disabled = remainCoins() <= 0;
  }

  function closeModal() {
    const modal = $('#modal');
    modal.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    setTimeout(() => { modal.hidden = true; }, 220);
    modalId = null;
  }

  // =====================================================================
  // 画面③ カート・レジ
  // =====================================================================
  function renderCart() {
    const list = $('#cartList');
    const ids = Object.keys(state.cart).sort();
    list.innerHTML = '';
    ids.forEach((id) => {
      const p = productById(id);
      const qty = state.cart[id];
      const li = document.createElement('li');
      li.className = 'cart-item';
      li.innerHTML = `
        <div class="img-slot cart-thumb"></div>
        <div class="cart-info">
          <p class="cart-name">${escapeHtml(p.title)}</p>
          <p class="cart-sub">${qty} サンタコイン</p>
          <div class="cart-ops">
            <div class="stepper stepper-sm">
              <button type="button" data-op="minus" data-id="${id}" aria-label="減らす">−</button>
              <output>${qty}</output>
              <button type="button" data-op="plus" data-id="${id}" aria-label="増やす" ${remainCoins() <= 0 ? 'disabled' : ''}>＋</button>
            </div>
            <button type="button" class="link-del" data-op="del" data-id="${id}">削除</button>
          </div>
        </div>`;
      fillImageSlot(li.querySelector('.img-slot'), p.imageUrl, '🎁');
      list.appendChild(li);
    });

    const used = usedCoins();
    const remain = remainCoins();
    $('#cartEmpty').hidden = used > 0;
    $('#totalCoins').textContent = used;
    $('#remainCount').textContent = remain;
    $('#remainNotice').hidden = !(remain > 0 && used > 0) || state.proceedDismissed;
    const submit = $('#submitBtn');
    if (!state.submitting) submit.disabled = used === 0;
    renderHeader();
  }

  // =====================================================================
  // 送信
  // =====================================================================
  function makeOrderId() {
    const d = new Date();
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `NP-${ymd}-${rand}`;
  }

  async function submitOrder() {
    if (state.submitting || usedCoins() === 0) return;
    state.submitting = true;
    const btn = $('#submitBtn');
    btn.disabled = true;
    btn.classList.add('is-loading');
    btn.textContent = '注文処理中...';

    const payload = {
      orderId: makeOrderId(),
      createdAt: new Date().toISOString(),
      items: Object.keys(state.cart).sort().map((id) => ({
        id,
        title: productById(id).title,
        quantity: state.cart[id],
      })),
      message: $('#messageInput').value.trim(),
    };

    try {
      if (!GAS_ENDPOINT_URL || GAS_ENDPOINT_URL.includes('XXXXXXXX')) {
        // デモモード：URL未設定時は送信せずに完了扱い
        console.warn('[北極通販] GAS_ENDPOINT_URL が未設定のためデモモードで完了します。payload=', payload);
        await new Promise((r) => setTimeout(r, 900));
      } else {
        const res = await fetch(GAS_ENDPOINT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload),
          redirect: 'follow',
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.status !== 'ok') {
          throw new Error(json.message || `HTTP ${res.status}`);
        }
      }
      $('#doneOrderId').textContent = payload.orderId;
      state.cart = {};
      showScreen('screen-done');
      renderHeader();
    } catch (err) {
      console.error(err);
      toast('通信に失敗しました。時間をおいて再度お試しください');
      btn.disabled = false;
      btn.textContent = 'この内容で注文を確定する';
    } finally {
      btn.classList.remove('is-loading');
      state.submitting = false;
    }
  }

  // =====================================================================
  // ユーティリティ
  // =====================================================================
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // =====================================================================
  // イベント登録
  // =====================================================================
  function bindEvents() {
    $('#enterBtn').addEventListener('click', enterShop);

    $('#toCartBtn').addEventListener('click', () => showScreen('screen-cart'));
    $('#cartBtn').addEventListener('click', () => {
      if (!state.entered) { toast('まずはコインを受け取って入店してください'); return; }
      if (document.body.dataset.screen === 'screen-done') return;
      showScreen('screen-cart');
    });
    $('#backToShop').addEventListener('click', () => { showScreen('screen-shop'); refreshShop(); });
    $('#addMoreBtn').addEventListener('click', () => { showScreen('screen-shop'); refreshShop(); });
    $('#proceedBtn').addEventListener('click', () => {
      state.proceedDismissed = true;
      $('#remainNotice').hidden = true;
      $('#hintCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    // モーダル
    $('#modal').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
    $('#modalPlus').addEventListener('click', () => {
      if (modalId && addToCart(modalId)) refreshModal();
    });
    $('#modalMinus').addEventListener('click', () => {
      if (modalId) { changeQty(modalId, -1); refreshModal(); }
    });

    // カート操作
    $('#cartList').addEventListener('click', (e) => {
      const b = e.target.closest('[data-op]');
      if (!b) return;
      const id = b.dataset.id;
      if (b.dataset.op === 'plus') changeQty(id, +1);
      if (b.dataset.op === 'minus') changeQty(id, -1);
      if (b.dataset.op === 'del') { delete state.cart[id]; refreshShop(); }
      state.proceedDismissed = false;
      renderCart();
    });

    // ひと言
    $('#messageInput').addEventListener('input', (e) => {
      $('#charCount').textContent = e.target.value.length;
    });

    $('#submitBtn').addEventListener('click', submitOrder);
  }

  // ---------- 起動 ----------
  document.body.dataset.screen = 'screen-lp';
  initStaticImages();
  preloadShopImages();
  renderHeader();
  startCountdown();
  bindEvents();
})();
