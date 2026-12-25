const stockOrder = ['COMI', 'TMGH', 'ETEL', 'FWRY', 'SWDY'];
const stockNames = {
  COMI: 'البنك التجاري الدولي',
  TMGH: 'مجموعة طلعت مصطفى',
  ETEL: 'المصرية للاتصالات',
  FWRY: 'فوري',
  SWDY: 'السويدي إليكتريك'
};

const sourceStatus = document.getElementById('sourceStatus');

const formatPrice = value => Number(value).toLocaleString('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});
const unavailable = '<div class="unavailable">لا توجد بيانات إغلاق محفوظة بعد. ستظهر الأسعار بعد نجاح التحديث اليومي.</div>';

function renderMarketData(data) {
  const stocks = data.stocks || {};
  const indices = data.indices || {};
  const sessionDate = data.sessionDate || 'غير متاح';
  document.getElementById('ticker-session-date').textContent = `إغلاق ${sessionDate}`;

  [['EGX30', 'ticker-egx30'], ['EGX70', 'ticker-egx70'], ['EGX100', 'ticker-egx100']].forEach(([code, id]) => {
    const item = indices[code];
    document.getElementById(id).textContent = item?.close == null ? '—' : formatPrice(item.close);
  });

  document.getElementById('moverList').innerHTML = stockOrder.map(code => {
    const item = stocks[code];
    if (!item || item.close == null) {
      return `<div class="stock-source-row"><div class="stock-logo">${code}</div><div class="mover-name"><b>${stockNames[code]}</b><span>${code}</span></div><div class="mover-price"><b>—</b><span>غير متاح</span></div></div>`;
    }
    const change = item.changePct == null ? '—' : `${item.changePct > 0 ? '+' : ''}${item.changePct.toFixed(2)}%`;
    const direction = item.changePct > 0 ? 'up' : item.changePct < 0 ? 'down' : '';
    return `<div class="stock-source-row"><div class="stock-logo">${code}</div><div class="mover-name"><b>${stockNames[code]}</b><span>${code} · ${item.date || sessionDate}</span></div><div class="mover-price"><b>${formatPrice(item.close)} ${item.currency || 'EGP'}</b><span class="${direction}">${change}</span></div></div>`;
  }).join('');

  const indexLabels = [['EGX30', 'EGX30'], ['EGX70', 'EGX70'], ['EGX100', 'EGX100'], ['EGX30CAPPED', 'EGX30 Capped']];
  document.getElementById('indicesTable').innerHTML = indexLabels.map(([code, label]) => {
    const item = indices[code];
    if (!item || item.close == null) {
      return `<div class="index-col"><div class="index-name"><b>${label}</b></div><div class="index-price">—</div><div class="index-meta"><span>غير متاح من المصدر</span></div></div>`;
    }
    const direction = item.changePct > 0 ? 'up' : item.changePct < 0 ? 'down' : '';
    const change = item.changePct == null ? '—' : `${item.changePct > 0 ? '+' : ''}${item.changePct.toFixed(2)}%`;
    return `<div class="index-col"><div class="index-name"><b>${label}</b><span class="${direction}">${change}</span></div><div class="index-price">${formatPrice(item.close)}</div><div class="index-meta"><span>إغلاق ${item.date || sessionDate}</span><span>${item.currency || 'نقطة'}</span></div></div>`;
  }).join('');

  sourceStatus.textContent = sessionDate + ' · ' + (data.source || 'مصدر غير محدد');
  drawCloseChart(indices.EGX30?.series || []);
}

function drawCloseChart(series) {
  const canvas = document.getElementById('closeChart');
  const empty = document.getElementById('chartEmpty');
  if (!canvas || series.length < 2) {
    if (empty) empty.hidden = false;
    return;
  }
  empty.hidden = true;
  const ratio = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const context = canvas.getContext('2d');
  context.scale(ratio, ratio);
  context.clearRect(0, 0, width, height);
  const values = series.map(point => point.close);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const spread = high - low || Math.max(Math.abs(high) * 0.01, 1);
  const chartLow = low - spread * 0.12;
  const chartHigh = high + spread * 0.12;
  const xStep = (width - 32) / Math.max(series.length - 1, 1);
  const yFor = value => height - 24 - ((value - chartLow) / (chartHigh - chartLow)) * (height - 48);

  context.strokeStyle = '#edf1f5';
  context.lineWidth = 1;
  for (let row = 0; row < 4; row++) {
    const y = 12 + row * ((height - 36) / 3);
    context.beginPath();
    context.moveTo(8, y);
    context.lineTo(width - 8, y);
    context.stroke();
  }
  context.beginPath();
  series.forEach((point, index) => {
    const x = 16 + index * xStep;
    if (index === 0) context.moveTo(x, yFor(point.close));
    else context.lineTo(x, yFor(point.close));
  });
  context.strokeStyle = '#169b75';
  context.lineWidth = 2;
  context.stroke();
}

async function loadMarketData() {
  try {
    const response = await fetch(`market-data.json?updated=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    renderMarketData(await response.json());
  } catch (error) {
    document.getElementById('moverList').innerHTML = unavailable;
    document.getElementById('indicesTable').innerHTML = unavailable;
    sourceStatus.textContent = 'تعذر تحميل بيانات الإغلاق';
    console.error('Unable to load daily market closes:', error);
  }
}


function mountTradingViewWidgets() {
  const ticker = document.getElementById('tvTickerTape');
  if (ticker && !ticker.dataset.loaded) {
    ticker.dataset.loaded = '1';
    const config = {
      symbols: [
        { proName: 'EGX:COMI', title: 'CIB' },
        { proName: 'EGX:TMGH', title: 'Talaat Moustafa' },
        { proName: 'EGX:ETEL', title: 'Telecom Egypt' },
        { proName: 'EGX:FWRY', title: 'Fawry' },
        { proName: 'EGX:SWDY', title: 'Elsewedy' }
      ],
      showSymbolLogo: true, colorTheme: 'light', isTransparent: true,
      displayMode: 'adaptive', locale: 'ar'
    };
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js';
    script.async = true;
    script.innerHTML = JSON.stringify(config);
    ticker.appendChild(script);
    setTimeout(() => ticker.querySelector('.widget-fallback')?.remove(), 12000);
  }
  const chart = document.getElementById('tvMainChart');
  if (chart && !chart.dataset.loaded) {
    chart.dataset.loaded = '1';
    const container = document.createElement('div');
    container.className = 'tradingview-widget-container';
    container.style.height = '100%'; container.style.width = '100%';
    const widget = document.createElement('div');
    widget.className = 'tradingview-widget-container__widget';
    widget.style.height = '100%'; widget.style.width = '100%';
    container.appendChild(widget);
    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true, symbol: 'EGX:COMI', interval: 'D', timezone: 'Africa/Cairo',
      theme: 'light', style: '1', locale: 'ar', allow_symbol_change: true,
      calendar: false, support_host: 'https://www.tradingview.com'
    });
    container.appendChild(script); chart.appendChild(container);
    setTimeout(() => chart.querySelector('.widget-fallback')?.remove(), 12000);
  }
}

async function loadNewsTicker() {
  const ticker = document.getElementById('newsTicker');
  if (!ticker) return;
  try {
    const response = await fetch(`news.json?updated=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const items = Array.isArray(data.items) ? data.items : [];
    if (!items.length) throw new Error('No news items');
    ticker.innerHTML = items.slice(0, 20).map((item, index) => {
      const link = document.createElement('a');
      const safeUrl = new URL(item.url || 'https://foudalens.com/en/news', location.href);
      if (!['https:', 'http:'].includes(safeUrl.protocol)) safeUrl.href = 'https://foudalens.com/en/news';
      link.href = safeUrl.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = item.title || 'خبر سوق جديد';
      const separator = document.createElement('span');
      separator.textContent = '◆';
      return link.outerHTML + (index < Math.min(items.length, 20) - 1 ? separator.outerHTML : '');
    }).join('');
    ticker.title = 'آخر تحديث: ' + (data.updatedAt || 'غير محدد') + ' · المصدر: ' + (data.source || 'FoudaLens');
  } catch (error) {
    ticker.innerHTML = '<a href="https://foudalens.com/en/news" target="_blank" rel="noopener noreferrer">تعذر تحميل شريط الأخبار آليًا — افتح صفحة أخبار البورصة المصرية</a>';
    console.error('Unable to load news feed:', error);
  }
}

mountTradingViewWidgets();
loadNewsTicker();
setInterval(loadNewsTicker, 10 * 60 * 1000);

loadMarketData();
setInterval(loadMarketData, 5 * 60 * 1000);
window.addEventListener('resize', () => {
  fetch(`market-data.json?updated=${Date.now()}`, { cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(data => { if (data?.indices?.EGX30?.series) drawCloseChart(data.indices.EGX30.series); })
    .catch(error => console.error('Unable to redraw daily close chart:', error));
});

const modal=document.getElementById('searchModal');
document.getElementById('searchBtn').onclick=()=>{modal.classList.add('open');document.getElementById('searchInput').focus()};
document.getElementById('closeSearch').onclick=()=>modal.classList.remove('open');
modal.onclick=e=>{if(e.target===modal)modal.classList.remove('open')};
