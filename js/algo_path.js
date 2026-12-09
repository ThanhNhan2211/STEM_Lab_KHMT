/* ============================================================================
   MODULE 1: ĐUA TÌM ĐƯỜNG GIẢI CỨU (BFS / Dijkstra vs A*)
   ============================================================================ */
(function (global) {
  "use strict";

  const CSLab = (global.CSLab = global.CSLab || {});
  CSLab.Modules = CSLab.Modules || {};

  const COLS = 21;
  const ROWS = 13;
  const CELL_EMPTY = 0;
  const CELL_WALL = 1;
  const CELL_TRAFFIC = 2;

  function createGrid() {
    return Array.from({ length: ROWS }, function () {
      return new Array(COLS).fill(CELL_EMPTY);
    });
  }

  function keyOf(r, c) {
    return r + "," + c;
  }

  function buildAlgoFrames(grid, start, goal, algoType) {
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1]
    ];
    const frames = [];
    const visitedSet = new Set();
    const frontierSet = new Set();
    const cameFrom = new Map();
    const gScore = new Map();

    const startKey = keyOf(start.r, start.c);
    const goalKey = keyOf(goal.r, goal.c);
    gScore.set(startKey, 0);

    function h(r, c) {
      return Math.abs(r - goal.r) + Math.abs(c - goal.c);
    }

    function cellCost(r, c) {
      if (algoType === "bfs") return 1; // BFS không xét trọng số kẹt xe
      return grid[r][c] === CELL_TRAFFIC ? 4 : 1;
    }

    const queue = [{ r: start.r, c: start.c, g: 0, f: algoType === "astar" ? h(start.r, start.c) : 0 }];
    frontierSet.add(startKey);

    let found = false;

    while (queue.length > 0) {
      let current;
      if (algoType === "bfs") {
        current = queue.shift();
      } else {
        let bestIdx = 0;
        for (let i = 1; i < queue.length; i++) {
          if (queue[i].f < queue[bestIdx].f) bestIdx = i;
        }
        current = queue.splice(bestIdx, 1)[0];
      }

      const cKey = keyOf(current.r, current.c);
      if (visitedSet.has(cKey)) continue;

      frontierSet.delete(cKey);
      visitedSet.add(cKey);

      if (cKey === goalKey) {
        found = true;
        frames.push({
          visited: new Set(visitedSet),
          frontier: new Set(frontierSet),
          current: cKey
        });
        break;
      }

      for (let d = 0; d < dirs.length; d++) {
        const nr = current.r + dirs[d][0];
        const nc = current.c + dirs[d][1];
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
        if (grid[nr][nc] === CELL_WALL) continue;

        const nKey = keyOf(nr, nc);
        if (visitedSet.has(nKey)) continue;

        if (algoType === "bfs") {
          if (!frontierSet.has(nKey)) {
            frontierSet.add(nKey);
            cameFrom.set(nKey, cKey);
            gScore.set(nKey, (gScore.get(cKey) || 0) + 1);
            queue.push({ r: nr, c: nc, g: gScore.get(nKey), f: 0 });
          }
        } else {
          const tentativeG = (gScore.get(cKey) || 0) + cellCost(nr, nc);
          if (!gScore.has(nKey) || tentativeG < gScore.get(nKey)) {
            cameFrom.set(nKey, cKey);
            gScore.set(nKey, tentativeG);
            const fVal = tentativeG + (algoType === "astar" ? h(nr, nc) * 1.001 : 0);
            frontierSet.add(nKey);
            queue.push({ r: nr, c: nc, g: tentativeG, f: fVal });
          }
        }
      }

      frames.push({
        visited: new Set(visitedSet),
        frontier: new Set(frontierSet),
        current: cKey
      });
    }

    const path = [];
    let realCost = 0;
    if (found) {
      let cur = goalKey;
      while (cur) {
        const parts = cur.split(",");
        const r = Number(parts[0]);
        const c = Number(parts[1]);
        path.unshift({ r: r, c: c });
        if (cur !== startKey) {
          realCost += grid[r][c] === CELL_TRAFFIC ? 4 : 1;
        }
        cur = cameFrom.get(cur);
      }
    }

    return {
      frames: frames,
      path: path,
      found: found,
      visitedCount: visitedSet.size,
      steps: path.length > 0 ? path.length - 1 : 0,
      realCost: realCost
    };
  }

  CSLab.Modules.algo_path = {
    mount: function (container) {
      const state = {
        grid: createGrid(),
        start: { r: 6, c: 2 },
        goal: { r: 6, c: 18 },
        mode: "race", // 'race' | 'human'
        leftAlgo: "bfs", // 'bfs' | 'dijkstra'
        tool: "wall", // 'wall' | 'traffic' | 'erase'
        speedMs: 32,
        dragging: null, // 'start' | 'goal' | 'paint' | 'human'
        humanPath: [],
        running: false,
        timerId: null,
        leftPlan: null,
        rightPlan: null,
        frameIndex: 0
      };

      container.innerHTML = [
        '<div class="lab-shell">',
        '  <div class="lab-topbar">',
        '    <div class="lab-heading">',
        '      <h2>🧭 Đua Tìm Đường Giải Cứu (Shipper Thông Minh)</h2>',
        '      <p>Vẽ tường hoặc vùng kẹt xe, kéo 🤖 và 🎯 rồi bấm Chạy để xem <strong>A*</strong> thông minh hơn <strong>BFS / Dijkstra</strong> thế nào!</p>',
        '    </div>',
        '    <div class="lab-controls">',
        '      <div class="seg-group" id="path-mode-seg">',
        '        <button type="button" class="seg-btn active" data-mode="race">⚔️ Đua Song Song</button>',
        '        <button type="button" class="seg-btn" data-mode="human">✍️ Em Tự Vẽ Đường Đấu A*</button>',
        '      </div>',
        '      <button type="button" id="path-run-btn" class="btn btn-cyan">▶ Bắt đầu chạy</button>',
        '      <button type="button" id="path-clear-result-btn" class="btn btn-outline">↺ Xóa vệt chạy</button>',
        '    </div>',
        '  </div>',

        '  <div class="path-toolbar">',
        '    <div class="lab-controls">',
        '      <span style="font-size:0.82rem;color:#94a3b8;font-weight:700;">Công cụ vẽ:</span>',
        '      <button type="button" class="btn btn-sm btn-outline active" data-tool="wall">🧱 Tường chắn</button>',
        '      <button type="button" class="btn btn-sm btn-outline" data-tool="traffic">🚦 Kẹt xe (x4 phí)</button>',
        '      <button type="button" class="btn btn-sm btn-outline" data-tool="erase">🧹 Tẩy ô</button>',
        '    </div>',
        '    <div class="lab-controls">',
        '      <span style="font-size:0.82rem;color:#94a3b8;font-weight:700;">Bản đồ mẫu:</span>',
        '      <button type="button" class="btn btn-sm btn-outline" data-preset="trap">🧲 Bẫy chữ U</button>',
        '      <button type="button" class="btn btn-sm btn-outline" data-preset="traffic">🚕 Ngã tư kẹt xe</button>',
        '      <button type="button" class="btn btn-sm btn-outline" data-preset="maze">🌀 Mê cung</button>',
        '      <button type="button" class="btn btn-sm btn-outline" data-preset="empty">⬜ Xóa trống</button>',
        '    </div>',
        '    <div class="lab-controls">',
        '      <div class="seg-group" id="path-left-algo-seg">',
        '        <button type="button" class="seg-btn active" data-left="bfs">Đối thủ: BFS</button>',
        '        <button type="button" class="seg-btn" data-left="dijkstra">Đối thủ: Dijkstra</button>',
        '      </div>',
        '      <label class="range-wrap">Tốc độ',
        '        <input type="range" id="path-speed-range" min="1" max="3" value="2" style="width:76px;">',
        '      </label>',
        '    </div>',
        '  </div>',

        '  <div id="path-race-wrap" class="path-race-grid">',
        '    <div class="path-board-card" id="path-left-card">',
        '      <div class="path-board-head">',
        '        <strong id="path-left-title" style="color:#fcd34d;">🌊 BFS — Loang đều mọi hướng</strong>',
        '        <div class="stat-strip">',
        '          <div class="stat-pill"><span>Đã quét</span><strong id="stat-left-visited">0</strong></div>',
        '          <div class="stat-pill"><span>Chi phí</span><strong id="stat-left-cost">0</strong></div>',
        '        </div>',
        '      </div>',
        '      <div class="path-canvas-wrap"><canvas id="path-canvas-left" class="path-canvas"></canvas></div>',
        '    </div>',
        '    <div class="path-board-card" id="path-right-card">',
        '      <div class="path-board-head">',
        '        <strong id="path-right-title" style="color:#67e8f9;">⚡ A* (A-Star) — Hướng thẳng đích</strong>',
        '        <div class="stat-strip">',
        '          <div class="stat-pill"><span>Đã quét</span><strong id="stat-right-visited">0</strong></div>',
        '          <div class="stat-pill"><span>Chi phí</span><strong id="stat-right-cost">0</strong></div>',
        '        </div>',
        '      </div>',
        '      <div class="path-canvas-wrap"><canvas id="path-canvas-right" class="path-canvas"></canvas></div>',
        '    </div>',
        '  </div>',

        '  <div id="path-human-banner" class="insight-banner" style="display:none;background:rgba(245,158,11,0.14);border-color:rgba(245,158,11,0.45);">',
        '    <span>✍️ <strong>Chế độ Tự Vẽ:</strong> Kéo chuột/ngón tay từ ô <strong>🤖</strong> đi qua các ô liền kề đến <strong>🎯</strong>, rồi bấm <strong>So sánh với A*</strong>!</span>',
        '    <div class="stat-strip"><div class="stat-pill"><span>Chi phí đường của em</span><strong id="stat-human-cost">0</strong></div></div>',
        '  </div>',

        '  <div class="path-legend">',
        '    <span class="legend-item"><i class="legend-dot" style="background:#1e3a5f;"></i>Đường trống (phí 1)</span>',
        '    <span class="legend-item"><i class="legend-dot" style="background:#b45309;"></i>Kẹt xe (phí 4)</span>',
        '    <span class="legend-item"><i class="legend-dot" style="background:#334155;border:1px solid #64748b;"></i>Tường chắn</span>',
        '    <span class="legend-item"><i class="legend-dot" style="background:#0284c7;"></i>Ô thuật toán đang quét</span>',
        '    <span class="legend-item"><i class="legend-dot" style="background:#f59e0b;"></i>Đường đi ngắn nhất</span>',
        '  </div>',

        '  <div class="insight-banner">',
        '    <span>💡 <strong>Ứng dụng ngành CNTT:</strong> Đây chính là bộ não của <strong>Google Maps, Grab điều phối tài xế</strong> và nhân vật AI tìm đường trong Game 3D!</span>',
        '    <span id="path-summary-badge" class="badge badge-cyan">Sẵn sàng đua</span>',
        '  </div>',
        '</div>'
      ].join("");

      const canvasLeft = container.querySelector("#path-canvas-left");
      const canvasRight = container.querySelector("#path-canvas-right");
      const raceWrap = container.querySelector("#path-race-wrap");
      const leftCard = container.querySelector("#path-left-card");
      const rightTitle = container.querySelector("#path-right-title");
      const leftTitle = container.querySelector("#path-left-title");
      const runBtn = container.querySelector("#path-run-btn");
      const summaryBadge = container.querySelector("#path-summary-badge");
      const humanBanner = container.querySelector("#path-human-banner");
      const statLeftVisited = container.querySelector("#stat-left-visited");
      const statLeftCost = container.querySelector("#stat-left-cost");
      const statRightVisited = container.querySelector("#stat-right-visited");
      const statRightCost = container.querySelector("#stat-right-cost");
      const statHumanCost = container.querySelector("#stat-human-cost");

      function stopAnim() {
        if (state.timerId) {
          clearInterval(state.timerId);
          state.timerId = null;
        }
        state.running = false;
        runBtn.textContent = state.mode === "race" ? "▶ Bắt đầu chạy" : "🤖 So sánh với A*";
      }

      function clearSearchOverlay() {
        stopAnim();
        state.leftPlan = null;
        state.rightPlan = null;
        state.frameIndex = 0;
        statLeftVisited.textContent = "0";
        statLeftCost.textContent = "0";
        statRightVisited.textContent = "0";
        statRightCost.textContent = "0";
        summaryBadge.textContent = "Sẵn sàng đua";
        summaryBadge.className = "badge badge-cyan";
      }

      function applyPreset(name) {
        clearSearchOverlay();
        state.humanPath = [{ r: state.start.r, c: state.start.c }];
        state.grid = createGrid();
        state.start = { r: 6, c: 2 };
        state.goal = { r: 6, c: 18 };

        if (name === "trap") {
          for (let r = 2; r <= 10; r++) {
            state.grid[r][11] = CELL_WALL;
          }
          for (let c = 6; c <= 11; c++) {
            state.grid[2][c] = CELL_WALL;
            state.grid[10][c] = CELL_WALL;
          }
        } else if (name === "traffic") {
          for (let r = 2; r <= 10; r++) {
            for (let c = 7; c <= 13; c++) {
              state.grid[r][c] = CELL_TRAFFIC;
            }
          }
          state.grid[2][10] = CELL_WALL;
          state.grid[6][10] = CELL_WALL;
          state.grid[10][10] = CELL_WALL;
        } else if (name === "maze") {
          for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
              if ((r === state.start.r && c === state.start.c) || (r === state.goal.r && c === state.goal.c)) continue;
              const rand = Math.random();
              if (rand < 0.24) state.grid[r][c] = CELL_WALL;
              else if (rand < 0.34) state.grid[r][c] = CELL_TRAFFIC;
            }
          }
        }
        updateHumanCost();
        renderAll();
      }

      function updateHumanCost() {
        let cost = 0;
        for (let i = 1; i < state.humanPath.length; i++) {
          const p = state.humanPath[i];
          cost += state.grid[p.r][p.c] === CELL_TRAFFIC ? 4 : 1;
        }
        statHumanCost.textContent = String(cost);
      }

      function drawBoard(canvas, plan, frameIdx, isHumanBoard) {
        const rect = canvas.getBoundingClientRect();
        const cssW = Math.max(320, Math.floor(rect.width || 560));
        const cssH = Math.round((cssW * ROWS) / COLS);
        const dpr = global.devicePixelRatio || 1;
        if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
          canvas.width = Math.floor(cssW * dpr);
          canvas.height = Math.floor(cssH * dpr);
          canvas.style.height = cssH + "px";
        }
        const ctx = canvas.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const cw = cssW / COLS;
        const ch = cssH / ROWS;
        ctx.clearRect(0, 0, cssW, cssH);

        let frame = null;
        let showPath = false;
        if (plan && plan.frames.length > 0) {
          const idx = Math.min(frameIdx, plan.frames.length - 1);
          frame = plan.frames[idx];
          showPath = frameIdx >= plan.frames.length - 1;
        }

        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const x = c * cw;
            const y = r * ch;
            const cell = state.grid[r][c];
            const k = keyOf(r, c);

            if (cell === CELL_WALL) {
              ctx.fillStyle = "#334155";
            } else if (cell === CELL_TRAFFIC) {
              ctx.fillStyle = "#92400e";
            } else {
              ctx.fillStyle = "#0e223d";
            }
            ctx.fillRect(x + 1, y + 1, cw - 2, ch - 2);

            if (cell === CELL_TRAFFIC) {
              ctx.fillStyle = "rgba(251, 191, 36, 0.35)";
              ctx.fillRect(x + 3, y + ch * 0.44, cw - 6, 3);
            }

            if (frame) {
              if (frame.visited.has(k)) {
                ctx.fillStyle = cell === CELL_TRAFFIC ? "rgba(245, 158, 11, 0.42)" : "rgba(2, 132, 199, 0.45)";
                ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
              }
              if (frame.frontier.has(k)) {
                ctx.fillStyle = "rgba(0, 212, 255, 0.65)";
                ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6);
              }
              if (frame.current === k) {
                ctx.fillStyle = "#38bdf8";
                ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
              }
            }
          }
        }

        // Đường của học sinh (chế độ Human)
        if (isHumanBoard && state.humanPath.length > 0) {
          ctx.beginPath();
          for (let i = 0; i < state.humanPath.length; i++) {
            const pt = state.humanPath[i];
            const px = (pt.c + 0.5) * cw;
            const py = (pt.r + 0.5) * ch;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = "#34d399";
          ctx.lineWidth = Math.max(4, cw * 0.24);
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke();
        }

        // Đường tối ưu tìm được
        if (showPath && plan && plan.path.length > 1) {
          ctx.beginPath();
          for (let i = 0; i < plan.path.length; i++) {
            const pt = plan.path[i];
            const px = (pt.c + 0.5) * cw;
            const py = (pt.r + 0.5) * ch;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = Math.max(4, cw * 0.22);
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke();
        }

        // Start & Goal icons
        ctx.font = Math.round(ch * 0.68) + "px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🤖", (state.start.c + 0.5) * cw, (state.start.r + 0.53) * ch);
        ctx.fillText("🎯", (state.goal.c + 0.5) * cw, (state.goal.r + 0.53) * ch);
      }

      function renderAll() {
        if (state.mode === "race") {
          drawBoard(canvasLeft, state.leftPlan, state.frameIndex, false);
          drawBoard(canvasRight, state.rightPlan, state.frameIndex, false);
        } else {
          drawBoard(canvasRight, state.rightPlan, state.frameIndex, true);
        }
      }

      function cellFromPointer(canvas, e) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const c = Math.max(0, Math.min(COLS - 1, Math.floor((x / rect.width) * COLS)));
        const r = Math.max(0, Math.min(ROWS - 1, Math.floor((y / rect.height) * ROWS)));
        return { r: r, c: c };
      }

      function paintCell(r, c) {
        if ((r === state.start.r && c === state.start.c) || (r === state.goal.r && c === state.goal.c)) return;
        const val = state.tool === "wall" ? CELL_WALL : state.tool === "traffic" ? CELL_TRAFFIC : CELL_EMPTY;
        if (state.grid[r][c] !== val) {
          state.grid[r][c] = val;
          clearSearchOverlay();
          renderAll();
        }
      }

      function handleHumanStep(r, c) {
        if (state.grid[r][c] === CELL_WALL) return;
        if (state.humanPath.length === 0) {
          state.humanPath = [{ r: state.start.r, c: state.start.c }];
        }
        const last = state.humanPath[state.humanPath.length - 1];
        // Cho phép quay lui nếu chạm vào ô liền trước
        if (state.humanPath.length >= 2) {
          const prev = state.humanPath[state.humanPath.length - 2];
          if (prev.r === r && prev.c === c) {
            state.humanPath.pop();
            updateHumanCost();
            renderAll();
            return;
          }
        }
        const manhattan = Math.abs(last.r - r) + Math.abs(last.c - c);
        if (manhattan === 1) {
          const exists = state.humanPath.some(function (p) { return p.r === r && p.c === c; });
          if (!exists) {
            state.humanPath.push({ r: r, c: c });
            CSLab.Sound.step();
            updateHumanCost();
            renderAll();
          }
        }
      }

      function attachCanvasEvents(canvas) {
        canvas.addEventListener("pointerdown", function (e) {
          e.preventDefault();
          const pos = cellFromPointer(canvas, e);
          if (state.mode === "human" && canvas === canvasRight) {
            if (pos.r === state.start.r && pos.c === state.start.c) {
              state.humanPath = [{ r: state.start.r, c: state.start.c }];
              state.dragging = "human";
              clearSearchOverlay();
              updateHumanCost();
              renderAll();
              return;
            }
            const last = state.humanPath[state.humanPath.length - 1];
            if (last && Math.abs(last.r - pos.r) + Math.abs(last.c - pos.c) === 1) {
              state.dragging = "human";
              handleHumanStep(pos.r, pos.c);
              return;
            }
          }

          if (pos.r === state.start.r && pos.c === state.start.c) {
            state.dragging = "start";
          } else if (pos.r === state.goal.r && pos.c === state.goal.c) {
            state.dragging = "goal";
          } else {
            state.dragging = "paint";
            paintCell(pos.r, pos.c);
          }
        });

        canvas.addEventListener("pointermove", function (e) {
          if (!state.dragging) return;
          const pos = cellFromPointer(canvas, e);
          if (state.dragging === "start") {
            if ((pos.r !== state.goal.r || pos.c !== state.goal.c) && state.grid[pos.r][pos.c] !== CELL_WALL) {
              state.start = pos;
              state.humanPath = [{ r: pos.r, c: pos.c }];
              clearSearchOverlay();
              renderAll();
            }
          } else if (state.dragging === "goal") {
            if ((pos.r !== state.start.r || pos.c !== state.start.c) && state.grid[pos.r][pos.c] !== CELL_WALL) {
              state.goal = pos;
              clearSearchOverlay();
              renderAll();
            }
          } else if (state.dragging === "human") {
            handleHumanStep(pos.r, pos.c);
          } else {
            paintCell(pos.r, pos.c);
          }
        });
      }

      attachCanvasEvents(canvasLeft);
      attachCanvasEvents(canvasRight);
      global.addEventListener("pointerup", function () {
        state.dragging = null;
      });

      function startSimulation() {
        stopAnim();
        CSLab.Sound.click();
        state.rightPlan = buildAlgoFrames(state.grid, state.start, state.goal, "astar");
        state.leftPlan = state.mode === "race" ? buildAlgoFrames(state.grid, state.start, state.goal, state.leftAlgo) : null;
        state.frameIndex = 0;
        state.running = true;
        runBtn.textContent = "⏸ Đang chạy...";

        const maxFrames = Math.max(
          state.rightPlan.frames.length,
          state.leftPlan ? state.leftPlan.frames.length : 0
        );

        state.timerId = setInterval(function () {
          state.frameIndex++;
          if (state.leftPlan) {
            const lf = state.leftPlan.frames[Math.min(state.frameIndex, state.leftPlan.frames.length - 1)];
            statLeftVisited.textContent = String(lf ? lf.visited.size : 0);
            if (state.frameIndex >= state.leftPlan.frames.length - 1) {
              statLeftCost.textContent = state.leftPlan.found ? String(state.leftPlan.realCost) : "Không tới";
            }
          }
          const rf = state.rightPlan.frames[Math.min(state.frameIndex, state.rightPlan.frames.length - 1)];
          statRightVisited.textContent = String(rf ? rf.visited.size : 0);
          if (state.frameIndex >= state.rightPlan.frames.length - 1) {
            statRightCost.textContent = state.rightPlan.found ? String(state.rightPlan.realCost) : "Không tới";
          }

          renderAll();

          if (state.frameIndex >= maxFrames - 1) {
            stopAnim();
            if (state.rightPlan.found) {
              CSLab.Sound.success();
              if (state.mode === "race" && state.leftPlan) {
                summaryBadge.textContent =
                  "A* quét " + state.rightPlan.visitedCount + " ô vs " +
                  state.leftAlgo.toUpperCase() + " quét " + state.leftPlan.visitedCount + " ô";
                summaryBadge.className = "badge badge-emerald";
              } else {
                const humanCost = Number(statHumanCost.textContent || 0);
                const reached = state.humanPath.length > 0 &&
                  state.humanPath[state.humanPath.length - 1].r === state.goal.r &&
                  state.humanPath[state.humanPath.length - 1].c === state.goal.c;
                summaryBadge.textContent = reached
                  ? "Đường của em: phí " + humanCost + " • A* tối ưu: phí " + state.rightPlan.realCost
                  : "A* tìm được đường tối ưu phí " + state.rightPlan.realCost + "!";
                summaryBadge.className = "badge badge-gold";
              }
            } else {
              CSLab.Sound.fail();
              summaryBadge.textContent = "Đích đang bị tường bịt kín!";
              summaryBadge.className = "badge badge-rose";
            }
          }
        }, state.speedMs);
      }

      // Wire controls
      runBtn.addEventListener("click", startSimulation);
      container.querySelector("#path-clear-result-btn").addEventListener("click", function () {
        CSLab.Sound.click();
        clearSearchOverlay();
        state.humanPath = [{ r: state.start.r, c: state.start.c }];
        updateHumanCost();
        renderAll();
      });

      container.querySelectorAll("[data-tool]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          CSLab.Sound.click();
          state.tool = btn.getAttribute("data-tool");
          container.querySelectorAll("[data-tool]").forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
        });
      });

      container.querySelectorAll("[data-preset]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          CSLab.Sound.click();
          applyPreset(btn.getAttribute("data-preset"));
        });
      });

      container.querySelectorAll("#path-left-algo-seg .seg-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          CSLab.Sound.click();
          state.leftAlgo = btn.getAttribute("data-left");
          container.querySelectorAll("#path-left-algo-seg .seg-btn").forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
          leftTitle.textContent = state.leftAlgo === "bfs"
            ? "🌊 BFS — Loang đều mọi hướng"
            : "📐 Dijkstra — Né kẹt xe, không có la bàn";
          clearSearchOverlay();
          renderAll();
        });
      });

      container.querySelectorAll("#path-mode-seg .seg-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          CSLab.Sound.click();
          state.mode = btn.getAttribute("data-mode");
          container.querySelectorAll("#path-mode-seg .seg-btn").forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
          clearSearchOverlay();
          if (state.mode === "race") {
            raceWrap.classList.remove("single-col");
            leftCard.style.display = "";
            humanBanner.style.display = "none";
            rightTitle.textContent = "⚡ A* (A-Star) — Hướng thẳng đích";
            runBtn.textContent = "▶ Bắt đầu chạy";
          } else {
            raceWrap.classList.add("single-col");
            leftCard.style.display = "none";
            humanBanner.style.display = "flex";
            rightTitle.textContent = "✍️ Bản đồ của em vs ⚡ A*";
            state.humanPath = [{ r: state.start.r, c: state.start.c }];
            updateHumanCost();
            runBtn.textContent = "🤖 So sánh với A*";
          }
          setTimeout(renderAll, 20);
        });
      });

      container.querySelector("#path-speed-range").addEventListener("input", function (e) {
        const v = Number(e.target.value);
        state.speedMs = v === 1 ? 70 : v === 2 ? 32 : 12;
      });

      this._onResize = renderAll;
      this._stop = stopAnim;
      applyPreset("trap");
      global.addEventListener("resize", renderAll);
    },
    onShow: function () {
      if (this._onResize) setTimeout(this._onResize, 20);
    },
    onHide: function () {
      if (this._stop) this._stop();
    }
  };
})(window);
