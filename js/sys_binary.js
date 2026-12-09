/* ============================================================================
   MODULE 4: TỪ 0 & 1 ĐẾN ẢNH, TÊN & 16 TRIỆU MÀU (BIỂU DIỄN DỮ LIỆU)
   ============================================================================ */
(function (global) {
  "use strict";

  const CSLab = (global.CSLab = global.CSLab || {});
  CSLab.Modules = CSLab.Modules || {};

  const PIXEL_PRESETS = {
    heart: [
      "01100110",
      "11111111",
      "11111111",
      "11111111",
      "01111110",
      "00111100",
      "00011000",
      "00000000"
    ],
    creeper: [
      "00000000",
      "01100110",
      "01100110",
      "00011000",
      "00111100",
      "00111100",
      "00100100",
      "00000000"
    ],
    rocket: [
      "00011000",
      "00111100",
      "00100100",
      "01111110",
      "01111110",
      "11011011",
      "10011001",
      "00100100"
    ],
    smile: [
      "00111100",
      "01000010",
      "10100101",
      "10000001",
      "10100101",
      "10011001",
      "01000010",
      "00111100"
    ],
    robot: [
      "00011000",
      "00111100",
      "01111110",
      "01011010",
      "01111110",
      "00100100",
      "01100110",
      "00000000"
    ],
    clear: [
      "00000000",
      "00000000",
      "00000000",
      "00000000",
      "00000000",
      "00000000",
      "00000000",
      "00000000"
    ]
  };

  function to8Bit(n) {
    return (n & 255).toString(2).padStart(8, "0");
  }

  function toHex2(n) {
    return (n & 255).toString(16).toUpperCase().padStart(2, "0");
  }

  function normalizeAsciiName(str) {
    return str
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .replace(/[^\x20-\x7E]/g, "")
      .slice(0, 8);
  }

  CSLab.Modules.sys_binary = {
    mount: function (container) {
      const state = {
        subtab: "pixel",
        bits: Array.from({ length: 8 }, function () { return new Array(8).fill(0); }),
        pixelColor: "#00d4ff",
        paintValue: 1,
        painting: false,
        asciiCodes: [78, 84, 84, 85],
        rgb: { r: 0, g: 212, b: 255 }
      };

      container.innerHTML = [
        '<div class="lab-shell">',
        '  <div class="lab-topbar">',
        '    <div class="lab-heading">',
        '      <h2>💡 Từ 0 &amp; 1 Đến Ảnh, Tên Em &amp; 16 Triệu Màu</h2>',
        '      <p>Mọi bức ảnh TikTok, tin nhắn và màu sắc đều được máy tính ghép từ hai trạng thái <strong>0 (Tắt)</strong> và <strong>1 (Bật)</strong>!</p>',
        '    </div>',
        '    <div class="seg-group" id="sysbin-subtabs">',
        '      <button type="button" class="seg-btn active" data-sub="pixel">🖼️ 1. Vẽ Ảnh Pixel 0/1</button>',
        '      <button type="button" class="seg-btn" data-sub="ascii">🔤 2. Tên Em Dạng LED (ASCII)</button>',
        '      <button type="button" class="seg-btn" data-sub="rgb">🎨 3. Pha Màu Filter (24-bit)</button>',
        '    </div>',
        '  </div>',

        '  <!-- SUBTAB 1: PIXEL ART 8x8 -->',
        '  <div id="sysbin-panel-pixel">',
        '    <div class="lab-controls" style="margin-bottom:12px;justify-content:space-between;">',
        '      <div class="lab-controls">',
        '        <span style="font-size:0.84rem;color:#94a3b8;font-weight:700;">Mẫu nhanh:</span>',
        '        <button type="button" class="btn btn-sm btn-outline" data-pix="heart">❤️ Trái tim</button>',
        '        <button type="button" class="btn btn-sm btn-outline" data-pix="creeper">👾 Quái vật Game</button>',
        '        <button type="button" class="btn btn-sm btn-outline" data-pix="rocket">🚀 Tên lửa</button>',
        '        <button type="button" class="btn btn-sm btn-outline" data-pix="smile">😊 Mặt cười</button>',
        '        <button type="button" class="btn btn-sm btn-outline" data-pix="robot">🤖 Robot</button>',
        '        <button type="button" class="btn btn-sm btn-outline" data-pix="clear">🧹 Xóa trắng</button>',
        '      </div>',
        '      <div class="lab-controls">',
        '        <span style="font-size:0.82rem;color:#94a3b8;font-weight:700;">Màu đèn:</span>',
        '        <button type="button" class="btn btn-sm btn-outline active" data-pix-color="#00d4ff">🩵 Cyan</button>',
        '        <button type="button" class="btn btn-sm btn-outline" data-pix-color="#f43f5e">🩷 Hồng</button>',
        '        <button type="button" class="btn btn-sm btn-outline" data-pix-color="#10b981">💚 Xanh</button>',
        '        <button type="button" class="btn btn-sm btn-outline" data-pix-color="#f59e0b">💛 Vàng</button>',
        '      </div>',
        '    </div>',
        '    <div class="pixel-lab-grid">',
        '      <div style="min-width:0;">',
        '        <div style="font-size:0.84rem;font-weight:700;color:#7dd3fc;margin-bottom:6px;">Chạm hoặc kéo trên lưới 8×8 công tắc:</div>',
        '        <div id="pixel-matrix" class="pixel-matrix"></div>',
        '      </div>',
        '      <div class="lab-card" style="display:flex;flex-direction:column;align-items:center;gap:10px;">',
        '        <div class="lab-card-title" style="width:100%;"><span>Màn hình hiển thị</span><span class="badge badge-cyan">8×8 = 64 bit</span></div>',
        '        <canvas id="pixel-preview" class="pixel-preview-canvas" width="192" height="192"></canvas>',
        '        <small style="color:#94a3b8;text-align:center;">Mỗi ô <code>1</code> sáng đèn, mỗi ô <code>0</code> tắt đèn → ghép thành ảnh!</small>',
        '      </div>',
        '      <div class="lab-card">',
        '        <div class="lab-card-title"><span>Mã nhị phân máy tính lưu</span><span class="badge badge-emerald">8 Byte</span></div>',
        '        <div id="pixel-byte-rows" class="byte-rows"></div>',
        '      </div>',
        '    </div>',
        '  </div>',

        '  <!-- SUBTAB 2: ASCII NAME -->',
        '  <div id="sysbin-panel-ascii" style="display:none;">',
        '    <div class="lab-card" style="margin-bottom:12px;">',
        '      <div class="lab-controls" style="justify-content:space-between;">',
        '        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">',
        '          <label for="ascii-name-input" style="font-weight:700;color:#7dd3fc;">Nhập tên hoặc chữ (tối đa 8 ký tự):</label>',
        '          <input type="text" id="ascii-name-input" value="NTTU" maxlength="10" style="padding:8px 12px;border-radius:10px;border:1.5px solid rgba(0,212,255,0.45);background:#071324;color:#ffffff;font-family:var(--font-mono);font-size:1rem;font-weight:700;width:190px;max-width:100%;">',
        '        </div>',
        '        <span class="badge badge-gold">💡 Bấm vào từng bóng LED 0/1 để tự biến đổi chữ cái!</span>',
        '      </div>',
        '    </div>',
        '    <div id="ascii-rows" class="ascii-rows"></div>',
        '  </div>',

        '  <!-- SUBTAB 3: 24-BIT RGB -->',
        '  <div id="sysbin-panel-rgb" style="display:none;">',
        '    <div class="lab-controls" style="margin-bottom:10px;">',
        '      <span style="font-size:0.84rem;color:#94a3b8;font-weight:700;">Bộ lọc màu nhanh:</span>',
        '      <button type="button" class="btn btn-sm btn-outline" data-rgb-preset="0,212,255">⚡ Cyber Neon</button>',
        '      <button type="button" class="btn btn-sm btn-outline" data-rgb-preset="255,94,126">🌸 Hồng TikTok</button>',
        '      <button type="button" class="btn btn-sm btn-outline" data-rgb-preset="245,158,11">🌅 Hoàng hôn</button>',
        '      <button type="button" class="btn btn-sm btn-outline" data-rgb-preset="0,114,206">💙 Xanh NTTU</button>',
        '    </div>',
        '    <div class="rgb-grid">',
        '      <div>',
        '        <div class="rgb-channel" id="rgb-ch-r"></div>',
        '        <div class="rgb-channel" id="rgb-ch-g"></div>',
        '        <div class="rgb-channel" id="rgb-ch-b"></div>',
        '      </div>',
        '      <div id="rgb-swatch" class="rgb-swatch">',
        '        <div class="rgb-hex-pill" id="rgb-hex-text">#00D4FF</div>',
        '        <div class="rgb-hex-pill" id="rgb-dec-text" style="font-size:0.9rem;">rgb(0, 212, 255)</div>',
        '        <div style="background:rgba(7,19,36,0.78);padding:8px 12px;border-radius:10px;font-size:0.82rem;color:#e2e8f0;">',
        '          8 bit Đỏ × 8 bit Lục × 8 bit Lam<br>= <strong>2²⁴ = 16.777.216 màu</strong>',
        '        </div>',
        '      </div>',
        '    </div>',
        '  </div>',

        '  <div class="insight-banner">',
        '    <span>💡 <strong>Bạn có biết?</strong> Một bức ảnh Full HD có hơn <strong>2 triệu điểm ảnh (Pixel)</strong>, mỗi điểm ảnh cần <strong>24 công tắc 0/1</strong> — tổng cộng gần <strong>50 triệu bit</strong>!</span>',
        '    <span class="badge badge-cyan">1 Byte = 8 Bit</span>',
        '  </div>',
        '</div>'
      ].join("");

      const matrixEl = container.querySelector("#pixel-matrix");
      const previewCanvas = container.querySelector("#pixel-preview");
      const byteRowsEl = container.querySelector("#pixel-byte-rows");
      const asciiInput = container.querySelector("#ascii-name-input");
      const asciiRowsEl = container.querySelector("#ascii-rows");
      const rgbSwatchEl = container.querySelector("#rgb-swatch");
      const rgbHexEl = container.querySelector("#rgb-hex-text");
      const rgbDecEl = container.querySelector("#rgb-dec-text");

      function renderPixelLab() {
        const tiles = matrixEl.querySelectorAll(".bit-tile");
        const ctx = previewCanvas.getContext("2d");
        ctx.clearRect(0, 0, 192, 192);
        const cellSize = 24;

        let rowsHtml = "";
        for (let r = 0; r < 8; r++) {
          let binStr = "";
          let val = 0;
          for (let c = 0; c < 8; c++) {
            const bit = state.bits[r][c];
            binStr += bit;
            val = (val << 1) | bit;
            const tile = tiles[r * 8 + c];
            if (tile) {
              tile.classList.toggle("on", bit === 1);
              tile.textContent = String(bit);
              tile.style.background = bit === 1 ? state.pixelColor : "";
            }
            ctx.fillStyle = bit === 1 ? state.pixelColor : "#0b172a";
            ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
            if (bit === 1) {
              ctx.fillStyle = "rgba(255,255,255,0.24)";
              ctx.fillRect(c * cellSize + 3, r * cellSize + 3, cellSize - 6, 4);
            }
          }
          rowsHtml +=
            '<div class="byte-row"><span>Hàng ' + (r + 1) + ":</span>" +
            '<span style="color:#67e8f9;">' + binStr + "</span>" +
            '<span style="color:#fcd34d;">0x' + toHex2(val) + " (" + val + ")</span></div>";
        }
        byteRowsEl.innerHTML = rowsHtml;
      }

      function applyPixelPreset(name) {
        const lines = PIXEL_PRESETS[name] || PIXEL_PRESETS.heart;
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            state.bits[r][c] = lines[r][c] === "1" ? 1 : 0;
          }
        }
        renderPixelLab();
      }

      let matHtml = "";
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          matHtml += '<button type="button" class="bit-tile" data-r="' + r + '" data-c="' + c + '">0</button>';
        }
      }
      matrixEl.innerHTML = matHtml;

      matrixEl.addEventListener("pointerdown", function (e) {
        const btn = e.target.closest(".bit-tile");
        if (!btn) return;
        e.preventDefault();
        const r = Number(btn.getAttribute("data-r"));
        const c = Number(btn.getAttribute("data-c"));
        state.paintValue = state.bits[r][c] === 1 ? 0 : 1;
        state.painting = true;
        state.bits[r][c] = state.paintValue;
        renderPixelLab();
      });

      matrixEl.addEventListener("pointermove", function (e) {
        if (!state.painting) return;
        const el = document.elementFromPoint(e.clientX, e.clientY);
        if (!el || !el.classList || !el.classList.contains("bit-tile")) return;
        const r = Number(el.getAttribute("data-r"));
        const c = Number(el.getAttribute("data-c"));
        if (state.bits[r][c] !== state.paintValue) {
          state.bits[r][c] = state.paintValue;
          renderPixelLab();
        }
      });

      global.addEventListener("pointerup", function () {
        state.painting = false;
      });

      container.querySelectorAll("[data-pix]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          applyPixelPreset(btn.getAttribute("data-pix"));
        });
      });

      container.querySelectorAll("[data-pix-color]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.pixelColor = btn.getAttribute("data-pix-color");
          container.querySelectorAll("[data-pix-color]").forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
          renderPixelLab();
        });
      });

      function renderAscii() {
        let html = "";
        for (let idx = 0; idx < state.asciiCodes.length; idx++) {
          const code = state.asciiCodes[idx];
          const ch = code >= 32 && code <= 126 ? String.fromCharCode(code) : "·";
          const displayCh = ch === " " ? "␣" : ch;
          const bin = to8Bit(code);
          let leds = "";
          for (let b = 0; b < 8; b++) {
            const bitVal = bin[b];
            const weight = 1 << (7 - b);
            leds +=
              '<button type="button" class="led-btn ' + (bitVal === "1" ? "on" : "") + '" data-cidx="' + idx + '" data-bit="' + (7 - b) + '" title="Bit trọng số ' + weight + '">' +
              '<span class="led-bulb"></span>' +
              '<span style="font-size:0.82rem;font-weight:800;">' + bitVal + "</span>" +
              "</button>";
          }
          html +=
            '<div class="ascii-char-row">' +
            '  <div class="ascii-char-box"><strong>' + displayCh + "</strong><small>ASCII " + code + "</small></div>" +
            '  <div class="led-strip">' + leds + "</div>" +
            '  <div class="ascii-bin-readout">' + bin + "</div>" +
            "</div>";
        }
        if (state.asciiCodes.length === 0) {
          html = '<div class="lab-card" style="text-align:center;color:#94a3b8;">Hãy gõ tên hoặc chữ cái tiếng Anh (A-Z, 0-9) vào ô phía trên!</div>';
        }
        asciiRowsEl.innerHTML = html;
      }

      asciiInput.addEventListener("input", function () {
        const clean = normalizeAsciiName(asciiInput.value);
        state.asciiCodes = [];
        for (let i = 0; i < clean.length; i++) {
          state.asciiCodes.push(clean.charCodeAt(i));
        }
        renderAscii();
      });

      asciiRowsEl.addEventListener("click", function (e) {
        const btn = e.target.closest(".led-btn");
        if (!btn) return;
        const cidx = Number(btn.getAttribute("data-cidx"));
        const bitPos = Number(btn.getAttribute("data-bit"));
        const nextCode = state.asciiCodes[cidx] ^ (1 << bitPos);
        state.asciiCodes[cidx] = nextCode;
        asciiInput.value = state.asciiCodes.map(function (c) {
          return c >= 32 && c <= 126 ? String.fromCharCode(c) : "?";
        }).join("");
        renderAscii();
      });

      function renderRgbChannel(hostId, chKey, label, colorHex) {
        const host = container.querySelector("#" + hostId);
        const val = state.rgb[chKey];
        const bin = to8Bit(val);
        let bitBtns = "";
        for (let b = 0; b < 8; b++) {
          const isOn = bin[b] === "1";
          const bitPos = 7 - b;
          bitBtns +=
            '<button type="button" class="led-btn ' + (isOn ? "on" : "") + '" data-ch="' + chKey + '" data-bit="' + bitPos + '" style="width:34px;height:40px;">' +
            '<span style="font-size:0.86rem;font-weight:800;">' + bin[b] + "</span>" +
            '<span style="font-size:0.62rem;color:#94a3b8;">' + (1 << bitPos) + "</span>" +
            "</button>";
        }
        host.innerHTML =
          '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
          '  <strong style="color:' + colorHex + ';">' + label + ": " + val + "</strong>" +
          '  <input type="range" min="0" max="255" value="' + val + '" data-rgb-slider="' + chKey + '" style="flex:1;min-width:120px;max-width:260px;accent-color:' + colorHex + ';">' +
          '  <span style="font-family:var(--font-mono);color:#e2e8f0;font-size:0.84rem;">' + bin + "</span>" +
          "</div>" +
          '<div class="led-strip">' + bitBtns + "</div>";
      }

      function renderRgb() {
        renderRgbChannel("rgb-ch-r", "r", "🔴 Red (Đỏ)", "#fb7185");
        renderRgbChannel("rgb-ch-g", "g", "🟢 Green (Lục)", "#34d399");
        renderRgbChannel("rgb-ch-b", "b", "🔵 Blue (Lam)", "#38bdf8");
        const hex = "#" + toHex2(state.rgb.r) + toHex2(state.rgb.g) + toHex2(state.rgb.b);
        rgbSwatchEl.style.background = hex;
        rgbHexEl.textContent = hex;
        rgbDecEl.textContent = "rgb(" + state.rgb.r + ", " + state.rgb.g + ", " + state.rgb.b + ")";
      }

      container.querySelector("#sysbin-panel-rgb").addEventListener("input", function (e) {
        const ch = e.target.getAttribute("data-rgb-slider");
        if (!ch) return;
        state.rgb[ch] = Number(e.target.value);
        renderRgb();
      });

      container.querySelector("#sysbin-panel-rgb").addEventListener("click", function (e) {
        const btn = e.target.closest(".led-btn");
        if (!btn) return;
        const ch = btn.getAttribute("data-ch");
        const bitPos = Number(btn.getAttribute("data-bit"));
        state.rgb[ch] = state.rgb[ch] ^ (1 << bitPos);
        renderRgb();
      });

      container.querySelectorAll("[data-rgb-preset]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const parts = btn.getAttribute("data-rgb-preset").split(",");
          state.rgb.r = Number(parts[0]);
          state.rgb.g = Number(parts[1]);
          state.rgb.b = Number(parts[2]);
          renderRgb();
        });
      });

      container.querySelectorAll("#sysbin-subtabs .seg-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.subtab = btn.getAttribute("data-sub");
          container.querySelectorAll("#sysbin-subtabs .seg-btn").forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
          container.querySelector("#sysbin-panel-pixel").style.display = state.subtab === "pixel" ? "" : "none";
          container.querySelector("#sysbin-panel-ascii").style.display = state.subtab === "ascii" ? "" : "none";
          container.querySelector("#sysbin-panel-rgb").style.display = state.subtab === "rgb" ? "" : "none";
        });
      });

      applyPixelPreset("heart");
      renderAscii();
      renderRgb();
    },
    onShow: function () {},
    onHide: function () {}
  };
})(window);
