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

    // Form tư vấn & cấu hình link Form
    const STORAGE_FORM_KEY = "stem_lab_khmt_form_url";
    const btnForm = document.getElementById("btn-form");
    const formModal = document.getElementById("form-modal");
    const btnCloseForm = document.getElementById("btn-close-form");
    const btnOpenFormNewtab = document.getElementById("btn-open-form-newtab");
    const formIframe = document.getElementById("form-iframe");
    const formCurrentStatus = document.getElementById("form-current-status");
    const btnToggleFormAdmin = document.getElementById("btn-toggle-form-admin");
    const formAdminDrawer = document.getElementById("form-admin-drawer");
    const formAdminAuth = document.getElementById("form-admin-auth");
    const formAdminPass = document.getElementById("form-admin-pass");
    const btnUnlockFormAdmin = document.getElementById("btn-unlock-form-admin");
    const formAdminAuthMsg = document.getElementById("form-admin-auth-msg");
    const formAdminPanel = document.getElementById("form-admin-panel");
    const formUrlInput = document.getElementById("form-url-input");
    const btnSaveFormLocal = document.getElementById("btn-save-form-local");
    const btnDownloadConfig = document.getElementById("btn-download-config");
    const btnResetFormUrl = document.getElementById("btn-reset-form-url");
    const formAdminMsg = document.getElementById("form-admin-msg");

    const cfg = global.LAB_CONFIG || {};
    let currentFormUrl = (function () {
      try {
        return global.localStorage.getItem(STORAGE_FORM_KEY) || cfg.FORM_URL || "";
      } catch (e) {
        return cfg.FORM_URL || "";
      }
    })();

    function toEmbedUrl(rawUrl) {
      if (!rawUrl) return "";
      if (rawUrl.indexOf("docs.google.com/forms") !== -1 && rawUrl.indexOf("embedded=true") === -1) {
        return rawUrl + (rawUrl.indexOf("?") === -1 ? "?embedded=true" : "&embedded=true");
      }
      return rawUrl;
    }

    function syncFormUi(loadFrame) {
      btnOpenFormNewtab.href = currentFormUrl || "#";
      formUrlInput.value = currentFormUrl || "";
      const isOverride = (function () {
        try {
          return Boolean(global.localStorage.getItem(STORAGE_FORM_KEY));
        } catch (e) {
          return false;
        }
      })();
      formCurrentStatus.textContent = isOverride ? "Đang dùng link tạm trên máy này" : "Đang dùng link mặc định (config.js)";
      if (loadFrame && currentFormUrl) {
        formIframe.src = toEmbedUrl(currentFormUrl);
      }
    }

    // Tùy chọn PA2: nếu có REMOTE_CONFIG_URL trong config.js, tự đồng bộ link mới nhất
    if (cfg.REMOTE_CONFIG_URL && typeof global.fetch === "function") {
      global.fetch(cfg.REMOTE_CONFIG_URL, { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (data && data.formUrl) {
            currentFormUrl = data.formUrl;
            syncFormUi(!formModal.hidden);
          }
        })
        .catch(function () {});
    }

    function openFormModal() {
      syncFormUi(true);
      formModal.hidden = false;
    }
    function closeFormModal() {
      formModal.hidden = true;
    }

    btnForm.addEventListener("click", openFormModal);
    btnCloseForm.addEventListener("click", closeFormModal);
    formModal.addEventListener("click", function (e) {
      if (e.target === formModal) closeFormModal();
    });

    btnToggleFormAdmin.addEventListener("click", function () {
      formAdminDrawer.hidden = !formAdminDrawer.hidden;
    });

    function unlockFormAdmin() {
      const expected = cfg.ADMIN_PASSWORD || "cntt";
      if (formAdminPass.value.trim() === expected) {
        formAdminAuth.hidden = true;
        formAdminPanel.hidden = false;
        formAdminAuthMsg.textContent = "";
      } else {
        formAdminAuthMsg.textContent = "Sai mật khẩu!";
      }
    }

    btnUnlockFormAdmin.addEventListener("click", unlockFormAdmin);
    formAdminPass.addEventListener("keydown", function (e) {
      if (e.key === "Enter") unlockFormAdmin();
    });

    btnSaveFormLocal.addEventListener("click", function () {
      const nextUrl = formUrlInput.value.trim();
      if (!nextUrl || nextUrl.indexOf("http") !== 0) {
        formAdminMsg.style.color = "#fda4af";
        formAdminMsg.textContent = "Vui lòng dán link hợp lệ bắt đầu bằng https://";
        return;
      }
      currentFormUrl = nextUrl;
      try {
        global.localStorage.setItem(STORAGE_FORM_KEY, nextUrl);
      } catch (e) {}
      syncFormUi(true);

      if (cfg.REMOTE_CONFIG_URL && typeof global.fetch === "function") {
        formAdminMsg.style.color = "#7dd3fc";
        formAdminMsg.textContent = "Đang đồng bộ link lên đám mây cho toàn trang web...";
        global.fetch(cfg.REMOTE_CONFIG_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            password: cfg.ADMIN_PASSWORD || "cntt",
            formUrl: nextUrl
          })
        })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (res && res.ok) {
              formAdminMsg.style.color = "#6ee7b7";
              formAdminMsg.textContent = "✅ Đã cập nhật toàn cầu! Mọi điện thoại mở web đều sẽ dùng link mới này.";
            } else {
              formAdminMsg.style.color = "#fda4af";
              formAdminMsg.textContent = "Đã lưu trên máy này, nhưng đồng bộ đám mây báo lỗi: " + ((res && res.error) || "Không rõ");
            }
          })
          .catch(function () {
            formAdminMsg.style.color = "#fcd34d";
            formAdminMsg.textContent = "Đã lưu trên máy này! Không kết nối được máy chủ đồng bộ đám mây.";
          });
      } else {
        formAdminMsg.style.color = "#6ee7b7";
        formAdminMsg.textContent = "Đã áp dụng trên máy này! Để mọi điện thoại khác tự nhận, hãy dán URL Google Apps Script vào REMOTE_CONFIG_URL (config.js) hoặc bấm 'Tải config.js cho GitHub'.";
      }
    });

    btnResetFormUrl.addEventListener("click", function () {
      try {
        global.localStorage.removeItem(STORAGE_FORM_KEY);
      } catch (e) {}
      currentFormUrl = cfg.FORM_URL || "";
      syncFormUi(true);
      formAdminMsg.style.color = "#fcd34d";
      formAdminMsg.textContent = "Đã khôi phục về link mặc định trong config.js.";
    });

    btnDownloadConfig.addEventListener("click", function () {
      const nextUrl = formUrlInput.value.trim() || currentFormUrl;
      const content = [
        "window.LAB_CONFIG = {",
        '  FORM_URL: ' + JSON.stringify(nextUrl) + ",",
        '  ADMIN_PASSWORD: ' + JSON.stringify(cfg.ADMIN_PASSWORD || "cntt") + ",",
        '  REMOTE_CONFIG_URL: ' + JSON.stringify(cfg.REMOTE_CONFIG_URL || ""),
        "};"
      ].join("\n");
      const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "config.js";
      a.click();
      URL.revokeObjectURL(a.href);
      formAdminMsg.style.color = "#6ee7b7";
      formAdminMsg.textContent = "Đã tải file config.js mới! Thay file này trên GitHub để cập nhật cho tất cả người dùng.";
    });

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
      if (e.key === "Escape") {
        if (!careerModal.hidden) closeCareer();
        if (!formModal.hidden) closeFormModal();
      }
    });

    // Khởi động mặc định vào Mô phỏng Hệ thống Máy tính — X-Quang CPU
    activatePillar("sys");
  });
})(window);
