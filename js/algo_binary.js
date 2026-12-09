/* ============================================================================
   MODULE 2: MỞ KHÓA 100 RƯƠNG KHO BÁU TRONG 7 LƯỢT (BINARY SEARCH)
   ============================================================================ */
(function (global) {
  "use strict";

  const CSLab = (global.CSLab = global.CSLab || {});
  CSLab.Modules = CSLab.Modules || {};

  CSLab.Modules.algo_binary = {
    mount: function (container) {
      const state = {
        secret: 50,
        low: 1,
        high: 100,
        attempts: 0,
        maxAttempts: 7,
        finished: false,
        won: false,
        showHint: false,
        bestSteps: null,
        picked: new Map(), // num -> 'low' | 'high' | 'win'
        autoTimer: null
      };

      container.innerHTML = [
        '<div class="lab-shell">',
        '  <div class="lab-topbar">',
        '    <div class="lab-heading">',
        '      <h2>💎 Mở Khóa 100 Rương Kho Báu Trong 7 Lượt</h2>',
        '      <p>Chỉ có <strong>7 chiếc chìa khóa</strong> để tìm đúng 1 rương kho báu từ <strong>1 đến 100</strong>. Bí quyết nào giúp thắng <strong>100%</strong>?</p>',
        '    </div>',
        '    <div class="lab-controls">',
        '      <button type="button" id="bin-hint-btn" class="btn btn-outline">💡 Bật chiến thuật Chia Đôi</button>',
        '      <button type="button" id="bin-auto-btn" class="btn btn-violet">🤖 Xem Máy Tự Giải</button>',
        '      <button type="button" id="bin-reset-btn" class="btn btn-cyan">🔄 Chơi Ván Mới</button>',
        '    </div>',
        '  </div>',

        '  <div class="binary-layout">',
        '    <div class="lab-card">',
        '      <div class="lab-card-title">',
        '        <span>Chọn một chiếc rương bất kỳ (1 – 100)</span>',
        '        <span id="bin-range-badge" class="badge badge-cyan">Phạm vi còn lại: [1 .. 100]</span>',
        '      </div>',
        '      <div id="bin-chest-grid" class="chest-grid"></div>',
        '    </div>',

        '    <div class="lab-card">',
        '      <div class="binary-status-box">',
        '        <div id="bin-clue" class="binary-clue">🗝️ Hãy bấm mở một rương để nhận gợi ý!</div>',
        '        <div style="font-size:0.84rem;color:#cbd5e1;">Số chìa khóa còn lại (<strong id="bin-keys-left">7</strong>/7):</div>',
        '        <div id="bin-keys-row" class="keys-row"></div>',
        '        <div class="stat-strip" style="margin-top:8px;">',
        '          <div class="stat-pill"><span>Đã mở</span><strong id="bin-stat-tries">0</strong></div>',
        '          <div class="stat-pill"><span>Còn khả nghi</span><strong id="bin-stat-left">100</strong></div>',
        '          <div class="stat-pill"><span>Kỷ lục</span><strong id="bin-stat-best">--</strong></div>',
        '        </div>',
        '      </div>',

        '      <div class="binary-status-box">',
        '        <strong style="font-size:0.9rem;color:#ffffff;">⚡ So sánh sức mạnh thuật toán</strong>',
        '        <div class="compare-bar-row">',
        '          <div style="display:flex;justify-content:space-between;"><span>🐢 Tìm từng ô (Linear Search)</span><strong style="color:#fda4af;">Tối đa 100 lượt</strong></div>',
        '          <div class="compare-track"><div class="compare-fill" style="width:100%;background:#f43f5e;"></div></div>',
        '        </div>',
        '        <div class="compare-bar-row">',
        '          <div style="display:flex;justify-content:space-between;"><span>⚡ Chia đôi (Binary Search)</span><strong style="color:#6ee7b7;">Tối đa 7 lượt</strong></div>',
        '          <div class="compare-track"><div class="compare-fill" style="width:7%;background:#10b981;"></div></div>',
        '        </div>',
        '        <p style="margin:10px 0 0;font-size:0.8rem;color:#94a3b8;">Mỗi lần chọn đúng <strong>rương chính giữa</strong>, em loại bỏ ngay <strong>50%</strong> số rương sai: 100 → 50 → 25 → 12 → 6 → 3 → 1!</p>',
        '      </div>',
        '    </div>',
        '  </div>',

        '  <div class="insight-banner">',
        '    <span>💡 <strong>Ứng dụng ngành CNTT:</strong> <strong>Binary Search</strong> giúp Google, Facebook tìm đúng 1 tài khoản trong <strong>8 tỷ người</strong> chỉ với tối đa <strong>33 phép kiểm tra</strong>!</span>',
        '    <span class="badge badge-gold">log₂(100) ≈ 6.64 → 7 bước</span>',
        '  </div>',
        '</div>'
      ].join("");

      const gridEl = container.querySelector("#bin-chest-grid");
      const clueEl = container.querySelector("#bin-clue");
      const rangeBadge = container.querySelector("#bin-range-badge");
      const keysRow = container.querySelector("#bin-keys-row");
      const keysLeftEl = container.querySelector("#bin-keys-left");
      const triesEl = container.querySelector("#bin-stat-tries");
      const leftEl = container.querySelector("#bin-stat-left");
      const bestEl = container.querySelector("#bin-stat-best");
      const hintBtn = container.querySelector("#bin-hint-btn");
      const autoBtn = container.querySelector("#bin-auto-btn");

      function stopAuto() {
        if (state.autoTimer) {
          clearInterval(state.autoTimer);
          state.autoTimer = null;
        }
        autoBtn.disabled = false;
        autoBtn.textContent = "🤖 Xem Máy Tự Giải";
      }

      function renderKeys() {
        const left = state.maxAttempts - state.attempts;
        keysLeftEl.textContent = String(left);
        let html = "";
        for (let i = 0; i < state.maxAttempts; i++) {
          const used = i < state.attempts;
          html += '<span class="key-pip ' + (used ? "used" : "") + '">🗝️</span>';
        }
        keysRow.innerHTML = html;
      }

      function renderGrid() {
        const mid = Math.floor((state.low + state.high) / 2);
        const buttons = gridEl.querySelectorAll(".chest-cell");
        buttons.forEach(function (btn) {
          const num = Number(btn.getAttribute("data-num"));
          const pickState = state.picked.get(num);
          const outOfRange = num < state.low || num > state.high;

          btn.className = "chest-cell";
          let ico = "🧰";

          if (pickState === "win") {
            btn.classList.add("found-win");
            ico = "💎";
          } else if (pickState === "low") {
            btn.classList.add("picked-low");
            ico = "⬆️";
          } else if (pickState === "high") {
            btn.classList.add("picked-high");
            ico = "⬇️";
          } else if (outOfRange) {
            btn.classList.add("eliminated");
            ico = "✖";
          }

          if (!state.finished && state.showHint && num === mid && !outOfRange) {
            btn.classList.add("hint-mid");
          }

          btn.disabled = state.finished || outOfRange || Boolean(pickState);
          btn.querySelector(".chest-ico").textContent = ico;
        });

        const remaining = state.finished && state.won ? 1 : Math.max(0, state.high - state.low + 1);
        rangeBadge.textContent = "Phạm vi còn lại: [" + state.low + " .. " + state.high + "]";
        triesEl.textContent = String(state.attempts);
        leftEl.textContent = String(remaining);
        bestEl.textContent = state.bestSteps === null ? "--" : state.bestSteps + " lượt";
        renderKeys();
      }

      function pickChest(num) {
        if (state.finished || num < state.low || num > state.high || state.picked.has(num)) return;
        state.attempts++;

        if (num === state.secret) {
          state.picked.set(num, "win");
          state.finished = true;
          state.won = true;
          if (state.bestSteps === null || state.attempts < state.bestSteps) {
            state.bestSteps = state.attempts;
          }
          clueEl.innerHTML = "🎉 <strong>CHÍNH XÁC!</strong> Kho báu ở rương <strong>#" + num + "</strong> (mở trong " + state.attempts + " lượt)!";
          clueEl.style.color = "#6ee7b7";
          CSLab.Sound.success();
          stopAuto();
        } else {
          if (num < state.secret) {
            state.picked.set(num, "low");
            state.low = Math.max(state.low, num + 1);
            clueEl.innerHTML = "⬆️ Rương <strong>#" + num + "</strong> trống! Kho báu nằm ở số <strong>LỚN HƠN " + num + "</strong>.";
            clueEl.style.color = "#fcd34d";
          } else {
            state.picked.set(num, "high");
            state.high = Math.min(state.high, num - 1);
            clueEl.innerHTML = "⬇️ Rương <strong>#" + num + "</strong> trống! Kho báu nằm ở số <strong>NHỎ HƠN " + num + "</strong>.";
            clueEl.style.color = "#7dd3fc";
          }
          CSLab.Sound.step();

          if (state.attempts >= state.maxAttempts) {
            state.finished = true;
            state.won = false;
            state.picked.set(state.secret, "win");
            clueEl.innerHTML = "💥 Hết 7 chìa khóa rồi! Kho báu nằm ở rương <strong>#" + state.secret + "</strong>. Thử bật <strong>Chiến thuật Chia Đôi</strong> nhé!";
            clueEl.style.color = "#fda4af";
            CSLab.Sound.fail();
            stopAuto();
          }
        }
        renderGrid();
      }

      function resetGame() {
        stopAuto();
        state.secret = Math.floor(Math.random() * 100) + 1;
        state.low = 1;
        state.high = 100;
        state.attempts = 0;
        state.finished = false;
        state.won = false;
        state.picked.clear();
        clueEl.innerHTML = "🗝️ Hãy bấm mở một rương (1–100) để nhận gợi ý!";
        clueEl.style.color = "#fde68a";
        renderGrid();
      }

      // Build 100 chest buttons once
      let gridHtml = "";
      for (let i = 1; i <= 100; i++) {
        gridHtml += '<button type="button" class="chest-cell" data-num="' + i + '"><span class="chest-ico">🧰</span><span>' + i + "</span></button>";
      }
      gridEl.innerHTML = gridHtml;

      gridEl.addEventListener("click", function (e) {
        const btn = e.target.closest(".chest-cell");
        if (!btn) return;
        pickChest(Number(btn.getAttribute("data-num")));
      });

      hintBtn.addEventListener("click", function () {
        state.showHint = !state.showHint;
        CSLab.Sound.toggle(state.showHint);
        hintBtn.classList.toggle("active", state.showHint);
        hintBtn.textContent = state.showHint ? "💡 Đang bật Chia Đôi (ô vàng)" : "💡 Bật chiến thuật Chia Đôi";
        renderGrid();
      });

      autoBtn.addEventListener("click", function () {
        resetGame();
        state.showHint = true;
        hintBtn.classList.add("active");
        hintBtn.textContent = "💡 Đang bật Chia Đôi (ô vàng)";
        autoBtn.disabled = true;
        autoBtn.textContent = "🤖 Máy đang giải...";
        renderGrid();

        state.autoTimer = setInterval(function () {
          if (state.finished) {
            stopAuto();
            return;
          }
          const mid = Math.floor((state.low + state.high) / 2);
          pickChest(mid);
        }, 620);
      });

      container.querySelector("#bin-reset-btn").addEventListener("click", function () {
        CSLab.Sound.click();
        resetGame();
      });

      this._stop = stopAuto;
      resetGame();
    },
    onShow: function () {},
    onHide: function () {
      if (this._stop) this._stop();
    }
  };
})(window);
