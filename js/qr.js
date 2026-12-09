/**
 * Offline ISO/IEC 18004 QR Code Model 2 Generator (Byte mode UTF-8, EC Level M, V1-V14)
 * Pure JS, zero dependencies, exports window.StemQR.
 */
(function (global) {
  "use strict";

  var EC_LEVEL_M = 0; // 2-bit QR format code for M = 00
  var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | 1;
  var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);
  var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | 1;

  var VERSION_SPECS = {
    1:  { blocks: [[26, 16]], align: [] },
    2:  { blocks: [[44, 28]], align: [6, 18] },
    3:  { blocks: [[70, 44]], align: [6, 22] },
    4:  { blocks: [[50, 32], [50, 32]], align: [6, 26] },
    5:  { blocks: [[67, 43], [67, 43]], align: [6, 30] },
    6:  { blocks: [[43, 27], [43, 27], [43, 27], [43, 27]], align: [6, 34] },
    7:  { blocks: [[49, 31], [49, 31], [49, 31], [49, 31]], align: [6, 22, 38] },
    8:  { blocks: [[60, 38], [60, 38], [61, 39], [61, 39]], align: [6, 24, 42] },
    9:  { blocks: [[58, 36], [58, 36], [58, 36], [59, 37], [59, 37]], align: [6, 26, 46] },
    10: { blocks: [[69, 43], [69, 43], [69, 43], [69, 43], [70, 44]], align: [6, 28, 50] },
    11: { blocks: [[80, 50], [81, 51], [81, 51], [81, 51], [81, 51]], align: [6, 30, 54] },
    12: { blocks: [[58, 36], [58, 36], [58, 36], [58, 36], [58, 36], [58, 36], [59, 37], [59, 37]], align: [6, 32, 58] },
    13: { blocks: [[59, 37], [59, 37], [59, 37], [59, 37], [59, 37], [59, 37], [59, 37], [59, 37], [60, 38]], align: [6, 34, 62] },
    14: { blocks: [[64, 40], [64, 40], [64, 40], [64, 40], [65, 41], [65, 41], [65, 41], [65, 41], [65, 41]], align: [6, 26, 46, 66] }
  };

  // GF(256) lookup tables (primitive polynomial 0x11d)
  var EXP_TABLE = new Array(256);
  var LOG_TABLE = new Array(256);
  (function initGF() {
    for (var i = 0; i < 8; i++) EXP_TABLE[i] = 1 << i;
    for (var i = 8; i < 256; i++) {
      EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i++) LOG_TABLE[EXP_TABLE[i]] = i;
  })();

  function glog(n) {
    if (n < 1) throw new Error("glog(" + n + ")");
    return LOG_TABLE[n];
  }

  function gexp(n) {
    while (n < 0) n += 255;
    while (n >= 256) n -= 255;
    return EXP_TABLE[n];
  }

  function Poly(num, shift) {
    var offset = 0;
    while (offset < num.length && num[offset] === 0) offset++;
    this.num = new Array(num.length - offset + shift);
    for (var i = 0; i < num.length - offset; i++) this.num[i] = num[i + offset];
    for (var i = num.length - offset; i < this.num.length; i++) this.num[i] = 0;
  }

  Poly.prototype.multiply = function (other) {
    var res = new Array(this.num.length + other.num.length - 1).fill(0);
    for (var i = 0; i < this.num.length; i++) {
      for (var j = 0; j < other.num.length; j++) {
        if (this.num[i] !== 0 && other.num[j] !== 0) {
          res[i + j] ^= gexp(glog(this.num[i]) + glog(other.num[j]));
        }
      }
    }
    return new Poly(res, 0);
  };

  Poly.prototype.mod = function (other) {
    if (this.num.length - other.num.length < 0) return this;
    var ratio = glog(this.num[0]) - glog(other.num[0]);
    var res = this.num.slice();
    for (var i = 0; i < other.num.length; i++) {
      res[i] ^= gexp(glog(other.num[i]) + ratio);
    }
    return new Poly(res, 0).mod(other);
  };

  function getErrorCorrectPoly(ecCount) {
    var a = new Poly([1], 0);
    for (var i = 0; i < ecCount; i++) {
      a = a.multiply(new Poly([1, gexp(i)], 0));
    }
    return a;
  }

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return Array.from(new TextEncoder().encode(str));
    }
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) {
        bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else {
        bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return bytes;
  }

  function bchDigit(data) {
    var d = 0;
    while (data !== 0) { d++; data >>>= 1; }
    return d;
  }

  function bchTypeInfo(data) {
    var d = data << 10;
    while (bchDigit(d) - bchDigit(G15) >= 0) {
      d ^= G15 << (bchDigit(d) - bchDigit(G15));
    }
    return ((data << 10) | d) ^ G15_MASK;
  }

  function bchTypeNumber(version) {
    var d = version << 12;
    while (bchDigit(d) - bchDigit(G18) >= 0) {
      d ^= G18 << (bchDigit(d) - bchDigit(G18));
    }
    return (version << 12) | d;
  }

  function chooseVersion(byteLen) {
    for (var v = 1; v <= 14; v++) {
      var blocks = VERSION_SPECS[v].blocks;
      var totalDataBytes = 0;
      for (var i = 0; i < blocks.length; i++) totalDataBytes += blocks[i][1];
      var lenBits = v < 10 ? 8 : 16;
      var totalBitsNeeded = 4 + lenBits + byteLen * 8;
      if (totalBitsNeeded <= totalDataBytes * 8) return v;
    }
    throw new Error("QR payload too long (> V14 EC-M capacity)");
  }

  function createDataBytes(bytes, version) {
    var blocks = VERSION_SPECS[version].blocks;
    var totalDataCount = 0;
    for (var i = 0; i < blocks.length; i++) totalDataCount += blocks[i][1];
    var bitLimit = totalDataCount * 8;

    var bits = [];
    function putBits(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push(((val >>> i) & 1) === 1);
    }

    putBits(4, 4); // MODE_8BIT_BYTE = 0100
    putBits(bytes.length, version < 10 ? 8 : 16);
    for (var i = 0; i < bytes.length; i++) putBits(bytes[i], 8);

    // Terminator
    var term = Math.min(4, bitLimit - bits.length);
    for (var i = 0; i < term; i++) bits.push(false);
    while (bits.length % 8 !== 0) bits.push(false);

    var padIdx = 0;
    while (bits.length < bitLimit) {
      putBits(padIdx % 2 === 0 ? 0xEC : 0x11, 8);
      padIdx++;
    }

    var dataBytes = new Array(totalDataCount);
    for (var i = 0; i < totalDataCount; i++) {
      var b = 0;
      for (var j = 0; j < 8; j++) {
        if (bits[i * 8 + j]) b |= (1 << (7 - j));
      }
      dataBytes[i] = b;
    }

    // Split into RS blocks
    var offset = 0;
    var maxDc = 0, maxEc = 0;
    var dcData = [], ecData = [];
    for (var r = 0; r < blocks.length; r++) {
      var totalCount = blocks[r][0];
      var dcCount = blocks[r][1];
      var ecCount = totalCount - dcCount;
      maxDc = Math.max(maxDc, dcCount);
      maxEc = Math.max(maxEc, ecCount);

      var dc = dataBytes.slice(offset, offset + dcCount);
      offset += dcCount;
      dcData.push(dc);

      var rsPoly = getErrorCorrectPoly(ecCount);
      var rawPoly = new Poly(dc, rsPoly.num.length - 1);
      var modPoly = rawPoly.mod(rsPoly);
      var ec = new Array(rsPoly.num.length - 1).fill(0);
      for (var i = 0; i < ec.length; i++) {
        var modIndex = i + modPoly.num.length - ec.length;
        ec[i] = modIndex >= 0 ? modPoly.num[modIndex] : 0;
      }
      ecData.push(ec);
    }

    var out = [];
    for (var i = 0; i < maxDc; i++) {
      for (var r = 0; r < blocks.length; r++) {
        if (i < dcData[r].length) out.push(dcData[r][i]);
      }
    }
    for (var i = 0; i < maxEc; i++) {
      for (var r = 0; r < blocks.length; r++) {
        if (i < ecData[r].length) out.push(ecData[r][i]);
      }
    }
    return out;
  }

  function maskFn(pattern, i, j) {
    switch (pattern) {
      case 0: return (i + j) % 2 === 0;
      case 1: return i % 2 === 0;
      case 2: return j % 3 === 0;
      case 3: return (i + j) % 3 === 0;
      case 4: return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
      case 5: return ((i * j) % 2) + ((i * j) % 3) === 0;
      case 6: return (((i * j) % 2) + ((i * j) % 3)) % 2 === 0;
      case 7: return (((i * j) % 3) + ((i + j) % 2)) % 2 === 0;
      default: return false;
    }
  }

  function setupPositionProbePattern(modules, count, row, col) {
    for (var r = -1; r <= 7; r++) {
      if (row + r <= -1 || count <= row + r) continue;
      for (var c = -1; c <= 7; c++) {
        if (col + c <= -1 || count <= col + c) continue;
        var dark = (0 <= r && r <= 6 && (c === 0 || c === 6)) ||
                   (0 <= c && c <= 6 && (r === 0 || r === 6)) ||
                   (2 <= r && r <= 4 && 2 <= c && c <= 4);
        modules[row + r][col + c] = dark;
      }
    }
  }

  function setupPositionAdjustPattern(modules, version) {
    var pos = VERSION_SPECS[version].align;
    for (var i = 0; i < pos.length; i++) {
      for (var j = 0; j < pos.length; j++) {
        var row = pos[i], col = pos[j];
        if (modules[row][col] !== null) continue;
        for (var r = -2; r <= 2; r++) {
          for (var c = -2; c <= 2; c++) {
            modules[row + r][col + c] = (r === -2 || r === 2 || c === -2 || c === 2 || (r === 0 && c === 0));
          }
        }
      }
    }
  }

  function setupTypeInfo(modules, count, maskPattern, test) {
    var data = (EC_LEVEL_M << 3) | maskPattern;
    var bits = bchTypeInfo(data);
    for (var i = 0; i < 15; i++) {
      var mod = !test && (((bits >> i) & 1) === 1);
      if (i < 6) modules[i][8] = mod;
      else if (i < 8) modules[i + 1][8] = mod;
      else modules[count - 15 + i][8] = mod;

      if (i < 8) modules[8][count - i - 1] = mod;
      else if (i < 9) modules[8][15 - i] = mod;
      else modules[8][15 - i - 1] = mod;
    }
    modules[count - 8][8] = !test;
  }

  function setupTypeNumber(modules, count, version, test) {
    var bits = bchTypeNumber(version);
    for (var i = 0; i < 18; i++) {
      var mod = !test && (((bits >> i) & 1) === 1);
      modules[Math.floor(i / 3)][(i % 3) + count - 8 - 3] = mod;
      modules[(i % 3) + count - 8 - 3][Math.floor(i / 3)] = mod;
    }
  }

  function mapData(modules, count, dataBytes, maskPattern) {
    var inc = -1;
    var row = count - 1;
    var bitIndex = 7;
    var byteIndex = 0;

    for (var col = count - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      while (true) {
        for (var c = 0; c < 2; c++) {
          if (modules[row][col - c] === null) {
            var dark = false;
            if (byteIndex < dataBytes.length) {
              dark = (((dataBytes[byteIndex] >>> bitIndex) & 1) === 1);
            }
            if (maskFn(maskPattern, row, col - c)) dark = !dark;
            modules[row][col - c] = dark;
            bitIndex--;
            if (bitIndex === -1) {
              byteIndex++;
              bitIndex = 7;
            }
          }
        }
        row += inc;
        if (row < 0 || count <= row) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }
  }

  function lostPoint(modules) {
    var n = modules.length;
    var lost = 0;

    // Level 1: 5+ same color in row/col
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        var same = 0;
        var dark = modules[r][c];
        for (var dr = -1; dr <= 1; dr++) {
          if (r + dr < 0 || r + dr >= n) continue;
          for (var dc = -1; dc <= 1; dc++) {
            if (c + dc < 0 || c + dc >= n) continue;
            if (dr === 0 && dc === 0) continue;
            if (dark === modules[r + dr][c + dc]) same++;
          }
        }
        if (same > 5) lost += 3 + same - 5;
      }
    }

    // Level 2: 2x2 blocks
    for (var r = 0; r < n - 1; r++) {
      for (var c = 0; c < n - 1; c++) {
        var cnt = 0;
        if (modules[r][c]) cnt++;
        if (modules[r + 1][c]) cnt++;
        if (modules[r][c + 1]) cnt++;
        if (modules[r + 1][c + 1]) cnt++;
        if (cnt === 0 || cnt === 4) lost += 3;
      }
    }

    // Level 3: finder-like 1:1:3:1:1 patterns
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n - 6; c++) {
        if (modules[r][c] && !modules[r][c + 1] && modules[r][c + 2] &&
            modules[r][c + 3] && modules[r][c + 4] && !modules[r][c + 5] && modules[r][c + 6]) {
          lost += 40;
        }
      }
    }
    for (var c = 0; c < n; c++) {
      for (var r = 0; r < n - 6; r++) {
        if (modules[r][c] && !modules[r + 1][c] && modules[r + 2][c] &&
            modules[r + 3][c] && modules[r + 4][c] && !modules[r + 5][c] && modules[r + 6][c]) {
          lost += 40;
        }
      }
    }

    // Level 4: dark ratio
    var darkCount = 0;
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) if (modules[r][c]) darkCount++;
    }
    var ratio = Math.abs((100 * darkCount) / (n * n) - 50) / 5;
    lost += Math.floor(ratio) * 10;
    return lost;
  }

  function buildMatrix(version, dataBytes, maskPattern, test) {
    var count = version * 4 + 17;
    var modules = new Array(count);
    for (var r = 0; r < count; r++) modules[r] = new Array(count).fill(null);

    setupPositionProbePattern(modules, count, 0, 0);
    setupPositionProbePattern(modules, count, count - 7, 0);
    setupPositionProbePattern(modules, count, 0, count - 7);
    setupPositionAdjustPattern(modules, version);

    for (var i = 8; i < count - 8; i++) {
      if (modules[i][6] === null) modules[i][6] = (i % 2 === 0);
      if (modules[6][i] === null) modules[6][i] = (i % 2 === 0);
    }

    setupTypeInfo(modules, count, maskPattern, test);
    if (version >= 7) setupTypeNumber(modules, count, version, test);
    mapData(modules, count, dataBytes, maskPattern);
    return modules;
  }

  function generateMatrix(text) {
    var bytes = toUtf8Bytes(String(text || ""));
    var version = chooseVersion(bytes.length);
    var dataBytes = createDataBytes(bytes, version);

    var bestMask = 0;
    var minLost = Infinity;
    for (var m = 0; m < 8; m++) {
      var testMat = buildMatrix(version, dataBytes, m, true);
      var lp = lostPoint(testMat);
      if (lp < minLost) {
        minLost = lp;
        bestMask = m;
      }
    }
    return buildMatrix(version, dataBytes, bestMask, false);
  }

  function toSVG(text, sizePx, fgColor, bgColor) {
    var matrix = generateMatrix(text);
    var n = matrix.length;
    var quiet = 4;
    var total = n + quiet * 2;
    var size = sizePx || 220;
    var fg = fgColor || "#002244";
    var bg = bgColor || "#FFFFFF";

    var paths = [];
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (matrix[r][c]) {
          paths.push("M" + (c + quiet) + "," + (r + quiet) + "h1v1h-1z");
        }
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + " " + total +
      '" width="' + size + '" height="' + size + '" shape-rendering="crispEdges" role="img" aria-label="QR Code">' +
      '<rect width="' + total + '" height="' + total + '" fill="' + bg + '"/>' +
      '<path d="' + paths.join("") + '" fill="' + fg + '"/></svg>';
  }

  function renderToContainer(el, text, sizePx, fgColor, bgColor) {
    if (!el) return;
    el.innerHTML = toSVG(text, sizePx, fgColor, bgColor);
  }

  global.StemQR = {
    generateMatrix: generateMatrix,
    toSVG: toSVG,
    renderToContainer: renderToContainer
  };
})(window);
