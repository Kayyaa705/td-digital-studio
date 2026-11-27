/**
 * Cấu hình dùng chung cho hệ thống Portfolio, Cỗ máy tự tạo Menu QR & Demo thương mại.
 * Sử dụng classic script (window.MM_CONFIG & window.MM_UTILS) để chạy mượt
 * cả khi mở trực tiếp qua file://, localhost hoặc host trên Netlify/Cloudflare Pages.
 */
(function (global) {
  'use strict';

  var DEFAULT_CONFIG = {
    brandName: 'TD Digital Studio',
    ownerName: 'Tấn Đức',
    zaloPhone: '',
    email: 'tanduc705@gmail.com',
    bankId: '970454',
    bankDisplayName: 'MoMo / VietQR (Nhận từ mọi Ngân hàng & Ví MoMo)',
    bankAccountNo: '99MM24058M71188393',
    bankAccountName: 'TAN DUC',
    staticQrRelPath: 'assets/momo-qr-card.png',
    cleanQrRelPath: 'assets/momo-qr-clean.png',
    dynamicVietQrSupported: true,
    portfolioUrl: 'https://kayyaa705.github.io/td-digital-studio'
  };

  var STORAGE_KEY = 'mm_user_config_v2';
  var memoryFallbackConfig = null;

  function safeGetStorage(key) {
    try {
      if (global.localStorage) {
        return global.localStorage.getItem(key);
      }
    } catch (e) {
      // Trình duyệt có thể chặn localStorage trên file://
    }
    return null;
  }

  function safeSetStorage(key, value) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, value);
        return true;
      }
    } catch (e) {
      // Fallback sang bộ nhớ tạm trong phiên
    }
    return false;
  }

  function mergeConfig(base, override) {
    var result = {};
    var k;
    for (k in base) {
      if (Object.prototype.hasOwnProperty.call(base, k)) {
        result[k] = base[k];
      }
    }
    if (override && typeof override === 'object') {
      for (k in override) {
        if (
          Object.prototype.hasOwnProperty.call(override, k) &&
          override[k] !== undefined &&
          override[k] !== null
        ) {
          if (typeof override[k] === 'boolean') {
            result[k] = override[k];
          } else if (String(override[k]).trim() !== '' || k === 'zaloPhone') {
            result[k] = String(override[k]).trim();
          }
        }
      }
    }
    return result;
  }

  function getConfig() {
    var storedRaw = safeGetStorage(STORAGE_KEY);
    var parsed = null;
    if (storedRaw) {
      try {
        parsed = JSON.parse(storedRaw);
      } catch (e) {
        parsed = null;
      }
    }
    if (!parsed && memoryFallbackConfig) {
      parsed = memoryFallbackConfig;
    }
    return mergeConfig(DEFAULT_CONFIG, parsed);
  }

  function saveConfig(newCfg) {
    var merged = mergeConfig(getConfig(), newCfg);
    memoryFallbackConfig = merged;
    safeSetStorage(STORAGE_KEY, JSON.stringify(merged));
    return merged;
  }

  function resetConfig() {
    memoryFallbackConfig = null;
    try {
      if (global.localStorage) {
        global.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      // Bỏ qua nếu localStorage bị chặn
    }
    return mergeConfig(DEFAULT_CONFIG, null);
  }

  function formatVND(amount) {
    var num = Number(amount);
    if (!isFinite(num)) {
      num = 0;
    }
    var rounded = Math.round(num);
    var sign = rounded < 0 ? '-' : '';
    var digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return sign + digits + 'đ';
  }

  function cleanPhone(phone) {
    var digits = String(phone || '').replace(/\D/g, '');
    if (!digits) {
      return '';
    }
    if (digits.indexOf('84') === 0 && digits.length >= 10) {
      digits = '0' + digits.slice(2);
    } else if (digits.length === 9 && digits.charAt(0) !== '0') {
      digits = '0' + digits;
    }
    return digits;
  }

  function hasZalo() {
    var cleaned = cleanPhone(getConfig().zaloPhone);
    return /^0[35789]\d{8}$/.test(cleaned);
  }

  function getZaloUrl(phone) {
    var cleaned = cleanPhone(phone || getConfig().zaloPhone);
    if (!cleaned) {
      return '';
    }
    return 'https://zalo.me/' + cleaned;
  }

  function getStaticQrUrl(basePrefix) {
    var cfg = getConfig();
    var prefix = basePrefix !== undefined && basePrefix !== null ? String(basePrefix) : './';
    return prefix + (cfg.staticQrRelPath || 'assets/momo-qr-card.png');
  }

  function getVietQrUrl(options) {
    var cfg = getConfig();
    var opts = options || {};
    var bankId = String(opts.bankId || cfg.bankId || '').trim();
    var accountNo = String(opts.accountNo || cfg.bankAccountNo || '').replace(/\s+/g, '');
    var accountName = String(opts.accountName || cfg.bankAccountName || '').trim();
    var useDynamic = opts.bankId || opts.accountNo ? true : !!cfg.dynamicVietQrSupported;

    if (useDynamic && bankId && accountNo) {
      var amount = Math.max(0, Math.round(Number(opts.amount) || 0));
      var addInfo = encodeURIComponent(String(opts.addInfo || '').trim());
      return (
        'https://img.vietqr.io/image/' +
        encodeURIComponent(bankId) +
        '-' +
        encodeURIComponent(accountNo) +
        '-compact2.png?amount=' +
        amount +
        '&addInfo=' +
        addInfo +
        '&accountName=' +
        encodeURIComponent(accountName)
      );
    }
    return getStaticQrUrl(opts.basePrefix);
  }

  function getMailtoUrl(subject, body) {
    var cfg = getConfig();
    return (
      'mailto:' +
      encodeURIComponent(cfg.email || 'tanduc705@gmail.com') +
      '?subject=' +
      encodeURIComponent(String(subject || 'Đơn đặt hàng mới')) +
      '&body=' +
      encodeURIComponent(String(body || ''))
    );
  }

  function sendOrderEmail(orderPayload) {
    var cfg = getConfig();
    var targetEmail = cfg.email || 'tanduc705@gmail.com';
    if (typeof global.fetch !== 'function') {
      return Promise.resolve({ ok: false, fallback: true });
    }
    return global
      .fetch('https://formsubmit.co/ajax/' + encodeURIComponent(targetEmail), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(orderPayload || {})
      })
      .then(function (res) {
        return res.json().catch(function () {
          return { ok: res.ok };
        });
      })
      .catch(function () {
        return { ok: false, fallback: true };
      });
  }

  function fallbackCopy(text) {
    try {
      var textarea = global.document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      global.document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      var ok = global.document.execCommand('copy');
      global.document.body.removeChild(textarea);
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  function copyText(text) {
    var content = String(text || '');
    if (
      global.navigator &&
      global.navigator.clipboard &&
      typeof global.navigator.clipboard.writeText === 'function'
    ) {
      return global.navigator.clipboard.writeText(content).then(
        function () {
          return true;
        },
        function () {
          return fallbackCopy(content);
        }
      );
    }
    return Promise.resolve(fallbackCopy(content));
  }

  global.MM_CONFIG = DEFAULT_CONFIG;
  global.MM_UTILS = {
    getConfig: getConfig,
    saveConfig: saveConfig,
    resetConfig: resetConfig,
    formatVND: formatVND,
    cleanPhone: cleanPhone,
    hasZalo: hasZalo,
    getZaloUrl: getZaloUrl,
    getStaticQrUrl: getStaticQrUrl,
    getVietQrUrl: getVietQrUrl,
    getMailtoUrl: getMailtoUrl,
    sendOrderEmail: sendOrderEmail,
    copyText: copyText,
    safeGetStorage: safeGetStorage,
    safeSetStorage: safeSetStorage
  };
})(window);
