const APP_CONFIG = window.WIFI_APP_CONFIG;
const I18N = window.WIFI_I18N;
const store = window.wifiAppStore;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

function getCardOutputSize(orient) {
  return orient === 'landscape'
    ? { width: 1380, height: 975 }
    : { width: 930, height: 1310 };
}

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
    lang: store.get(APP_CONFIG.storageKeys.lang, APP_CONFIG.defaults.lang),
    webTheme: store.get(APP_CONFIG.storageKeys.webTheme, APP_CONFIG.defaults.webTheme),
    accentColor: store.get(APP_CONFIG.storageKeys.accentColor, APP_CONFIG.defaults.accentColor),
    ssid: APP_CONFIG.defaults.ssid,
    password: APP_CONFIG.defaults.password,
    encryption: APP_CONFIG.defaults.encryption,
    title: APP_CONFIG.defaults.cardTitle,
    showPassCard: APP_CONFIG.defaults.showPassCard,
    hidden: APP_CONFIG.defaults.hidden,
    enable3d: APP_CONFIG.defaults.enable3d,
    theme: APP_CONFIG.defaults.theme,
    orient: APP_CONFIG.defaults.orient,
    cardRadius: APP_CONFIG.defaults.cardRadius,
    exportFormat: APP_CONFIG.defaults.exportFormat,
    cardImage: '',
    uploadInfoOpen: false,
    cropModalOpen: false,
    cropImage: null,
    cropSourceUrl: '',
    cropZoom: 1,
    cropOffsetX: 0,
    cropOffsetY: 0,
    cropDragging: false,
    cropDragStart: null,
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

    get cardStyle() {
      const imageStyle = this.cardImage
        ? `; --card-image: url("${this.cardImage}")`
        : '';
      return `border-radius: ${this.cardRadius}px${imageStyle}`;
    },

    get cropOutputLabel() {
      return this.orient === 'landscape' ? '1380 × 975 px' : '930 × 1310 px';
    },

    applyAccentColor() {
      const hex = this.accentColor.replace('#', '');
      const r = parseInt(hex.substring(0, 2), 16) || 255;
      const g = parseInt(hex.substring(2, 4), 16) || 85;
      const b = parseInt(hex.substring(4, 6), 16) || 0;
      document.documentElement.style.setProperty('--accent', this.accentColor);
      document.documentElement.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
      store.set(APP_CONFIG.storageKeys.accentColor, this.accentColor);
    },

    applyWebTheme() {
      document.documentElement.classList.toggle('dark', this.webTheme === 'dark');
      store.set(APP_CONFIG.storageKeys.webTheme, this.webTheme);
    },

    toggleWebTheme() {
      this.webTheme = this.webTheme === 'dark' ? 'light' : 'dark';
      this.applyWebTheme();
    },

    toggleLang() {
      this.lang = this.lang === 'id' ? 'en' : 'id';
      store.set(APP_CONFIG.storageKeys.lang, this.lang);
      document.documentElement.lang = this.lang;
    },

    openUploadInfo() {
      this.uploadInfoOpen = true;
    },

    closeUploadInfo() {
      this.uploadInfoOpen = false;
    },

    openImagePicker() {
      this.uploadInfoOpen = false;
      this.$refs.imageInput?.click();
    },

    async handleImageUpload(event) {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        this.notify(this.t('uploadInvalid'));
        return;
      }

      let sourceUrl = '';
      try {
        sourceUrl = URL.createObjectURL(file);
        const image = await loadImage(sourceUrl);
        this.disposeCropSource();
        this.cropSourceUrl = sourceUrl;
        this.cropImage = image;
        this.cropZoom = 1;
        this.cropOffsetX = 0;
        this.cropOffsetY = 0;
        this.cropModalOpen = true;
        await this.$nextTick();
        this.renderCropCanvas();
      } catch {
        if (sourceUrl) URL.revokeObjectURL(sourceUrl);
        this.notify(this.t('uploadError'));
      }
    },

    disposeCropSource() {
      if (this.cropSourceUrl) URL.revokeObjectURL(this.cropSourceUrl);
      this.cropSourceUrl = '';
      this.cropImage = null;
    },

    cancelCrop() {
      this.cropModalOpen = false;
      this.cropDragging = false;
      this.cropDragStart = null;
      this.disposeCropSource();
    },

    renderCropCanvas() {
      const canvas = this.$refs.cropCanvas;
      if (!canvas || !this.cropImage) return;

      const { width, height } = getCardOutputSize(this.orient);
      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext('2d');
      const baseScale = Math.max(width / this.cropImage.width, height / this.cropImage.height);
      const scale = baseScale * this.cropZoom;
      const drawWidth = this.cropImage.width * scale;
      const drawHeight = this.cropImage.height * scale;
      const maxOffsetX = Math.max(0, (drawWidth - width) / 2);
      const maxOffsetY = Math.max(0, (drawHeight - height) / 2);

      this.cropOffsetX = clamp(this.cropOffsetX, -maxOffsetX, maxOffsetX);
      this.cropOffsetY = clamp(this.cropOffsetY, -maxOffsetY, maxOffsetY);

      context.fillStyle = '#0e0e11';
      context.fillRect(0, 0, width, height);
      context.drawImage(
        this.cropImage,
        (width - drawWidth) / 2 + this.cropOffsetX,
        (height - drawHeight) / 2 + this.cropOffsetY,
        drawWidth,
        drawHeight
      );
    },

    updateCropZoom(value) {
      this.cropZoom = clamp(Number(value) || 1, 1, 3);
      this.renderCropCanvas();
    },

    startCropDrag(event) {
      if (!this.cropImage) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      this.cropDragging = true;
      this.cropDragStart = {
        x: event.clientX,
        y: event.clientY,
        offsetX: this.cropOffsetX,
        offsetY: this.cropOffsetY
      };
    },

    moveCrop(event) {
      if (!this.cropDragging || !this.cropDragStart) return;
      const canvas = this.$refs.cropCanvas;
      const rect = canvas?.getBoundingClientRect();
      if (!rect?.width || !rect?.height) return;

      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.cropOffsetX = this.cropDragStart.offsetX + (event.clientX - this.cropDragStart.x) * scaleX;
      this.cropOffsetY = this.cropDragStart.offsetY + (event.clientY - this.cropDragStart.y) * scaleY;
      this.renderCropCanvas();
    },

    endCropDrag() {
      this.cropDragging = false;
      this.cropDragStart = null;
    },

    confirmCrop() {
      const canvas = this.$refs.cropCanvas;
      if (!canvas || !this.cropImage) return;

      try {
        this.renderCropCanvas();
        this.cardImage = canvas.toDataURL('image/jpeg', 0.92);
        this.theme = 'custom';
        this.cropModalOpen = false;
        this.disposeCropSource();
        this.notify(this.t('uploadSuccess'));
      } catch {
        this.notify(this.t('uploadError'));
      }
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

      const ssidVal = this.ssid.trim() || APP_CONFIG.defaults.qrFallbackSsid;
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
        const previewInfo = document.getElementById('preview-info');

        if (!card) return;
        const rect = card.getBoundingClientRect();
        previewInfo.innerHTML = "// 3D TILT: ON";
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
      const previewInfo = document.getElementById('preview-info');
      if (!card) {
        previewInfo.innerHTML = "IS CARD BROKEN?";
        return;
      }
      previewInfo.innerHTML = "// 3D TILT: OFF";
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--mx', '50%');
      card.style.setProperty('--my', '50%');
    },

    resetForm() {
      this.ssid = APP_CONFIG.defaults.ssid;
      this.password = APP_CONFIG.defaults.password;
      this.encryption = APP_CONFIG.defaults.encryption;
      this.title = APP_CONFIG.defaults.cardTitle;
      this.hidden = APP_CONFIG.defaults.hidden;
      this.showPassCard = APP_CONFIG.defaults.showPassCard;
      this.cardRadius = APP_CONFIG.defaults.cardRadius;
      this.theme = APP_CONFIG.defaults.theme;
      this.orient = APP_CONFIG.defaults.orient;
      this.cardImage = '';
      this.cancelCrop();
      this.accentColor = APP_CONFIG.defaults.accentColor;
      this.applyAccentColor();
      this.renderQR();
      this.notify(this.t('toastReset'));
    },

    async exportCard() {
      if (this.isExporting) return;
      this.isExporting = true;
      this.resetTilt();

      try {
        await loadScriptOnce(APP_CONFIG.exportLibraries.html2canvas);
        if (this.exportFormat === 'pdf') {
          await loadScriptOnce(APP_CONFIG.exportLibraries.jsPDF);
        }
        if (document.fonts?.ready) await document.fonts.ready;
        await new Promise((r) => setTimeout(r, 40));

        const card = document.getElementById('wifi-card');
        const bgFallback = this.exportFormat === 'jpg'
          ? (this.webTheme === 'dark' ? '#0e0e11' : '#e6e8ec')
          : null;

        const canvas = await window.html2canvas(card, { scale: 3, backgroundColor: bgFallback });
        const baseName = (this.ssid.trim() || 'wifi-card').replace(/[^a-z0-9_-]/gi, '_');
        const fileName = `${baseName}-wifi-qr`;

        if (this.exportFormat === 'pdf') {
          const { jsPDF } = window.jspdf;
          const isLandscape = this.orient === 'landscape';
          const pdf = new jsPDF({
            orientation: isLandscape ? 'landscape' : 'portrait',
            unit: 'mm',
            format: 'a6'
          });
          pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
          pdf.save(`${fileName}.pdf`);
        } else {
          const mime = this.exportFormat === 'jpg' ? 'image/jpeg' : 'image/png';
          const link = document.createElement('a');
          link.download = `${fileName}.${this.exportFormat}`;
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