const I18N = {
  id: {
    reset: 'Reset',
    printBtn: 'Cetak Kartu',
    configTitle: 'Konfigurasi Jaringan',
    ssidLabel: 'Nama Wi-Fi (SSID)',
    ssidPlaceholder: 'Contoh: Studio_WiFi_5G',
    requiredHint: '*Wajib diisi',
    passPlaceholder: 'Masukkan kata sandi',
    securityLabel: 'Keamanan',
    noPassOption: 'Tanpa Password',
    cardTitleLabel: 'Judul Kartu',
    cardThemeLabel: 'Tema Kartu',
    orientLabel: 'Orientasi',
    accentColorLabel: 'Warna Aksen',
    roundedLabel: 'Rounded Kartu',
    showPassToggle: 'Tampil Password',
    downloadCta: 'Unduh Kartu Sekarang',
    scanHint: 'Scan kode QR dengan kamera HP untuk terhubung',
    licenseNav: 'Lisensi',
    backHome: 'Kembali ke Generator',
    toastReset: 'Pengaturan dikembalikan ke default',
    toastExport: 'Kartu berhasil diunduh',
    toastExportErr: 'Gagal memuat modul export, periksa koneksi'
  },
  en: {
    reset: 'Reset',
    printBtn: 'Print Card',
    configTitle: 'Network Configuration',
    ssidLabel: 'Wi-Fi Name (SSID)',
    ssidPlaceholder: 'Example: Studio_WiFi_5G',
    requiredHint: '*Required',
    passPlaceholder: 'Enter password',
    securityLabel: 'Security',
    noPassOption: 'No Password',
    cardTitleLabel: 'Card Title',
    cardThemeLabel: 'Card Theme',
    orientLabel: 'Orientation',
    accentColorLabel: 'Accent Color',
    roundedLabel: 'Card Rounded',
    showPassToggle: 'Show Password',
    downloadCta: 'Download Card Now',
    scanHint: 'Scan QR code with phone camera to connect',
    licenseNav: 'License',
    backHome: 'Back to Generator',
    toastReset: 'Settings reset to default',
    toastExport: 'Card downloaded successfully',
    toastExportErr: 'Failed to load export library, check connection'
  }
};

/* Helper localStorage aman untuk mode incognito */
const store = {
  get(key, fallback) {
    try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
  },
  set(key, val) {
    try { localStorage.setItem(key, val); } catch { }
  }
};

/* Muat pustaka export saat dibutuhkan */
function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

window.wifiApp = function () {
  let qrInstance = null;
  let tiltRaf = null;

  return {
    lang: store.get('wifiqr_lang', 'id'),
    webTheme: store.get('wifiqr_web_theme', 'dark'),
    accentColor: store.get('wifiqr_accent', '#ff5500'),
    ssid: '',
    password: '',
    encryption: 'WPA',
    title: 'GUEST WI-FI',
    showPassCard: true,
    hidden: false,
    enable3d: true,
    theme: 'dark',
    orient: 'portrait',
    cardRadius: 24,
    exportFormat: 'png',
    isExporting: false,
    toast: '',

    t(key) {
      return I18N[this.lang]?.[key] || I18N.id[key] || key;
    },

    init() {
      this.applyWebTheme();
      this.applyAccentColor();
      this.renderQR();
      initInteractiveCanvas(() => this.accentColor, () => this.webTheme === 'dark');
    },

    initSubpage() {
      this.applyWebTheme();
      this.applyAccentColor();
      initInteractiveCanvas(() => this.accentColor, () => this.webTheme === 'dark');
    },

    get cardDimensionLabel() {
      return this.orient === 'portrait'
        ? 'A6 PORTRAIT • 105 × 148 mm'
        : 'A6 LANDSCAPE • 148 × 105 mm';
    },

    applyAccentColor() {
      const hex = this.accentColor.replace('#', '');
      const r = parseInt(hex.substring(0, 2), 16) || 255;
      const g = parseInt(hex.substring(2, 4), 16) || 85;
      const b = parseInt(hex.substring(4, 6), 16) || 0;
      document.documentElement.style.setProperty('--accent', this.accentColor);
      document.documentElement.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
      store.set('wifiqr_accent', this.accentColor);
    },

    applyWebTheme() {
      document.documentElement.classList.toggle('dark', this.webTheme === 'dark');
      store.set('wifiqr_web_theme', this.webTheme);
    },

    toggleWebTheme() {
      this.webTheme = this.webTheme === 'dark' ? 'light' : 'dark';
      this.applyWebTheme();
    },

    toggleLang() {
      this.lang = this.lang === 'id' ? 'en' : 'id';
      store.set('wifiqr_lang', this.lang);
      document.documentElement.lang = this.lang;
    },

    notify(msg) {
      this.toast = msg;
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => (this.toast = ''), 2400);
    },

    escapeWifi(str) {
      return str.replace(/([\\;,:"])/g, '\\$1');
    },

    /* Render QR langsung pada canvas */
    renderQR() {
      const canvas = document.getElementById('qr-canvas');
      if (!canvas || typeof QRious === 'undefined') return;

      const ssidVal = this.ssid.trim() || 'Studio_WiFi_5G';
      const passVal = this.encryption === 'nopass' ? '' : this.password;
      const payload = `WIFI:T:${this.encryption};S:${this.escapeWifi(ssidVal)};P:${this.escapeWifi(passVal)};H:${this.hidden};;`;

      if (!qrInstance) {
        qrInstance = new QRious({
          element: canvas,
          size: 256,
          background: '#ffffff',
          foreground: '#111114',
          level: 'M',
          value: payload
        });
      } else {
        qrInstance.value = payload;
      }
    },

    /* Update tilt 3D via rAF */
    handleTilt(e) {
      if (!this.enable3d || this.isExporting || e.pointerType !== 'mouse') return;
      if (tiltRaf) return;

      const { clientX, clientY } = e;
      tiltRaf = requestAnimationFrame(() => {
        tiltRaf = null;
        const card = document.getElementById('wifi-card');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
        const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));

        card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        card.style.setProperty('--ry', `${((x - 0.5) * 18).toFixed(2)}deg`);
        card.style.setProperty('--rx', `${((0.5 - y) * 18).toFixed(2)}deg`);
      });
    },

    resetTilt() {
      const card = document.getElementById('wifi-card');
      if (!card) return;
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--mx', '50%');
      card.style.setProperty('--my', '50%');
    },

    resetForm() {
      this.ssid = '';
      this.password = '';
      this.encryption = 'WPA';
      this.title = 'GUEST WI-FI';
      this.hidden = false;
      this.showPassCard = true;
      this.cardRadius = 24;
      this.accentColor = '#ff5500';
      this.applyAccentColor();
      this.renderQR();
      this.notify(this.t('toastReset'));
    },

    async exportCard() {
      if (this.isExporting) return;
      this.isExporting = true;
      this.resetTilt();

      try {
        await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
        if (this.exportFormat === 'pdf') {
          await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
        }
        if (document.fonts?.ready) await document.fonts.ready;
        await new Promise((r) => setTimeout(r, 40));

        const card = document.getElementById('wifi-card');
        const bgFallback = this.exportFormat === 'jpg'
          ? (this.webTheme === 'dark' ? '#0e0e11' : '#e6e8ec')
          : null;

        const canvas = await window.html2canvas(card, { scale: 3, backgroundColor: bgFallback });
        const baseName = (this.ssid.trim() || 'wifi-card').replace(/[^a-z0-9_-]/gi, '_');

        if (this.exportFormat === 'pdf') {
          const { jsPDF } = window.jspdf;
          const isLandscape = this.orient === 'landscape';
          const pdf = new jsPDF({
            orientation: isLandscape ? 'landscape' : 'portrait',
            unit: 'mm',
            format: 'a6'
          });
          pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
          pdf.save(`${baseName}-qr.pdf`);
        } else {
          const mime = this.exportFormat === 'jpg' ? 'image/jpeg' : 'image/png';
          const link = document.createElement('a');
          link.download = `${baseName}-qr.${this.exportFormat}`;
          link.href = canvas.toDataURL(mime, 0.95);
          link.click();
        }

        this.notify(`${this.t('toastExport')} (${this.exportFormat.toUpperCase()})`);
      } catch {
        this.notify(this.t('toastExportErr'));
      } finally {
        this.isExporting = false;
      }
    }
  };
};

/* Background spiral, trail kontinu & kursor viewfinder berputar */
function initInteractiveCanvas(getAccentFn, isDarkFn) {
  const bg = document.getElementById('bg-canvas');
  const tr = document.getElementById('trail-canvas');
  if (!bg || !tr) return;

  const bCtx = bg.getContext('2d');
  const tCtx = tr.getContext('2d');
  const isFine = window.matchMedia('(pointer: fine)').matches;

  let w, h, dpr, trail = [], cachedHex = '', cachedRgb = '255, 85, 0';
  const mouse = { x: -999, y: -999, active: false };

  const getRgb = () => {
    const hex = getAccentFn();
    if (hex !== cachedHex) {
      cachedHex = hex;
      const c = hex.replace('#', '');
      cachedRgb = `${parseInt(c.substring(0, 2), 16) || 255}, ${parseInt(c.substring(2, 4), 16) || 85}, ${parseInt(c.substring(4, 6), 16) || 0}`;
    }
    return cachedRgb;
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    [bg, tr].forEach((c) => {
      c.width = w * dpr;
      c.height = h * dpr;
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
    });
    bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  /* Interpolasi titik trail agar menyambung halus tanpa putus */
  if (isFine) {
    document.documentElement.classList.add('custom-cursor');

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const x = e.clientX;
      const y = e.clientY;

      if (mouse.active) {
        const dist = Math.hypot(x - mouse.x, y - mouse.y);
        const steps = Math.min(28, Math.max(1, Math.ceil(dist / 3)));
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          trail.push({
            x: mouse.x + (x - mouse.x) * t,
            y: mouse.y + (y - mouse.y) * t,
            life: 1
          });
        }
      } else {
        trail.push({ x, y, life: 1 });
      }

      if (trail.length > 75) trail.splice(0, trail.length - 75);
      mouse.x = x;
      mouse.y = y;
      mouse.active = true;
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      mouse.active = false;
    });
  }

  let tick = 0;
  let cursorAngle = 0;

  function render() {
    if (!document.hidden) {
      tick += 0.02;
      cursorAngle += 0.035;
      const rgb = getRgb();

      /* Render spiral background */
      bCtx.clearRect(0, 0, w, h);
      bCtx.save();
      bCtx.translate(w * 0.78, h * 0.30);
      bCtx.rotate(tick * 0.22);
      bCtx.strokeStyle = `rgba(${rgb}, 0.26)`;
      bCtx.lineWidth = 2.4;
      for (let i = 0; i < 7; i++) {
        bCtx.beginPath();
        bCtx.ellipse(0, 0, 80 + i * 19, 175 + i * 19, (i * Math.PI) / 7, 0, Math.PI * 2);
        bCtx.stroke();
      }
      bCtx.restore();

      /* Render smooth continuous trail & spinning viewfinder cursor */
      tCtx.clearRect(0, 0, w, h);

      if (trail.length > 1) {
        tCtx.lineCap = 'round';
        tCtx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          tCtx.beginPath();
          tCtx.moveTo(p0.x, p0.y);
          tCtx.lineTo(p1.x, p1.y);
          tCtx.lineWidth = Math.max(0.8, p1.life * 4.5);
          tCtx.strokeStyle = `rgba(${rgb}, ${p1.life * 0.45})`;
          tCtx.stroke();
        }
      }

      for (let i = 0; i < trail.length; i++) trail[i].life -= 0.045;
      trail = trail.filter((p) => p.life > 0);

      if (isFine && mouse.active) {
        const bracketColor = isDarkFn() ? '#f4f4f6' : '#121316';
        const half = 11;
        const arm = 5.5;

        tCtx.save();
        tCtx.translate(mouse.x, mouse.y);

        /* 4 sudut viewfinder berputar */
        tCtx.save();
        tCtx.rotate(cursorAngle);
        tCtx.strokeStyle = bracketColor;
        tCtx.lineWidth = 2;
        tCtx.lineCap = 'square';
        tCtx.beginPath();
        tCtx.moveTo(-half, -half + arm); tCtx.lineTo(-half, -half); tCtx.lineTo(-half + arm, -half);
        tCtx.moveTo(half - arm, -half); tCtx.lineTo(half, -half); tCtx.lineTo(half, -half + arm);
        tCtx.moveTo(-half, half - arm); tCtx.lineTo(-half, half); tCtx.lineTo(-half + arm, half);
        tCtx.moveTo(half - arm, half); tCtx.lineTo(half, half); tCtx.lineTo(half, half - arm);
        tCtx.stroke();
        tCtx.restore();

        /* Dot tengah warna aksen */
        tCtx.beginPath();
        tCtx.arc(0, 0, 2.6, 0, Math.PI * 2);
        tCtx.fillStyle = `rgb(${rgb})`;
        tCtx.fill();

        tCtx.restore();
      }
    }
    requestAnimationFrame(render);
  }
  render();
}