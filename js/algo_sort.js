/* ============================================================================
   MODULE 3: ĐẤU TRƯỜNG SẮP XẾP SIÊU TỐC (Bubble Sort vs Quick Sort + Tự Thử)
   ============================================================================ */
(function (global) {
  "use strict";

  const CSLab = (global.CSLab = global.CSLab || {});
  CSLab.Modules = CSLab.Modules || {};

  function randomArray(count, minVal, maxVal) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push(Math.floor(Math.random() * (maxVal - minVal + 1)) + minVal);
    }
    return arr;
  }

  function recordBubbleSort(source) {
    const a = source.slice();
    const actions = [];
    const n = a.length;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n - i - 1; j++) {
        actions.push({ type: "compare", i: j, j: j + 1 });
        if (a[j] > a[j + 1]) {
          const tmp = a[j];
          a[j] = a[j + 1];
          a[j + 1] = tmp;
          actions.push({ type: "swap", i: j, j: j + 1, val: a[j + 1] });
        }
      }
      actions.push({ type: "lock", idx: n - i - 1 });
    }
    return actions;
  }

  function recordQuickSort(source) {
    const a = source.slice();
    const actions = [];

    function partition(lo, hi) {
      const pivotVal = a[hi];
      actions.push({ type: "pivot", idx: hi });
      let i = lo;
      for (let j = lo; j < hi; j++) {
        actions.push({ type: "compare", i: j, j: hi });
        if (a[j] < pivotVal) {
          if (i !== j) {
            const tmp = a[i];
            a[i] = a[j];
            a[j] = tmp;
            actions.push({ type: "swap", i: i, j: j, val: a[i] });
          }
          i++;
        }
      }
      if (i !== hi) {
        const tmp2 = a[i];
        a[i] = a[hi];
        a[hi] = tmp2;
        actions.push({ type: "swap", i: i, j: hi, val: a[i] });
      }
      actions.push({ type: "lock", idx: i });
      return i;
    }

    function qs(lo, hi) {
      if (lo > hi) return;
      if (lo === hi) {
        actions.push({ type: "lock", idx: lo });
        return;
      }
      const p = partition(lo, hi);
      qs(lo, p - 1);
      qs(p + 1, hi);
    }

    qs(0, a.length - 1);
    return actions;
  }

  CSLab.Modules.algo_sort = {
    mount: function (container) {
      const state = {
        mode: "race", // 'race' | 'manual'
        baseArray: randomArray(24, 15, 98),
        bubble: null,
        quick: null,
        running: false,
        timerId: null,
        speedMs: 42,
        manualArr: [],
        manualSelected: -1,
        manualSwaps: 0,
        manualOptimalSwaps: 0,
        manualStartTime: 0
      };

      container.innerHTML = [
        '<div class="lab-shell">',
        '  <div class="lab-topbar">',
        '    <div class="lab-heading">',
        '      <h2>📊 Đấu Trường Sắp Xếp Siêu Tốc</h2>',
        '      <p>Xem và <strong>nghe</strong> độ chênh lệch tốc độ giữa <strong>Bubble Sort</strong> và <strong>Quick Sort</strong> trên cùng một dãy số!</p>',
        '    </div>',
        '    <div class="lab-controls">',
        '      <div class="seg-group" id="sort-mode-seg">',
        '        <button type="button" class="seg-btn active" data-mode="race">⚔️ Đua 2 Thuật Toán</button>',
        '        <button type="button" class="seg-btn" data-mode="manual">🖐️ Tự Tay Sắp Xếp (8 thanh)</button>',
        '      </div>',
        '      <button type="button" id="sort-play-btn" class="btn btn-cyan">▶ Bắt đầu đua</button>',
        '      <button type="button" id="sort-shuffle-btn" class="btn btn-outline">🔀 Xáo trộn mới</button>',
        '      <label class="range-wrap" id="sort-speed-wrap">Tốc độ',
        '        <input type="range" id="sort-speed-range" min="1" max="3" value="2" style="width:74px;">',
        '      </label>',
        '    </div>',
        '  </div>',

        '  <div id="sort-race-view" class="sort-race-grid">',
        '    <div class="lab-card">',
        '      <div class="lab-card-title">',
        '        <span style="color:#fda4af;">🐢 Bubble Sort (So từng cặp kề nhau)</span>',
        '        <div class="stat-strip">',
        '          <div class="stat-pill"><span>So sánh</span><strong id="sort-b-cmp">0</strong></div>',
        '          <div class="stat-pill"><span>Đổi chỗ</span><strong id="sort-b-swp">0</strong></div>',
        '        </div>',
        '      </div>',
        '      <canvas id="sort-canvas-bubble" class="sort-canvas"></canvas>',
        '    </div>',
        '    <div class="lab-card">',
        '      <div class="lab-card-title">',
        '        <span style="color:#6ee7b7;">⚡ Quick Sort (Chia để trị)</span>',
        '        <div class="stat-strip">',
        '          <div class="stat-pill"><span>So sánh</span><strong id="sort-q-cmp">0</strong></div>',
        '          <div class="stat-pill"><span>Đổi chỗ</span><strong id="sort-q-swp">0</strong></div>',
        '        </div>',
        '      </div>',
        '      <canvas id="sort-canvas-quick" class="sort-canvas"></canvas>',
        '    </div>',
        '  </div>',

        '  <div id="sort-manual-view" style="display:none;">',
        '    <div class="lab-card">',
        '      <div class="lab-card-title">',
        '        <span>🖐️ Bấm chọn lần lượt <strong>2 thanh năng lượng</strong> để đổi chỗ — xếp từ Thấp đến Cao!</span>',
        '        <div class="stat-strip">',
        '          <div class="stat-pill"><span>Số lượt đổi của em</span><strong id="sort-m-swaps">0</strong></div>',
        '          <div class="stat-pill"><span>Quick Sort cần</span><strong id="sort-m-opt">0</strong></div>',
        '        </div>',
        '      </div>',
        '      <div id="sort-manual-arena" class="manual-bars-arena"></div>',
        '      <div id="sort-manual-msg" style="margin-top:10px;font-weight:700;color:#fde68a;text-align:center;">Chọn thanh đầu tiên để bắt đầu!</div>',
        '    </div>',
        '  </div>',

        '  <div class="insight-banner">',
        '    <span>💡 <strong>Ứng dụng ngành CNTT:</strong> Cách <strong>Shopee, TikTok, YouTube</strong> sắp xếp hàng triệu sản phẩm theo giá, lượt thích theo thời gian thực!</span>',
        '    <span id="sort-winner-badge" class="badge badge-cyan">Sẵn sàng xuất phát</span>',
        '  </div>',
        '</div>'
      ].join("");

      const canvasBubble = container.querySelector("#sort-canvas-bubble");
      const canvasQuick = container.querySelector("#sort-canvas-quick");
      const playBtn = container.querySelector("#sort-play-btn");
      const winnerBadge = container.querySelector("#sort-winner-badge");
      const raceView = container.querySelector("#sort-race-view");
      const manualView = container.querySelector("#sort-manual-view");
      const speedWrap = container.querySelector("#sort-speed-wrap");
      const bCmpEl = container.querySelector("#sort-b-cmp");
      const bSwpEl = container.querySelector("#sort-b-swp");
      const qCmpEl = container.querySelector("#sort-q-cmp");
      const qSwpEl = container.querySelector("#sort-q-swp");
      const manualArena = container.querySelector("#sort-manual-arena");
      const manualSwapsEl = container.querySelector("#sort-m-swaps");
      const manualOptEl = container.querySelector("#sort-m-opt");
      const manualMsgEl = container.querySelector("#sort-manual-msg");

      function stopAnim() {
        if (state.timerId) {
          clearInterval(state.timerId);
          state.timerId = null;
        }
        state.running = false;
        playBtn.textContent = "▶ Bắt đầu đua";
      }

      function createRunnerState(actions) {
        return {
          arr: state.baseArray.slice(),
          actions: actions,
          step: 0,
          cmp: 0,
          swp: 0,
          done: false,
          activeA: -1,
          activeB: -1,
          swapPair: false,
          pivot: -1,
          locked: new Set()
        };
      }

      function resetRace(generateNew) {
        stopAnim();
        if (generateNew) {
          state.baseArray = randomArray(24, 15, 98);
        }
        state.bubble = createRunnerState(recordBubbleSort(state.baseArray));
        state.quick = createRunnerState(recordQuickSort(state.baseArray));
        bCmpEl.textContent = "0";
        bSwpEl.textContent = "0";
        qCmpEl.textContent = "0";
        qSwpEl.textContent = "0";
        winnerBadge.textContent = "Sẵn sàng xuất phát";
        winnerBadge.className = "badge badge-cyan";
        drawSortCanvas(canvasBubble, state.bubble);
        drawSortCanvas(canvasQuick, state.quick);
      }

      function drawSortCanvas(canvas, runner) {
        if (!runner) return;
        const rect = canvas.getBoundingClientRect();
        const cssW = Math.max(300, Math.floor(rect.width || 560));
        const cssH = 280;
        const dpr = global.devicePixelRatio || 1;
        if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
          canvas.width = Math.floor(cssW * dpr);
          canvas.height = Math.floor(cssH * dpr);
        }
        const ctx = canvas.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cssW, cssH);

        const n = runner.arr.length;
        const padX = 14;
        const gap = 4;
        const barW = (cssW - padX * 2 - gap * (n - 1)) / n;

        for (let i = 0; i < n; i++) {
          const val = runner.arr[i];
          const barH = Math.round(((val / 100) * (cssH - 34)));
          const x = padX + i * (barW + gap);
          const y = cssH - 12 - barH;

          let color = "#0284c7";
          if (runner.done || runner.locked.has(i)) color = "#10b981";
          if (i === runner.pivot) color = "#8b5cf6";
          if (i === runner.activeA || i === runner.activeB) {
            color = runner.swapPair ? "#f43f5e" : "#f59e0b";
          }

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]) : ctx.rect(x, y, barW, barH);
          ctx.fill();
        }
      }

      function advanceRunner(runner, playSound) {
        if (runner.done) return false;
        if (runner.step >= runner.actions.length) {
          runner.done = true;
          runner.activeA = -1;
          runner.activeB = -1;
          runner.pivot = -1;
          return true;
        }
        const act = runner.actions[runner.step++];
        runner.swapPair = false;
        if (act.type === "compare") {
          runner.activeA = act.i;
          runner.activeB = act.j;
          runner.cmp++;
        } else if (act.type === "swap") {
          const tmp = runner.arr[act.i];
          runner.arr[act.i] = runner.arr[act.j];
          runner.arr[act.j] = tmp;
          runner.activeA = act.i;
          runner.activeB = act.j;
          runner.swapPair = true;
          runner.swp++;
          if (playSound) {
            CSLab.Sound.tone(240 + act.val * 5, 0.045);
          }
        } else if (act.type === "pivot") {
          runner.pivot = act.idx;
        } else if (act.type === "lock") {
          runner.locked.add(act.idx);
        }
        return false;
      }

      function startRace() {
        if (state.bubble.done && state.quick.done) {
          resetRace(false);
        }
        state.running = true;
        playBtn.textContent = "⏸ Tạm dừng";
        winnerBadge.textContent = "Đang đua tốc độ...";
        winnerBadge.className = "badge badge-gold";

        let quickJustFinished = false;
        state.timerId = setInterval(function () {
          const qFinished = advanceRunner(state.quick, true);
          const bFinished = advanceRunner(state.bubble, false);

          bCmpEl.textContent = String(state.bubble.cmp);
          bSwpEl.textContent = String(state.bubble.swp);
          qCmpEl.textContent = String(state.quick.cmp);
          qSwpEl.textContent = String(state.quick.swp);

          drawSortCanvas(canvasBubble, state.bubble);
          drawSortCanvas(canvasQuick, state.quick);

          if (qFinished && !quickJustFinished) {
            quickJustFinished = true;
            CSLab.Sound.success();
            winnerBadge.textContent = "🏆 Quick Sort về đích trước (" + state.quick.cmp + " so sánh)!";
            winnerBadge.className = "badge badge-emerald";
          }

          if (state.bubble.done && state.quick.done) {
            stopAnim();
            playBtn.textContent = "↺ Đua lại";
            winnerBadge.textContent =
              "🏆 Quick Sort: " + state.quick.cmp + " so sánh • Bubble Sort: " + state.bubble.cmp + " so sánh";
          }
        }, state.speedMs);
      }

      // Manual 8-bar game
      function resetManual() {
        const base = [18, 29, 38, 49, 60, 72, 84, 95];
        for (let i = base.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const t = base[i];
          base[i] = base[j];
          base[j] = t;
        }
        state.manualArr = base;
        state.manualSelected = -1;
        state.manualSwaps = 0;
        state.manualStartTime = Date.now();
        const qsActs = recordQuickSort(base);
        state.manualOptimalSwaps = qsActs.filter(function (a) { return a.type === "swap"; }).length;
        manualSwapsEl.textContent = "0";
        manualOptEl.textContent = String(state.manualOptimalSwaps);
        manualMsgEl.textContent = "Chọn thanh đầu tiên để bắt đầu!";
        manualMsgEl.style.color = "#fde68a";
        renderManual();
      }

      function isSorted(arr) {
        for (let i = 1; i < arr.length; i++) {
          if (arr[i] < arr[i - 1]) return false;
        }
        return true;
      }

      function renderManual() {
        const sorted = isSorted(state.manualArr);
        let html = "";
        for (let i = 0; i < state.manualArr.length; i++) {
          const v = state.manualArr[i];
          const cls = "manual-bar-btn" +
            (i === state.manualSelected ? " selected" : "") +
            (sorted ? " sorted-done" : "");
          html += '<button type="button" class="' + cls + '" data-idx="' + i + '" style="height:' + (v * 2.1 + 26) + 'px;">' + v + "</button>";
        }
        manualArena.innerHTML = html;
      }

      manualArena.addEventListener("click", function (e) {
        const btn = e.target.closest(".manual-bar-btn");
        if (!btn || isSorted(state.manualArr)) return;
        const idx = Number(btn.getAttribute("data-idx"));
        if (state.manualSelected === -1) {
          state.manualSelected = idx;
          CSLab.Sound.click();
          renderManual();
          return;
        }
        if (state.manualSelected === idx) {
          state.manualSelected = -1;
          renderManual();
          return;
        }
        const t = state.manualArr[state.manualSelected];
        state.manualArr[state.manualSelected] = state.manualArr[idx];
        state.manualArr[idx] = t;
        state.manualSelected = -1;
        state.manualSwaps++;
        manualSwapsEl.textContent = String(state.manualSwaps);
        CSLab.Sound.tone(260 + t * 5, 0.06);

        if (isSorted(state.manualArr)) {
          const sec = ((Date.now() - state.manualStartTime) / 1000).toFixed(1);
          manualMsgEl.textContent = "🎉 Hoàn thành trong " + state.manualSwaps + " lượt đổi (" + sec + "s)! Quick Sort cần " + state.manualOptimalSwaps + " lượt.";
          manualMsgEl.style.color = "#6ee7b7";
          CSLab.Sound.success();
        } else {
          manualMsgEl.textContent = "Tiếp tục chọn 2 thanh để đổi chỗ...";
        }
        renderManual();
      });

      playBtn.addEventListener("click", function () {
        if (state.running) {
          stopAnim();
          playBtn.textContent = "▶ Tiếp tục";
        } else {
          startRace();
        }
      });

      container.querySelector("#sort-shuffle-btn").addEventListener("click", function () {
        CSLab.Sound.click();
        if (state.mode === "race") resetRace(true);
        else resetManual();
      });

      container.querySelector("#sort-speed-range").addEventListener("input", function (e) {
        const v = Number(e.target.value);
        state.speedMs = v === 1 ? 105 : v === 2 ? 42 : 14;
        if (state.running) {
          stopAnim();
          startRace();
        }
      });

      container.querySelectorAll("#sort-mode-seg .seg-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          CSLab.Sound.click();
          state.mode = btn.getAttribute("data-mode");
          container.querySelectorAll("#sort-mode-seg .seg-btn").forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
          stopAnim();
          if (state.mode === "race") {
            raceView.style.display = "grid";
            manualView.style.display = "none";
            playBtn.style.display = "";
            speedWrap.style.display = "";
            setTimeout(function () {
              drawSortCanvas(canvasBubble, state.bubble);
              drawSortCanvas(canvasQuick, state.quick);
            }, 20);
          } else {
            raceView.style.display = "none";
            manualView.style.display = "block";
            playBtn.style.display = "none";
            speedWrap.style.display = "none";
            resetManual();
          }
        });
      });

      this._stop = stopAnim;
      this._redraw = function () {
        if (state.mode === "race") {
          drawSortCanvas(canvasBubble, state.bubble);
          drawSortCanvas(canvasQuick, state.quick);
        }
      };
      resetRace(false);
      global.addEventListener("resize", this._redraw);
    },
    onShow: function () {
      if (this._redraw) setTimeout(this._redraw, 20);
    },
    onHide: function () {
      if (this._stop) this._stop();
    }
  };
})(window);
