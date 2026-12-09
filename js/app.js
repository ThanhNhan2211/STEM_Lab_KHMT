/* ============================================================================
   APP COORDINATOR — Điều phối 2 Phân khu & 6 Phòng Lab Tương Tác
   ============================================================================ */
(function (global) {
  "use strict";

  const CSLab = (global.CSLab = global.CSLab || {});

  document.addEventListener("DOMContentLoaded", function () {
    const state = {
      activePillar: "sys",
      selectedByPillar: {
        sys: "sys_cpu",
        algo: "algo_path"
      },
      activeModule: null,
      mounted: new Set()
    };

    const pillarBtns = document.querySelectorAll(".pillar-btn");
    const pillarPanels = document.querySelectorAll(".pillar-panel");
    const subnavCards = document.querySelectorAll(".subnav-card");
    const btnFullscreen = document.getElementById("btn-fullscreen");
    const btnCareer = document.getElementById("btn-career");
    const careerModal = document.getElementById("career-modal");
    const btnCloseCareer = document.getElementById("btn-close-career");
    const btnCloseCareer2 = document.getElementById("btn-close-career-2");

    function activateModule(modKey) {
      if (state.activeModule && state.activeModule !== modKey) {
        const prevMod = CSLab.Modules[state.activeModule];
        if (prevMod && typeof prevMod.onHide === "function") {
          prevMod.onHide();
        }
      }

      document.querySelectorAll(".module-pane").forEach(function (pane) {
        pane.classList.toggle("active", pane.id === "module-" + modKey);
      });

      subnavCards.forEach(function (card) {
        if (card.getAttribute("data-pillar") === state.activePillar) {
          card.classList.toggle("active", card.getAttribute("data-module") === modKey);
        }
      });

      const container = document.getElementById("module-" + modKey);
      const mod = CSLab.Modules[modKey];
      if (container && mod) {
        if (!state.mounted.has(modKey)) {
          mod.mount(container);
          state.mounted.add(modKey);
        }
        if (typeof mod.onShow === "function") {
          mod.onShow();
        }
      }
      state.activeModule = modKey;
    }

    function activatePillar(pillarKey) {
      state.activePillar = pillarKey;

      pillarBtns.forEach(function (btn) {
        const isActive = btn.getAttribute("data-pillar") === pillarKey;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", isActive ? "true" : "false");
      });

      pillarPanels.forEach(function (panel) {
        panel.classList.toggle("active", panel.id === "pillar-" + pillarKey);
      });

      const targetMod = state.selectedByPillar[pillarKey];
      activateModule(targetMod);
    }

    pillarBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activatePillar(btn.getAttribute("data-pillar"));
      });
    });

    subnavCards.forEach(function (card) {
      card.addEventListener("click", function () {
        const modKey = card.getAttribute("data-module");
        const pillarKey = card.getAttribute("data-pillar");
        state.selectedByPillar[pillarKey] = modKey;
        if (state.activePillar !== pillarKey) {
          activatePillar(pillarKey);
        } else {
          activateModule(modKey);
        }
      });
    });

    if (btnFullscreen) {
      btnFullscreen.addEventListener("click", function () {
        try {
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
          } else {
            document.exitFullscreen();
          }
        } catch (e) {
          // Bỏ qua nếu trình duyệt chặn fullscreen
        }
      });
    }

    function openCareer() {
      careerModal.hidden = false;
    }
    function closeCareer() {
      careerModal.hidden = true;
    }

    btnCareer.addEventListener("click", openCareer);
    btnCloseCareer.addEventListener("click", closeCareer);
    btnCloseCareer2.addEventListener("click", closeCareer);
    careerModal.addEventListener("click", function (e) {
      if (e.target === careerModal) closeCareer();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !careerModal.hidden) {
        closeCareer();
      }
    });

    // Khởi động mặc định vào Mô phỏng Hệ thống Máy tính — X-Quang CPU
    activatePillar("sys");
  });
})(window);
