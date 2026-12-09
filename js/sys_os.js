/* ============================================================================
   MODULE 6: QUẦY TRÀ SỮA 1 ĐẦU BẾP — CƠ CHẾ ĐA NHIỆM CPU (ROUND-ROBIN OS)
   ============================================================================ */
(function (global) {
  "use strict";

  const CSLab = (global.CSLab = global.CSLab || {});
  CSLab.Modules = CSLab.Modules || {};

  const APPS_DEF = [
    { id: "music", name: "🎵 Nghe Spotify", color: "#00d4ff" },
    { id: "game", name: "🎮 Chơi Game", color: "#f59e0b" },
    { id: "chat", name: "💬 Nhắn tin Zalo/IG", color: "#10b981" },
    { id: "render", name: "🎬 Xuất Clip TikTok", color: "#8b5cf6" }
  ];

  const CHAT_MESSAGES = ["Chào bạn!", "Lên kèo STEM!", "Code chạy rồi!", "NTTU KHMT ✨", "Đỉnh quá!"];

  CSLab.Modules.sys_os = {
    mount: function (container) {
      const state = {
        hz: 3,
        running: true,
        heavyAppOn: false,
        activeAppIdx: 0,
        tickCount: 0,
        timerId: null,
        angle: 0,
        runnerPos: 10,
        chatIdx: 0,
        renderPct: 12,
        gantt: []
      };

      container.innerHTML = [
        '<div class="lab-shell">',
        '  <div class="lab-topbar">',
        '    <div class="lab-heading">',
        '      <h2>🧋 Quầy Trà Sữa 1 Đầu Bếp — Bí Mật Đa Nhiệm CPU</h2>',
        '      <p>Chỉ có <strong>1 nhân CPU</strong> nhưng sao điện thoại vừa nghe nhạc, vừa chơi game, vừa nhắn tin mượt cùng lúc? Kéo thanh <strong>Xung nhịp (Hz)</strong> để thấy phép màu!</p>',
        '    </div>',
        '    <div class="lab-controls">',
        '      <button type="button" id="os-toggle-btn" class="btn btn-cyan">⏸ Tạm dừng</button>',
        '      <button type="button" id="os-heavy-btn" class="btn btn-violet">+ Bật Xuất Clip TikTok</button>',
        '      <button type="button" id="os-reset-btn" class="btn btn-outline">↺ Reset</button>',
        '    </div>',
        '  </div>',

        '  <div class="lab-card" style="margin-bottom:12px;">',
        '    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">',
        '      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;flex:1;min-width:220px;">',
        '        <strong style="color:#7dd3fc;white-space:nowrap;">⚡ Tốc độ CPU:</strong>',
        '        <input type="range" id="os-hz-slider" min="1" max="50" value="3" style="flex:1;min-width:120px;max-width:320px;accent-color:#00d4ff;">',
        '        <span id="os-hz-badge" class="badge badge-gold">3 Hz (Chậm — nhìn rõ từng lượt)</span>',
        '      </div>',
        '      <div class="lab-controls">',
        '        <button type="button" class="btn btn-sm btn-outline" data-hz="2">🐢 2 Hz (Tua chậm)</button>',
        '        <button type="button" class="btn btn-sm btn-outline" data-hz="12">🚶 12 Hz (Vừa)</button>',
        '        <button type="button" class="btn btn-sm btn-outline" data-hz="45">🚀 45 Hz (Mượt như thật)</button>',
        '      </div>',
        '    </div>',
        '  </div>',

        '  <div class="os-stage-grid">',
        '    <div class="cpu-chef-box">',
        '      <div class="cpu-core-ring" id="os-core-ring">',
        '        <span style="font-size:1.7rem;">👨‍🍳</span>',
        '        <strong style="font-size:0.86rem;color:#67e8f9;">1 NHÂN CPU</strong>',
        '      </div>',
        '      <div>',
        '        <div style="font-size:0.8rem;color:#94a3b8;">Đầu bếp đang phục vụ:</div>',
        '        <div id="os-serving-name" style="font-size:1.05rem;font-weight:800;color:#ffffff;margin-top:2px;">🎵 Nghe Spotify</div>',
        '      </div>',
        '      <div class="stat-pill"><span>Số lần đổi app</span><strong id="os-switch-count">0</strong></div>',
        '      <p id="os-explain-short" style="margin:0;font-size:0.8rem;color:#cbd5e1;">Ở tốc độ chậm, em thấy CPU chỉ làm <strong>1 việc tại 1 thời điểm</strong>, các app khác phải đứng chờ!</p>',
        '    </div>',

        '    <div class="os-apps-grid">',
        '      <div class="os-app-card" id="os-card-music" style="--app-color:#00d4ff;">',
        '        <div class="lab-card-title"><span>🎵 Nghe Spotify</span><span id="os-st-music" class="badge badge-cyan">Đang chờ</span></div>',
        '        <div class="eq-bars" id="os-eq-bars">',
        '          <div class="eq-bar" style="height:30%;"></div><div class="eq-bar" style="height:60%;"></div><div class="eq-bar" style="height:40%;"></div>',
        '          <div class="eq-bar" style="height:80%;"></div><div class="eq-bar" style="height:50%;"></div><div class="eq-bar" style="height:70%;"></div>',
        '        </div>',
        '      </div>',

        '      <div class="os-app-card" id="os-card-game" style="--app-color:#f59e0b;">',
        '        <div class="lab-card-title"><span>🎮 Chơi Game</span><span id="os-st-game" class="badge badge-gold">Đang chờ</span></div>',
        '        <div class="game-lane"><span class="game-runner" id="os-runner" style="left:10%;">🏃‍♂️</span></div>',
        '      </div>',

        '      <div class="os-app-card" id="os-card-chat" style="--app-color:#10b981;">',
        '        <div class="lab-card-title"><span>💬 Nhắn tin Zalo/IG</span><span id="os-st-chat" class="badge badge-emerald">Đang chờ</span></div>',
        '        <div class="chat-stream" id="os-chat-stream"><span class="chat-bubble">Chào bạn!</span></div>',
        '      </div>',

        '      <div class="os-app-card disabled-app" id="os-card-render" style="--app-color:#8b5cf6;">',
        '        <div class="lab-card-title"><span>🎬 Xuất Clip TikTok</span><span id="os-st-render" class="badge badge-violet">Đang tắt</span></div>',
        '        <div style="padding-top:10px;">',
        '          <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:4px;"><span>Tiến độ xuất clip</span><strong id="os-render-pct">0%</strong></div>',
        '          <div class="compare-track"><div id="os-render-bar" class="compare-fill" style="width:0%;background:#8b5cf6;"></div></div>',
        '        </div>',
        '      </div>',
        '    </div>',
        '  </div>',

        '  <div class="gantt-strip">',
        '    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;font-size:0.82rem;color:#cbd5e1;">',
        '      <strong>⏱️ Dòng thời gian lát cắt CPU (Round-Robin):</strong>',
        '      <span>Mỗi ô màu = 1 lượt CPU phục vụ 1 ứng dụng</span>',
        '    </div>',
        '    <div class="gantt-track" id="os-gantt-track"></div>',
        '  </div>',

        '  <div class="insight-banner">',
        '    <span>💡 <strong>Bí mật Hệ điều hành:</strong> CPU thật chạy <strong>3.000.000.000 Hz (3 GHz)</strong> nên chia nhỏ từng mili-giây cho mỗi app — mắt người tưởng mọi thứ đang chạy song song!</span>',
        '    <span class="badge badge-cyan">Round-Robin Scheduling</span>',
        '  </div>',
        '</div>'
      ].join("");

      const toggleBtn = container.querySelector("#os-toggle-btn");
      const heavyBtn = container.querySelector("#os-heavy-btn");
      const hzSlider = container.querySelector("#os-hz-slider");
      const hzBadge = container.querySelector("#os-hz-badge");
      const coreRing = container.querySelector("#os-core-ring");
      const servingName = container.querySelector("#os-serving-name");
      const switchCountEl = container.querySelector("#os-switch-count");
      const explainShort = container.querySelector("#os-explain-short");
      const eqBarsEl = container.querySelector("#os-eq-bars");
      const runnerEl = container.querySelector("#os-runner");
      const chatStreamEl = container.querySelector("#os-chat-stream");
      const renderPctEl = container.querySelector("#os-render-pct");
      const renderBarEl = container.querySelector("#os-render-bar");
      const ganttTrack = container.querySelector("#os-gantt-track");

      function activePool() {
        return state.heavyAppOn ? APPS_DEF : APPS_DEF.slice(0, 3);
      }

      function updateHzUi() {
        hzSlider.value = String(state.hz);
        if (state.hz <= 5) {
          hzBadge.textContent = state.hz + " Hz (Tua chậm — thấy rõ từng lượt)";
          hzBadge.className = "badge badge-gold";
          explainShort.innerHTML = "Ở tốc độ chậm, em thấy 1 nhân CPU chỉ làm <strong>1 việc tại 1 thời điểm</strong>, các app khác phải chờ!";
        } else if (state.hz <= 20) {
          hzBadge.textContent = state.hz + " Hz (Chuyển lượt nhanh dần)";
          hzBadge.className = "badge badge-cyan";
          explainShort.innerHTML = "CPU đảo tay liên tục giữa các ứng dụng — bắt đầu có cảm giác chạy song song!";
        } else {
          hzBadge.textContent = state.hz + " Hz (Ảo giác Đa nhiệm siêu mượt!)";
          hzBadge.className = "badge badge-emerald";
          explainShort.innerHTML = "Đổi lượt quá nhanh nên mắt người thấy <strong>cả " + activePool().length + " ứng dụng chạy mượt cùng lúc!</strong>";
        }
      }

      function tick() {
        const pool = activePool();
        state.activeAppIdx = (state.activeAppIdx + 1) % pool.length;
        const app = pool[state.activeAppIdx];
        state.tickCount++;
        state.angle = (state.angle + 45) % 360;

        coreRing.style.transform = "rotate(" + state.angle + "deg)";
        servingName.textContent = app.name;
        servingName.style.color = app.color;
        switchCountEl.textContent = String(state.tickCount);

        APPS_DEF.forEach(function (item) {
          const card = container.querySelector("#os-card-" + item.id);
          const st = container.querySelector("#os-st-" + item.id);
          const enabled = item.id !== "render" || state.heavyAppOn;
          card.classList.toggle("disabled-app", !enabled);
          const isServing = enabled && item.id === app.id;
          card.classList.toggle("serving", isServing);
          if (!enabled) {
            st.textContent = "Đang tắt";
          } else if (isServing) {
            st.textContent = "⚡ Đang chạy";
          } else {
            st.textContent = "⏳ Đang chờ";
          }
        });

        if (app.id === "music") {
          const bars = eqBarsEl.querySelectorAll(".eq-bar");
          bars.forEach(function (bar) {
            bar.style.height = (20 + Math.floor(Math.random() * 80)) + "%";
          });
        } else if (app.id === "game") {
          state.runnerPos = (state.runnerPos + 14) % 88;
          runnerEl.style.left = state.runnerPos + "%";
        } else if (app.id === "chat") {
          state.chatIdx = (state.chatIdx + 1) % CHAT_MESSAGES.length;
          const b1 = CHAT_MESSAGES[state.chatIdx];
          const b2 = CHAT_MESSAGES[(state.chatIdx + 1) % CHAT_MESSAGES.length];
          chatStreamEl.innerHTML = '<span class="chat-bubble">' + b1 + '</span><span class="chat-bubble">' + b2 + "</span>";
        } else if (app.id === "render") {
          state.renderPct = (state.renderPct + 7) % 101;
          renderPctEl.textContent = state.renderPct + "%";
          renderBarEl.style.width = state.renderPct + "%";
        }

        state.gantt.push(app.color);
        if (state.gantt.length > 36) state.gantt.shift();
        ganttTrack.innerHTML = state.gantt.map(function (c) {
          return '<div class="gantt-block" style="background:' + c + ';"></div>';
        }).join("");
      }

      function stopTimer() {
        if (state.timerId) {
          clearInterval(state.timerId);
          state.timerId = null;
        }
      }

      function startTimer() {
        stopTimer();
        if (!state.running) return;
        const intervalMs = Math.max(18, Math.round(1000 / state.hz));
        state.timerId = setInterval(tick, intervalMs);
      }

      toggleBtn.addEventListener("click", function () {
        state.running = !state.running;
        toggleBtn.textContent = state.running ? "⏸ Tạm dừng" : "▶ Tiếp tục";
        if (state.running) startTimer();
        else stopTimer();
      });

      heavyBtn.addEventListener("click", function () {
        state.heavyAppOn = !state.heavyAppOn;
        heavyBtn.textContent = state.heavyAppOn ? "− Tắt Xuất Clip TikTok" : "+ Bật Xuất Clip TikTok";
        updateHzUi();
      });

      container.querySelector("#os-reset-btn").addEventListener("click", function () {
        state.tickCount = 0;
        state.gantt = [];
        state.renderPct = 0;
        switchCountEl.textContent = "0";
        ganttTrack.innerHTML = "";
      });

      hzSlider.addEventListener("input", function () {
        state.hz = Number(hzSlider.value);
        updateHzUi();
        if (state.running) startTimer();
      });

      container.querySelectorAll("[data-hz]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.hz = Number(btn.getAttribute("data-hz"));
          updateHzUi();
          if (state.running) startTimer();
        });
      });

      this._start = function () {
        if (state.running && !state.timerId) startTimer();
      };
      this._stop = stopTimer;
      updateHzUi();
    },
    onShow: function () {
      if (this._start) this._start();
    },
    onHide: function () {
      if (this._stop) this._stop();
    }
  };
})(window);
