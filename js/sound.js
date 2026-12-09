/* ============================================================================
   SOUND STUB — Giữ giao diện yên tĩnh, không phát âm thanh ngoài ý muốn
   ============================================================================ */
(function (global) {
  "use strict";

  const CSLab = (global.CSLab = global.CSLab || {});
  CSLab.Modules = CSLab.Modules || {};

  function noop() {}

  CSLab.Sound = {
    isEnabled: function () { return false; },
    setEnabled: function () { return false; },
    toggleEnabled: function () { return false; },
    click: noop,
    toggle: noop,
    tone: noop,
    step: noop,
    pulse: noop,
    fail: noop,
    success: noop
  };
})(window);
