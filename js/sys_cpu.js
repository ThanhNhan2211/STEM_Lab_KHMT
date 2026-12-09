/* ============================================================================
   MODULE 5: X-QUANG CPU & PHÒNG THÍ NGHIỆM CỔNG LOGIC
   ============================================================================ */
(function (global) {
  "use strict";

  const CSLab = (global.CSLab = global.CSLab || {});
  CSLab.Modules = CSLab.Modules || {};

  function bin4(n) {
    const clamped = Math.max(0, Math.min(31, n));
    return clamped.toString(2).padStart(n > 15 ? 5 : 4, "0");
  }

  const LOGIC_SPECS = {
    AND: {
      title: "Cổng AND (VÀ) — Cả 2 cùng bật mới sáng",
      desc: "Giống 2 công tắc mắc nối tiếp: chỉ sáng khi A = 1 VÀ B = 1.",
      hasB: true,
      evalFn: function (a, b) { return { out: a & b }; },
      rows: [
        [0, 0, 0],
        [0, 1, 0],
        [1, 0, 0],
        [1, 1, 1]
      ]
    },
    OR: {
      title: "Cổng OR (HOẶC) — Chỉ cần 1 bên bật là sáng",
      desc: "Giống 2 công tắc mắc song song: A = 1 HOẶC B = 1 đều sáng.",
      hasB: true,
      evalFn: function (a, b) { return { out: a | b }; },
      rows: [
        [0, 0, 0],
        [0, 1, 1],
        [1, 0, 1],
        [1, 1, 1]
      ]
    },
    XOR: {
      title: "Cổng XOR (Loại trừ) — Khác nhau mới sáng",
      desc: "Đầu ra = 1 khi A và B khác nhau (chìa khóa tạo mạch cộng 0+1=1, 1+1=0 nhớ 1).",
      hasB: true,
      evalFn: function (a, b) { return { out: a ^ b }; },
      rows: [
        [0, 0, 0],
        [0, 1, 1],
        [1, 0, 1],
        [1, 1, 0]
      ]
    },
    NOT: {
      title: "Cổng NOT (Đảo) — Lật ngược 0 thành 1, 1 thành 0",
      desc: "Chỉ có 1 đầu vào A: bật thì đèn tắt, tắt thì đèn sáng.",
      hasB: false,
      evalFn: function (a) { return { out: a ? 0 : 1 }; },
      rows: [
        [0, "-", 1],
        [1, "-", 0]
      ]
    },
    HALF_ADDER: {
      title: "Mạch Cộng 1-Bit (Half-Adder) — Cách CPU cộng số!",
      desc: "Ghép 1 cổng XOR (tính Tổng S) + 1 cổng AND (tính Nhớ C). Máy tính cộng được chỉ từ 2 cổng này!",
      hasB: true,
      evalFn: function (a, b) { return { sum: a ^ b, carry: a & b }; },
      rows: [
        [0, 0, "S=0, C=0"],
        [0, 1, "S=1, C=0"],
        [1, 0, "S=1, C=0"],
        [1, 1, "S=0, C=1 (1+1=10₂)"]
      ]
    }
  };

  const LOGIC_PUZZLES = [
    { gate: "AND", goal: "Hãy bật sao cho đèn đầu ra SÁNG (1) bằng cổng AND!", check: function (a, b) { return (a & b) === 1; } },
    { gate: "XOR", goal: "Đang có A=1, B=1 làm đèn tắt. Hãy đổi 1 công tắc để đèn XOR SÁNG!", check: function (a, b) { return (a ^ b) === 1; } },
    { gate: "HALF_ADDER", goal: "Thử phép cộng 1 + 1 trong CPU: làm đèn Nhớ (Carry) = 1 và Tổng (Sum) = 0!", check: function (a, b) { return a === 1 && b === 1; } }
  ];

  const STEP_LABELS = [
    "1. Nạp RAM",
    "2. Lấy lệnh",
    "3. Giải mã",
    "4. ALU tính",
    "5. Ghi kết quả",
    "6. Ra màn hình"
  ];

  CSLab.Modules.sys_cpu = {
    mount: function (container) {
      const state = {
        mode: "xray", // 'xray' | 'logic'
        a: 3,
        b: 5,
        op: "+",
        step: 0,
        speedMs: 1050,
        autoTimer: null,
        gateType: "AND",
        inA: 0,
        inB: 1,
        puzzleIdx: 0
      };

      container.innerHTML = [
        '<div class="lab-shell">',
        '  <div class="lab-topbar">',
        '    <div class="lab-heading">',
        '      <h2>⚡ X-Quang CPU &amp; Cổng Logic</h2>',
        '      <p>Xem dữ liệu chạy từ bàn phím qua <strong>RAM → Bus → CPU → Màn hình</strong>.</p>',
        '    </div>',
        '    <div class="seg-group" id="cpu-mode-seg">',
        '      <button type="button" class="seg-btn active" data-mode="xray">🩻 X-Quang CPU</button>',
        '      <button type="button" class="seg-btn" data-mode="logic">🔌 Cổng Logic</button>',
        '    </div>',
        '  </div>',

        '  <!-- MODE 1: CPU X-RAY -->',
        '  <div id="cpu-xray-view">',
        '    <div class="lab-controls" style="margin-bottom:12px;justify-content:space-between;">',
        '      <div class="lab-controls">',
        '        <select id="cpu-val-a" class="btn btn-sm btn-outline" style="font-family:var(--font-mono);"></select>',
        '        <select id="cpu-op" class="btn btn-sm btn-outline" style="font-family:var(--font-mono);">',
        '          <option value="+">+</option>',
        '          <option value="-">-</option>',
        '        </select>',
        '        <select id="cpu-val-b" class="btn btn-sm btn-outline" style="font-family:var(--font-mono);"></select>',
        '        <button type="button" class="btn btn-sm btn-outline" data-preset-calc="3,+,5">🎮 3+5</button>',
        '        <button type="button" class="btn btn-sm btn-outline" data-preset-calc="8,+,2">💯 8+2</button>',
        '        <button type="button" class="btn btn-sm btn-outline" data-preset-calc="15,-,6">🧋 15-6</button>',
        '      </div>',
        '      <div class="lab-controls">',
        '        <button type="button" id="cpu-auto-btn" class="btn btn-cyan">▶ Chạy</button>',
        '        <button type="button" id="cpu-step-btn" class="btn btn-gold">⏭️ Từng bước</button>',
        '        <button type="button" id="cpu-reset-btn" class="btn btn-outline">↺</button>',
        '        <select id="cpu-speed-sel" class="btn btn-sm btn-outline" style="display:none;">',
        '          <option value="1050" selected>1x</option>',
        '        </select>',
        '      </div>',
        '    </div>',

        '    <div id="cpu-stepper" style="display:none;"></div>',

        '    <div class="cpu-svg-wrap" id="cpu-svg-host"></div>',

        '    <div class="cpu-narrator">',
        '      <div id="cpu-narrator-text" style="font-size:0.94rem;font-weight:700;color:#f8fafc;">Bước 0/6: Chọn phép tính rồi bấm ▶ Chạy hoặc ⏭️ Từng bước!</div>',
        '      <span id="cpu-phase-badge" class="badge badge-cyan">Chờ lệnh</span>',
        '    </div>',
        '  </div>',

        '  <!-- MODE 2: LOGIC GATES -->',
        '  <div id="cpu-logic-view" style="display:none;">',
        '    <div class="lab-controls" style="margin-bottom:12px;justify-content:space-between;">',
        '      <div class="seg-group" id="logic-gate-seg">',
        '        <button type="button" class="seg-btn active" data-gate="AND">AND</button>',
        '        <button type="button" class="seg-btn" data-gate="OR">OR</button>',
        '        <button type="button" class="seg-btn" data-gate="XOR">XOR</button>',
        '        <button type="button" class="seg-btn" data-gate="NOT">NOT</button>',
        '        <button type="button" class="seg-btn" data-gate="HALF_ADDER">⚡ Half-Adder (Mạch cộng)</button>',
        '      </div>',
        '      <div class="lab-controls">',
        '        <button type="button" id="logic-sw-a" class="switch-btn">🔘 Công tắc A: 0</button>',
        '        <button type="button" id="logic-sw-b" class="switch-btn on">💡 Công tắc B: 1</button>',
        '      </div>',
        '    </div>',

        '    <div class="logic-grid">',
        '      <div class="lab-card">',
        '        <div class="lab-card-title">',
        '          <span id="logic-title">Cổng AND</span>',
        '          <span id="logic-out-badge" class="badge badge-rose">Đèn TẮT (0)</span>',
        '        </div>',
        '        <p id="logic-desc" style="margin:0 0 10px;font-size:0.84rem;color:#cbd5e1;"></p>',
        '        <div id="logic-svg-host" style="background:#06101f;border-radius:12px;border:1px solid rgba(0,212,255,0.22);padding:10px;"></div>',
        '        <div id="logic-puzzle-box" class="insight-banner" style="margin-top:10px;background:rgba(245,158,11,0.12);border-color:rgba(245,158,11,0.4);"></div>',
        '      </div>',
        '      <div class="lab-card">',
        '        <div class="lab-card-title"><span>Bảng chân trị (Truth Table)</span><span class="badge badge-cyan">Cập nhật trực tiếp</span></div>',
        '        <table class="truth-table" id="logic-truth-table"></table>',
        '      </div>',
        '    </div>',
        '  </div>',

        '  <div class="insight-banner">',
        '    <span>💡 <strong>Bí mật phần cứng:</strong> Một con chip CPU điện thoại có hơn <strong>15 tỷ công tắc siêu nhỏ (Transistor)</strong> bật/tắt hàng tỷ lần mỗi giây!</span>',
        '    <span class="badge badge-violet">Fetch → Decode → Execute</span>',
        '  </div>',
        '</div>'
      ].join("");

      const selA = container.querySelector("#cpu-val-a");
      const selB = container.querySelector("#cpu-val-b");
      const selOp = container.querySelector("#cpu-op");
      const stepperEl = container.querySelector("#cpu-stepper");
      const svgHost = container.querySelector("#cpu-svg-host");
      const narratorEl = container.querySelector("#cpu-narrator-text");
      const phaseBadge = container.querySelector("#cpu-phase-badge");
      const autoBtn = container.querySelector("#cpu-auto-btn");

      let optHtml = "";
      for (let i = 0; i <= 15; i++) {
        optHtml += '<option value="' + i + '">' + i + "</option>";
      }
      selA.innerHTML = optHtml;
      selB.innerHTML = optHtml;
      selA.value = String(state.a);
      selB.value = String(state.b);

      function computeResult() {
        return state.op === "+" ? state.a + state.b : state.a - state.b;
      }

      function stopCpuAuto() {
        if (state.autoTimer) {
          clearInterval(state.autoTimer);
          state.autoTimer = null;
        }
        autoBtn.textContent = "▶ Chạy";
      }

      function renderStepper() {
        stepperEl.innerHTML = STEP_LABELS.map(function (label, idx) {
          const stepNum = idx + 1;
          const cls = "step-pill" +
            (state.step === stepNum ? " active" : state.step > stepNum ? " done" : "");
          return '<button type="button" class="' + cls + '" data-jump-step="' + stepNum + '">' + label + "</button>";
        }).join("");
      }

      function getStepInfo() {
        const res = computeResult();
        const opWord = state.op === "+" ? "Cộng (ADD)" : "Trừ (SUB)";
        switch (state.step) {
          case 0:
            return {
              badge: "Chờ lệnh",
              cls: "badge badge-cyan",
              text: "Bước 0/6: Phép tính " + state.a + " " + state.op + " " + state.b + " đang chờ ở bàn phím. Bấm ▶ Chạy để xem bên trong!"
            };
          case 1:
            return {
              badge: "1. INPUT → RAM",
              cls: "badge badge-gold",
              text: "Bước 1/6: Số " + state.a + " (" + bin4(state.a) + ") và " + state.b + " (" + bin4(state.b) + ") lên xe buýt Bus vào bàn làm việc tạm RAM."
            };
          case 2:
            return {
              badge: "2. FETCH (Lấy lệnh)",
              cls: "badge badge-cyan",
              text: "Bước 2/6: Nhạc trưởng CU gọi lệnh " + opWord + " từ RAM chạy qua System Bus vào CPU."
            };
          case 3:
            return {
              badge: "3. DECODE (Giải mã)",
              cls: "badge badge-violet",
              text: "Bước 3/6: CU dịch lệnh và đặt 2 số lên khay tay cầm siêu nhanh: REG A = " + state.a + ", REG B = " + state.b + "."
            };
          case 4:
            return {
              badge: "4. EXECUTE (ALU tính)",
              cls: "badge badge-emerald",
              text: "Bước 4/6: Xưởng tính toán ALU cộng/trừ các bit 0/1: " + state.a + " " + state.op + " " + state.b + " = " + res + "!"
            };
          case 5:
            return {
              badge: "5. WRITEBACK (Ghi lại)",
              cls: "badge badge-gold",
              text: "Bước 5/6: Kết quả " + res + " được lưu vào thanh ghi OUT và chuẩn bị gửi ra màn hình."
            };
          default:
            return {
              badge: "6. OUTPUT Hoàn tất!",
              cls: "badge badge-emerald",
              text: "Bước 6/6: Màn hình bật sáng kết quả " + res + "! CPU thật làm cả 6 bước này nhanh gấp 3 tỷ lần nhịp tim người!"
            };
        }
      }

      function renderCpuSvg() {
        const s = state.step;
        const res = computeResult();
        const opCode = state.op === "+" ? "ADD (0001)" : "SUB (0010)";
        const info = getStepInfo();
        narratorEl.textContent = info.text;
        phaseBadge.textContent = info.badge;
        phaseBadge.className = info.cls;
        renderStepper();

        const bus1Active = s === 1;
        const bus2Active = s === 2 || s === 3;
        const bus3Active = s === 5 || s === 6;

        const ramHasData = s >= 1;
        const cuPhase = s === 2 ? "FETCH" : s === 3 ? "DECODE" : s === 4 ? "EXECUTE" : s >= 5 ? "DONE" : "IDLE";
        const regLoaded = s >= 3;
        const aluActive = s >= 4;
        const outReady = s >= 6;
        const resBin = res < 0 ? "-" + bin4(Math.abs(res)) : bin4(res);

        const busText = bus1Active
          ? "⚡ BUS đang chuyển số " + state.a + ", " + state.b + " từ INPUT → RAM"
          : bus2Active
            ? "⚡ BUS đang nạp lệnh & dữ liệu từ RAM → CPU"
            : bus3Active
              ? "⚡ BUS đang đưa kết quả " + res + " từ CPU → OUTPUT"
              : "SYSTEM BUS — Đường cao tốc truyền bit 0 & 1";

        const stem1Color = bus1Active ? "#f59e0b" : "#334155";
        const stem2Color = bus1Active ? "#f59e0b" : bus2Active ? "#38bdf8" : "#334155";
        const stem3Color = bus2Active ? "#38bdf8" : bus3Active ? "#10b981" : "#334155";
        const stem4Color = bus3Active ? "#10b981" : "#334155";

        const orbX = bus1Active ? 200 : bus2Active ? 440 : bus3Active ? 700 : null;
        const orbColor = bus1Active ? "#f59e0b" : bus2Active ? "#38bdf8" : "#10b981";

        svgHost.innerHTML = [
          '<div class="cpu-board">',
          '  <div class="cpu-node ' + (s === 0 || s === 1 ? "is-active-gold" : "") + '">',
          '    <div class="cpu-node-head" style="color:#fcd34d;">⌨️ 1. INPUT</div>',
          '    <div class="cpu-node-sub">Phím bấm / Chuột</div>',
          '    <div class="cpu-screen-box">',
          '      <span class="cpu-big-val">' + state.a + " " + state.op + " " + state.b + "</span>",
          '    </div>',
          '    <div class="cpu-bin-line">' + bin4(state.a) + " | " + bin4(state.b) + "</div>",
          '  </div>',

          '  <div class="cpu-flow-arrow ' + (bus1Active ? "arrow-gold" : "") + '" aria-hidden="true">➔</div>',

          '  <div class="cpu-node ' + (s === 1 || s === 2 ? "is-active-cyan" : "") + '">',
          '    <div class="cpu-node-head" style="color:#67e8f9;">🧠 2. RAM (Bàn tạm)</div>',
          '    <div class="cpu-ram-list">',
          '      <div class="cpu-ram-cell ' + (s === 2 ? "cell-hot" : "") + '"><span>Ô [00] Lệnh:</span><strong style="color:' + (ramHasData ? "#fcd34d" : "#64748b") + ';">' + (ramHasData ? opCode : "Trống") + "</strong></div>",
          '      <div class="cpu-ram-cell ' + (s === 1 || s === 3 ? "cell-hot" : "") + '"><span>Ô [01] Số A:</span><strong>' + (ramHasData ? state.a + " (" + bin4(state.a) + ")" : "0000") + "</strong></div>",
          '      <div class="cpu-ram-cell ' + (s === 1 || s === 3 ? "cell-hot" : "") + '"><span>Ô [02] Số B:</span><strong>' + (ramHasData ? state.b + " (" + bin4(state.b) + ")" : "0000") + "</strong></div>",
          '    </div>',
          '  </div>',

          '  <div class="cpu-flow-arrow ' + (bus2Active ? "arrow-cyan" : "") + '" aria-hidden="true">➔</div>',

          '  <div class="cpu-node cpu-node-core ' + (s >= 2 && s <= 5 ? "is-active-cyan" : "") + '">',
          '    <div class="cpu-node-head" style="color:#ffffff;">⚡ 3. BỘ NÃO CPU</div>',
          '    <div class="cpu-sub-grid">',
          '      <div class="cpu-sub-box ' + (s === 2 || s === 3 ? "sub-hot-violet" : "") + '">',
          '        <span class="cpu-sub-title" style="color:#c4b5fd;">CU (Nhạc trưởng)</span>',
          '        <strong class="cpu-cu-phase">' + cuPhase + "</strong>",
          '        <small>Điều phối nhịp</small>',
          '      </div>',
          '      <div class="cpu-sub-box ' + (s === 3 || s === 5 ? "sub-hot-gold" : "") + '">',
          '        <span class="cpu-sub-title" style="color:#fcd34d;">Khay Thanh ghi</span>',
          '        <div class="cpu-reg-lines">',
          '          <div>REG A: <strong>' + (regLoaded ? state.a : "--") + "</strong></div>",
          '          <div>REG B: <strong>' + (regLoaded ? state.b : "--") + "</strong></div>",
          '          <div style="color:#6ee7b7;">OUT: <strong>' + (s >= 5 ? res : "--") + "</strong></div>",
          '        </div>',
          '      </div>',
          '    </div>',
          '    <div class="cpu-alu-box ' + (s === 4 ? "sub-hot-emerald" : "") + '">',
          '      <span class="cpu-sub-title" style="color:#6ee7b7;">ALU (Xưởng tính toán Nhị phân)</span>',
          '      <div class="cpu-alu-math">' + (aluActive ? state.a + " " + state.op + " " + state.b + " = " + res : "Đang chờ dữ liệu...") + "</div>",
          '      <div class="cpu-bin-line">' + (aluActive ? bin4(state.a) + " " + state.op + " " + bin4(state.b) + " → " + resBin : "0000 + 0000") + "</div>",
          '    </div>',
          '  </div>',

          '  <div class="cpu-flow-arrow ' + (bus3Active ? "arrow-emerald" : "") + '" aria-hidden="true">➔</div>',

          '  <div class="cpu-node ' + (outReady ? "is-active-emerald" : "") + '">',
          '    <div class="cpu-node-head" style="color:#6ee7b7;">🖥️ 4. OUTPUT</div>',
          '    <div class="cpu-node-sub">Màn hình hiển thị</div>',
          '    <div class="cpu-screen-box ' + (outReady ? "screen-ready" : "") + '">',
          '      <span class="cpu-big-val">' + (outReady ? res : "?") + "</span>",
          '    </div>',
          '    <div class="cpu-bin-line">' + (outReady ? "Hoàn thành!" : "Chờ CPU...") + "</div>",
          '  </div>',

          '  <div class="cpu-bus-svg-box">',
          '    <svg viewBox="0 0 920 74" class="cpu-bus-svg" xmlns="http://www.w3.org/2000/svg">',
          '      <defs>',
          '        <marker id="bus-arr-gold" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b"/></marker>',
          '        <marker id="bus-arr-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"/></marker>',
          '        <marker id="bus-arr-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981"/></marker>',
          '      </defs>',
          '      <line x1="85" y1="0" x2="85" y2="30" stroke="' + stem1Color + '" stroke-width="' + (bus1Active ? "4" : "2") + '" class="' + (bus1Active ? "bus-flow" : "") + '"/>',
          '      <line x1="295" y1="0" x2="295" y2="30" stroke="' + stem2Color + '" stroke-width="' + (bus1Active || bus2Active ? "4" : "2") + '" class="' + (bus1Active || bus2Active ? "bus-flow" : "") + '" ' + (bus1Active ? 'marker-start="url(#bus-arr-gold)"' : "") + '/>',
          '      <line x1="575" y1="0" x2="575" y2="30" stroke="' + stem3Color + '" stroke-width="' + (bus2Active || bus3Active ? "4" : "2") + '" class="' + (bus2Active || bus3Active ? "bus-flow" : "") + '" ' + (bus2Active ? 'marker-start="url(#bus-arr-cyan)"' : "") + '/>',
          '      <line x1="835" y1="0" x2="835" y2="30" stroke="' + stem4Color + '" stroke-width="' + (bus3Active ? "4" : "2") + '" class="' + (bus3Active ? "bus-flow" : "") + '" ' + (bus3Active ? 'marker-start="url(#bus-arr-emerald)"' : "") + '/>',
          '      <rect x="16" y="30" width="888" height="36" rx="10" fill="#0d1e36" stroke="' + (bus1Active ? "#f59e0b" : bus2Active ? "#38bdf8" : bus3Active ? "#10b981" : "#334155") + '" stroke-width="2"/>',
          bus1Active ? '      <line x1="85" y1="30" x2="295" y2="30" stroke="#f59e0b" stroke-width="4.5" class="bus-flow" marker-end="url(#bus-arr-gold)"/>' : "",
          bus2Active ? '      <line x1="295" y1="30" x2="575" y2="30" stroke="#38bdf8" stroke-width="4.5" class="bus-flow" marker-end="url(#bus-arr-cyan)"/>' : "",
          bus3Active ? '      <line x1="575" y1="30" x2="835" y2="30" stroke="#10b981" stroke-width="4.5" class="bus-flow" marker-end="url(#bus-arr-emerald)"/>' : "",
          orbX ? '      <circle cx="' + orbX + '" cy="30" r="6" fill="' + orbColor + '" stroke="#ffffff" stroke-width="2"/>' : "",
          '      <text x="460" y="53" text-anchor="middle" fill="#cbd5e1" font-size="13" font-weight="700" font-family="Cascadia Code, Consolas, monospace">' + busText + "</text>",
          '    </svg>',
          '  </div>',

          '  <div class="cpu-bus-bar cpu-bus-mobile ' + (bus1Active ? "bus-gold" : bus2Active ? "bus-cyan" : bus3Active ? "bus-emerald" : "") + '">',
          '    <span>' + busText + "</span>",
          '  </div>',
          '</div>'
        ].join("");
      }

      function advanceCpuStep() {
        if (state.step >= 6) {
          stopCpuAuto();
          return;
        }
        state.step++;
        if (state.step === 6) {
          stopCpuAuto();
        }
        renderCpuSvg();
      }

      stepperEl.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-jump-step]");
        if (!btn) return;
        stopCpuAuto();
        state.step = Number(btn.getAttribute("data-jump-step"));
        renderCpuSvg();
      });

      selA.addEventListener("change", function () {
        state.a = Number(selA.value);
        state.step = 0;
        stopCpuAuto();
        renderCpuSvg();
      });

      selB.addEventListener("change", function () {
        state.b = Number(selB.value);
        state.step = 0;
        stopCpuAuto();
        renderCpuSvg();
      });

      selOp.addEventListener("change", function () {
        state.op = selOp.value;
        state.step = 0;
        stopCpuAuto();
        renderCpuSvg();
      });

      container.querySelectorAll("[data-preset-calc]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const parts = btn.getAttribute("data-preset-calc").split(",");
          state.a = Number(parts[0]);
          state.op = parts[1];
          state.b = Number(parts[2]);
          selA.value = String(state.a);
          selOp.value = state.op;
          selB.value = String(state.b);
          state.step = 1;
          stopCpuAuto();
          renderCpuSvg();
        });
      });

      autoBtn.addEventListener("click", function () {
        if (state.autoTimer) {
          stopCpuAuto();
          return;
        }
        if (state.step >= 6) state.step = 0;
        renderCpuSvg();
        autoBtn.textContent = "⏸ Tạm dừng";
        state.autoTimer = setInterval(advanceCpuStep, state.speedMs);
      });

      container.querySelector("#cpu-step-btn").addEventListener("click", function () {
        stopCpuAuto();
        if (state.step >= 6) state.step = 0;
        advanceCpuStep();
      });

      container.querySelector("#cpu-reset-btn").addEventListener("click", function () {
        stopCpuAuto();
        state.step = 0;
        renderCpuSvg();
      });

      container.querySelector("#cpu-speed-sel").addEventListener("change", function (e) {
        state.speedMs = Number(e.target.value);
        if (state.autoTimer) {
          stopCpuAuto();
          autoBtn.textContent = "⏸ Tạm dừng";
          state.autoTimer = setInterval(advanceCpuStep, state.speedMs);
        }
      });

      // Logic gates lab
      const swABtn = container.querySelector("#logic-sw-a");
      const swBBtn = container.querySelector("#logic-sw-b");
      const logicTitle = container.querySelector("#logic-title");
      const logicDesc = container.querySelector("#logic-desc");
      const logicOutBadge = container.querySelector("#logic-out-badge");
      const logicSvgHost = container.querySelector("#logic-svg-host");
      const logicTruthTable = container.querySelector("#logic-truth-table");
      const logicPuzzleBox = container.querySelector("#logic-puzzle-box");

      function renderLogicLab() {
        const spec = LOGIC_SPECS[state.gateType];
        const res = spec.evalFn(state.inA, state.inB);

        swABtn.classList.toggle("on", state.inA === 1);
        swABtn.textContent = (state.inA ? "💡" : "🔘") + " Công tắc A: " + state.inA;

        swBBtn.style.display = spec.hasB ? "" : "none";
        swBBtn.classList.toggle("on", state.inB === 1);
        swBBtn.textContent = (state.inB ? "💡" : "🔘") + " Công tắc B: " + state.inB;

        logicTitle.textContent = spec.title;
        logicDesc.textContent = spec.desc;

        const wireA = state.inA === 1 ? "#00d4ff" : "#475569";
        const wireB = state.inB === 1 ? "#00d4ff" : "#475569";

        if (state.gateType === "HALF_ADDER") {
          const sumOn = res.sum === 1;
          const carOn = res.carry === 1;
          logicOutBadge.textContent = "Nhớ C=" + res.carry + " • Tổng S=" + res.sum;
          logicOutBadge.className = (sumOn || carOn) ? "badge badge-emerald" : "badge badge-rose";

          logicSvgHost.innerHTML = [
            '<svg viewBox="0 0 560 200" style="width:100%;height:auto;display:block;">',
            '  <line x1="40" y1="60" x2="210" y2="60" stroke="' + wireA + '" stroke-width="5"/>',
            '  <line x1="120" y1="60" x2="120" y2="132" stroke="' + wireA + '" stroke-width="4"/>',
            '  <line x1="120" y1="132" x2="210" y2="132" stroke="' + wireA + '" stroke-width="4"/>',
            '  <line x1="40" y1="84" x2="210" y2="84" stroke="' + wireB + '" stroke-width="5"/>',
            '  <line x1="148" y1="84" x2="148" y2="156" stroke="' + wireB + '" stroke-width="4"/>',
            '  <line x1="148" y1="156" x2="210" y2="156" stroke="' + wireB + '" stroke-width="4"/>',
            '  <text x="16" y="65" fill="' + wireA + '" font-size="16" font-weight="800" font-family="monospace">A=' + state.inA + "</text>",
            '  <text x="16" y="89" fill="' + wireB + '" font-size="16" font-weight="800" font-family="monospace">B=' + state.inB + "</text>",
            '  <rect x="210" y="42" width="120" height="56" rx="14" fill="#122847" stroke="#00d4ff" stroke-width="2.5"/>',
            '  <text x="270" y="75" text-anchor="middle" fill="#ffffff" font-size="16" font-weight="800">XOR (Tổng)</text>',
            '  <rect x="210" y="116" width="120" height="56" rx="14" fill="#122847" stroke="#f59e0b" stroke-width="2.5"/>',
            '  <text x="270" y="149" text-anchor="middle" fill="#ffffff" font-size="16" font-weight="800">AND (Nhớ)</text>',
            '  <line x1="330" y1="70" x2="430" y2="70" stroke="' + (sumOn ? "#10b981" : "#475569") + '" stroke-width="5"/>',
            '  <line x1="330" y1="144" x2="430" y2="144" stroke="' + (carOn ? "#f59e0b" : "#475569") + '" stroke-width="5"/>',
            '  <circle cx="458" cy="70" r="22" fill="' + (sumOn ? "#10b981" : "#1e293b") + '" stroke="' + (sumOn ? "#a7f3d0" : "#475569") + '" stroke-width="3"/>',
            '  <text x="458" y="75" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="800">S=' + res.sum + "</text>",
            '  <circle cx="458" cy="144" r="22" fill="' + (carOn ? "#f59e0b" : "#1e293b") + '" stroke="' + (carOn ? "#fde68a" : "#475569") + '" stroke-width="3"/>',
            '  <text x="458" y="149" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="800">C=' + res.carry + "</text>",
            '  <text x="492" y="74" fill="#6ee7b7" font-size="12" font-weight="700">Tổng (Sum)</text>',
            '  <text x="492" y="148" fill="#fcd34d" font-size="12" font-weight="700">Nhớ (Carry)</text>',
            "</svg>"
          ].join("");
        } else {
          const outOn = res.out === 1;
          logicOutBadge.textContent = outOn ? "💡 Đèn SÁNG (1)" : "⚫ Đèn TẮT (0)";
          logicOutBadge.className = outOn ? "badge badge-emerald" : "badge badge-rose";
          const wireOut = outOn ? "#10b981" : "#475569";

          logicSvgHost.innerHTML = [
            '<svg viewBox="0 0 560 175" style="width:100%;height:auto;display:block;">',
            spec.hasB
              ? '  <line x1="56" y1="62" x2="210" y2="62" stroke="' + wireA + '" stroke-width="6"/><line x1="56" y1="114" x2="210" y2="114" stroke="' + wireB + '" stroke-width="6"/>' +
                '  <text x="16" y="67" fill="' + wireA + '" font-size="16" font-weight="800" font-family="monospace">A=' + state.inA + "</text>" +
                '  <text x="16" y="119" fill="' + wireB + '" font-size="16" font-weight="800" font-family="monospace">B=' + state.inB + "</text>"
              : '  <line x1="56" y1="88" x2="210" y2="88" stroke="' + wireA + '" stroke-width="6"/>' +
                '  <text x="16" y="93" fill="' + wireA + '" font-size="16" font-weight="800" font-family="monospace">A=' + state.inA + "</text>",
            '  <rect x="210" y="42" width="136" height="92" rx="18" fill="#122847" stroke="#00d4ff" stroke-width="3"/>',
            '  <text x="278" y="94" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="800">' + state.gateType + "</text>",
            '  <line x1="346" y1="88" x2="442" y2="88" stroke="' + wireOut + '" stroke-width="6"/>',
            '  <circle cx="476" cy="88" r="30" fill="' + (outOn ? "#10b981" : "#1e293b") + '" stroke="' + (outOn ? "#a7f3d0" : "#475569") + '" stroke-width="3.5"/>',
            '  <text x="476" y="95" text-anchor="middle" fill="#ffffff" font-size="20" font-weight="800">' + res.out + "</text>",
            "</svg>"
          ].join("");
        }

        let tbl = "<thead><tr><th>A</th><th>B</th><th>Đầu ra</th></tr></thead><tbody>";
        spec.rows.forEach(function (row) {
          const match = spec.hasB
            ? row[0] === state.inA && row[1] === state.inB
            : row[0] === state.inA;
          tbl += '<tr class="' + (match ? "active-row" : "") + '"><td>' + row[0] + "</td><td>" + row[1] + "</td><td>" + row[2] + "</td></tr>";
        });
        tbl += "</tbody>";
        logicTruthTable.innerHTML = tbl;

        const puz = LOGIC_PUZZLES[state.puzzleIdx];
        const solved = state.gateType === puz.gate && puz.check(state.inA, state.inB);
        logicPuzzleBox.innerHTML =
          '<span>🔐 <strong>Thử thách #' + (state.puzzleIdx + 1) + " (" + puz.gate + "):</strong> " + puz.goal + "</span>" +
          (solved
            ? '<button type="button" id="next-logic-puz" class="btn btn-sm btn-emerald">🎉 Mở khóa thành công! Câu tiếp →</button>'
            : '<button type="button" id="goto-logic-puz" class="btn btn-sm btn-outline">Chọn mạch ' + puz.gate + "</button>");

        const nextBtn = logicPuzzleBox.querySelector("#next-logic-puz");
        if (nextBtn) {
          nextBtn.addEventListener("click", function () {
            state.puzzleIdx = (state.puzzleIdx + 1) % LOGIC_PUZZLES.length;
            const np = LOGIC_PUZZLES[state.puzzleIdx];
            state.gateType = np.gate;
            if (np.gate === "XOR") {
              state.inA = 1;
              state.inB = 1;
            } else {
              state.inA = 0;
              state.inB = 0;
            }
            syncGateSeg();
            renderLogicLab();
          });
        }
        const gotoBtn = logicPuzzleBox.querySelector("#goto-logic-puz");
        if (gotoBtn) {
          gotoBtn.addEventListener("click", function () {
            state.gateType = puz.gate;
            if (puz.gate === "XOR") {
              state.inA = 1;
              state.inB = 1;
            }
            syncGateSeg();
            renderLogicLab();
          });
        }
      }

      function syncGateSeg() {
        container.querySelectorAll("#logic-gate-seg .seg-btn").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-gate") === state.gateType);
        });
      }

      swABtn.addEventListener("click", function () {
        state.inA = state.inA ? 0 : 1;
        renderLogicLab();
      });

      swBBtn.addEventListener("click", function () {
        state.inB = state.inB ? 0 : 1;
        renderLogicLab();
      });

      container.querySelectorAll("#logic-gate-seg .seg-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.gateType = btn.getAttribute("data-gate");
          syncGateSeg();
          renderLogicLab();
        });
      });

      container.querySelectorAll("#cpu-mode-seg .seg-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.mode = btn.getAttribute("data-mode");
          container.querySelectorAll("#cpu-mode-seg .seg-btn").forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
          stopCpuAuto();
          container.querySelector("#cpu-xray-view").style.display = state.mode === "xray" ? "" : "none";
          container.querySelector("#cpu-logic-view").style.display = state.mode === "logic" ? "" : "none";
        });
      });

      this._stop = stopCpuAuto;
      renderCpuSvg();
      renderLogicLab();
    },
    onShow: function () {},
    onHide: function () {
      if (this._stop) this._stop();
    }
  };
})(window);
