const stockOrder = ['COMI', 'TMGH', 'ETEL', 'FWRY', 'SWDY'];
const stockNames = {
  COMI: 'البنك التجاري الدولي',
  TMGH: 'مجموعة طلعت مصطفى',
  ETEL: 'المصرية للاتصالات',
  FWRY: 'فوري',
  SWDY: 'السويدي إليكتريك'
};
const indexNames = {
  EGX30: 'EGX30',
  EGX70: 'EGX70',
  EGX100: 'EGX100',
  EGX30CAPPED: 'EGX30 Capped'
};

const sourceStatus = document.getElementById('sourceStatus');
let currentMarketData = null;
let selectedStockCode = null;

const formatPrice = value => Number(value).toLocaleString('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});
const unavailable = '<div class="unavailable">لا توجد بيانات إغلاق محفوظة بعد. ستظهر الأسعار بعد نجاح التحديث اليومي.</div>';

function renderMarketData(data) {
  currentMarketData = data;
  const stocks = data.stocks || {};
  const indices = data.indices || {};
  const sessionDate = data.sessionDate || 'غير متاح';
  document.getElementById('ticker-session-date').textContent = `إغلاق ${sessionDate}`;
  document.getElementById('ticker-data-source').textContent = data.source || 'مصدر غير محدد';
  document.getElementById('financialDataDate').textContent = `آخر إغلاق: ${sessionDate}`;
  document.getElementById('boardDate').textContent = `تاريخ البيانات: ${sessionDate} · ${data.source || 'مصدر غير محدد'}`;
  renderMarketTicker(stocks, indices);
  renderMarketSummary(stocks);
  renderDailyBoard(stocks);
  renderFinancialIndices(indices, sessionDate);

  document.getElementById('moverList').innerHTML = stockOrder.map(code => {
    const item = stocks[code];
    if (!item || item.close == null) {
      return `<button type="button" class="stock-source-row" data-stock="${code}" aria-pressed="false"><span class="stock-logo">${code}</span><span class="mover-name"><b>${stockNames[code]}</b><span>${code}</span></span><span class="mover-price"><b>—</b><span>غير متاح</span></span></button>`;
    }
    const change = item.changePct == null ? '—' : `${item.changePct > 0 ? '+' : ''}${item.changePct.toFixed(2)}%`;
    const direction = item.changePct > 0 ? 'up' : item.changePct < 0 ? 'down' : '';
    return `<button type="button" class="stock-source-row" data-stock="${code}" aria-pressed="false"><span class="stock-logo">${code}</span><span class="mover-name"><b>${stockNames[code]}</b><span>${code} · ${item.date || sessionDate}</span></span><span class="mover-price"><b>${formatPrice(item.close)} ${item.currency || 'EGP'}</b><span class="${direction}">${change}</span></span></button>`;
  }).join('');

  document.getElementById('indicesTable').innerHTML = Object.entries(indexNames).map(([code, label]) => {
    const item = indices[code];
    if (!item || item.close == null) {
      return `<div class="index-col"><div class="index-name"><b>${label}</b></div><div class="index-price">—</div><div class="index-meta"><span>غير متاح من المصدر</span></div></div>`;
    }
    const direction = item.changePct > 0 ? 'up' : item.changePct < 0 ? 'down' : '';
    const change = item.changePct == null ? '—' : `${item.changePct > 0 ? '+' : ''}${item.changePct.toFixed(2)}%`;
    return `<div class="index-col"><div class="index-name"><b>${label}</b><span class="${direction}">${change}</span></div><div class="index-price">${formatPrice(item.close)}</div><div class="index-meta"><span>إغلاق ${item.date || sessionDate}</span><span>${item.currency || 'نقطة'}</span></div></div>`;
  }).join('');

  sourceStatus.textContent = sessionDate + ' · ' + (data.source || 'مصدر غير محدد');
  const initialCode = selectedStockCode && stocks[selectedStockCode]?.close != null
    ? selectedStockCode
    : stockOrder.find(code => stocks[code]?.close != null);
  if (initialCode) selectStock(initialCode);
}

function renderMarketTicker(stocks, indices) {
  const ticker = document.getElementById('marketTicker');
  const quotes = [
    ...Object.entries(indexNames).map(([code, name]) => ({ code, name, item: indices[code] })),
    ...stockOrder.map(code => ({ code, name: stockNames[code], item: stocks[code] }))
  ].filter(quote => Number.isFinite(quote.item?.close));

  ticker.replaceChildren();
  if (!quotes.length) {
    ticker.textContent = 'لا توجد أسعار متاحة من المصدر حاليًا';
    return;
  }

  const track = document.createElement('div');
  track.className = 'ticker-marquee';
  const makeGroup = () => {
    const group = document.createElement('div');
    group.className = 'ticker-group';
    quotes.forEach(({ code, name, item }) => {
      const quote = document.createElement('div');
      quote.className = 'ticker-quote';
      const label = document.createElement('span');
      label.textContent = name;
      const price = document.createElement('b');
      price.textContent = formatPrice(item.close);
      const change = document.createElement('em');
      if (Number.isFinite(item.changePct)) {
        change.textContent = `${item.changePct > 0 ? '+' : ''}${item.changePct.toFixed(2)}%`;
        change.className = item.changePct > 0 ? 'up' : item.changePct < 0 ? 'down' : '';
      } else {
        change.textContent = 'التغير غير متاح';
      }
      quote.title = `${code} · ${item.date || 'تاريخ الإغلاق غير متاح'}`;
      quote.append(label, price, change);
      group.append(quote);
    });
    return group;
  };
  track.append(makeGroup());
  const repeatedGroup = makeGroup();
  repeatedGroup.setAttribute('aria-hidden', 'true');
  track.append(repeatedGroup);
  ticker.append(track);
}

function renderMarketSummary(stocks) {
  const available = stockOrder.map(code => stocks[code])
    .filter(item => Number.isFinite(item?.close) && Number.isFinite(item.changePct));
  if (!available.length) {
    document.getElementById('marketStockCount').textContent = '—';
    document.getElementById('marketGainers').textContent = '—';
    document.getElementById('marketLosers').textContent = '—';
    document.getElementById('marketUnchanged').textContent = '—';
    document.getElementById('marketRing').style.background = '';
    return;
  }
  const up = available.filter(item => item.changePct > 0).length;
  const down = available.filter(item => item.changePct < 0).length;
  const flat = available.length - up - down;
  document.getElementById('marketStockCount').textContent = String(available.length);
  document.getElementById('marketGainers').textContent = String(up);
  document.getElementById('marketLosers').textContent = String(down);
  document.getElementById('marketUnchanged').textContent = String(flat);
  if (available.length) {
    const upEnd = (up / available.length) * 100;
    const flatEnd = ((up + flat) / available.length) * 100;
    document.getElementById('marketRing').style.background =
      `conic-gradient(var(--green) 0 ${upEnd}%, #cbd3de ${upEnd}% ${flatEnd}%, var(--red) ${flatEnd}% 100%)`;
  }
}

function renderDailyBoard(stocks) {
  const available = stockOrder.map(code => ({ code, item: stocks[code] }))
    .filter(({ item }) => Number.isFinite(item?.close) && Number.isFinite(item?.changePct));
  const renderList = (items, emptyMessage) => items.length
    ? items.map(({ code, item }) => {
      const change = `${item.changePct > 0 ? '+' : ''}${item.changePct.toFixed(2)}%`;
      const direction = item.changePct > 0 ? 'up' : item.changePct < 0 ? 'down' : '';
      return `<button type="button" class="board-stock" data-stock="${code}" aria-pressed="false"><span class="ticker-code">${code}</span><span><b>${stockNames[code]}</b><small>${item.date || 'آخر إغلاق متاح'}</small></span><strong class="${direction}">${change}</strong></button>`;
    }).join('')
    : `<p class="unavailable">${emptyMessage}</p>`;
  const byChange = [...available].sort((a, b) => b.item.changePct - a.item.changePct);
  document.getElementById('topGainers').innerHTML = renderList(
    byChange.filter(({ item }) => item.changePct > 0).slice(0, 5),
    available.length ? 'لا توجد أسهم مرتفعة ضمن البيانات المتاحة.' : 'لا توجد بيانات تغير متاحة.'
  );
  document.getElementById('topLosers').innerHTML = renderList(
    byChange.filter(({ item }) => item.changePct < 0).reverse().slice(0, 5),
    available.length ? 'لا توجد أسهم منخفضة ضمن البيانات المتاحة.' : 'لا توجد بيانات تغير متاحة.'
  );
  document.getElementById('watchTable').innerHTML = available.length
    ? available.map(({ code, item }) => {
      const change = `${item.changePct > 0 ? '+' : ''}${item.changePct.toFixed(2)}%`;
      const direction = item.changePct > 0 ? 'up' : item.changePct < 0 ? 'down' : '';
      return `<button type="button" class="watch-item" data-stock="${code}" aria-pressed="false"><span>${stockNames[code]}</span><b>${code}</b><strong>${formatPrice(item.close)} ${item.currency || 'EGP'}</strong><small class="${direction}">${change} · ${item.date || 'آخر إغلاق'}</small></button>`;
    }).join('')
    : '<p class="unavailable">لا توجد أسعار أسهم متاحة حاليًا.</p>';
}

function selectStock(code, { scroll = false } = {}) {
  const item = currentMarketData?.stocks?.[code];
  if (!item || !Number.isFinite(item.close)) return;

  selectedStockCode = code;
  const sessionDate = item.date || currentMarketData.sessionDate || 'غير متاح';
  const change = Number.isFinite(item.changePct)
    ? `${item.changePct > 0 ? '+' : ''}${item.changePct.toFixed(2)}%`
    : 'نسبة التغير غير متاحة';
  const direction = item.changePct > 0 ? 'up' : item.changePct < 0 ? 'down' : '';
  const series = Array.isArray(item.series) ? item.series : [];

  document.getElementById('selectedStockName').textContent = stockNames[code];
  document.getElementById('selectedStockCode').textContent = code;
  document.getElementById('selectedStockPrice').textContent = `${formatPrice(item.close)} ${item.currency || 'EGP'}`;
  document.getElementById('selectedStockChange').textContent = change;
  document.getElementById('selectedStockChange').className = `quote-change ${direction}`;
  document.getElementById('selectedStockDate').textContent = sessionDate;
  document.getElementById('selectedStockDateDetail').textContent = sessionDate;
  document.getElementById('selectedStockSessions').textContent = String(series.length || 1);
  document.getElementById('stockChartTitle').textContent = `${code} · إغلاقات آخر ${series.length || 1} جلسات`;
  sourceStatus.textContent = `${sessionDate} · ${currentMarketData.source || 'مصدر غير محدد'}`;
  document.querySelectorAll('[data-stock]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.stock === code));
  });
  drawStockChart(series.length ? series : [{ date: sessionDate, close: item.close }]);

  if (scroll) {
    document.querySelector('.main-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function drawStockChart(series) {
  const canvas = document.getElementById('stockChart');
  const empty = document.getElementById('chartEmpty');
  const points = series.filter(point => Number.isFinite(point.close));
  if (!points.length || !canvas.clientWidth || !canvas.clientHeight) {
    empty.hidden = false;
    empty.textContent = 'لا يتوفر سجل أسعار كافٍ لهذا السهم';
    return;
  }

  empty.hidden = true;
  const ratio = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);

  const padding = { top: 18, right: 18, bottom: 32, left: 74 };
  const values = points.map(point => point.close);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const spread = high - low || Math.max(Math.abs(high) * 0.02, 1);
  const chartLow = low - spread * 0.12;
  const chartHigh = high + spread * 0.12;
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const xFor = index => padding.left + index * chartWidth / Math.max(points.length - 1, 1);
  const yFor = value => padding.top + (chartHigh - value) * chartHeight / (chartHigh - chartLow);

  context.font = '10px Cairo, sans-serif';
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  context.lineWidth = 1;
  for (let row = 0; row < 4; row++) {
    const y = padding.top + row * chartHeight / 3;
    const value = chartHigh - row * (chartHigh - chartLow) / 3;
    context.strokeStyle = '#e8edf3';
    context.beginPath();
    context.moveTo(padding.left, y);
    context.lineTo(width - padding.right, y);
    context.stroke();
    context.fillStyle = '#7b8798';
    context.fillText(formatPrice(value), 4, y);
  }

  context.beginPath();
  points.forEach((point, index) => {
    const x = xFor(index);
    const y = yFor(point.close);
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  const lineColor = values.at(-1) >= values[0] ? '#138665' : '#c94e58';
  context.strokeStyle = lineColor;
  context.lineWidth = 2.5;
  context.stroke();

  if (points.length > 1) {
    context.lineTo(xFor(points.length - 1), height - padding.bottom);
    context.lineTo(xFor(0), height - padding.bottom);
    context.closePath();
    const fill = context.createLinearGradient(0, padding.top, 0, height - padding.bottom);
    fill.addColorStop(0, `${lineColor}30`);
    fill.addColorStop(1, `${lineColor}00`);
    context.fillStyle = fill;
    context.fill();
    context.beginPath();
    points.forEach((point, index) => {
      if (index === 0) context.moveTo(xFor(index), yFor(point.close));
      else context.lineTo(xFor(index), yFor(point.close));
    });
    context.strokeStyle = lineColor;
    context.lineWidth = 2.5;
    context.stroke();
  }

  context.fillStyle = '#536174';
  context.textAlign = 'left';
  context.fillText(points[0].date || '', padding.left, height - 12);
  context.textAlign = 'right';
  context.fillText(points.at(-1).date || '', width - padding.right, height - 12);
  context.beginPath();
  context.arc(xFor(points.length - 1), yFor(values.at(-1)), 4, 0, Math.PI * 2);
  context.fillStyle = lineColor;
  context.fill();
}

function renderFinancialIndices(indices, sessionDate) {
  const fields = [
    ['EGX30', 'financial-egx30', 'financial-egx30-change'],
    ['EGX70', 'financial-egx70', 'financial-egx70-change'],
    ['EGX100', 'financial-egx100', 'financial-egx100-change'],
    ['EGX30CAPPED', 'financial-capped', 'financial-capped-change']
  ];
  fields.forEach(([code, valueId, changeId]) => {
    const item = indices[code];
    document.getElementById(valueId).textContent = Number.isFinite(item?.close) ? formatPrice(item.close) : 'غير متاح';
    document.getElementById(changeId).textContent = Number.isFinite(item?.changePct)
      ? `${item.changePct > 0 ? '+' : ''}${item.changePct.toFixed(2)}% · إغلاق ${item.date || sessionDate}`
      : item?.close != null ? `التغير غير متاح · إغلاق ${item.date || sessionDate}` : 'غير متاح من مصدر البيانات';
  });
}

async function loadMarketData() {
  try {
    const response = await fetch(`market-data.json?updated=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    renderMarketData(await response.json());
  } catch (error) {
    document.getElementById('marketTicker').textContent = 'تعذر تحميل الأسعار حاليًا';
    document.getElementById('moverList').innerHTML = unavailable;
    document.getElementById('indicesTable').innerHTML = unavailable;
    document.getElementById('topGainers').innerHTML = unavailable;
    document.getElementById('topLosers').innerHTML = unavailable;
    document.getElementById('watchTable').innerHTML = unavailable;
    document.getElementById('financialDataDate').textContent = 'تعذر تحميل البيانات';
    ['financial-egx30', 'financial-egx70', 'financial-egx100', 'financial-capped']
      .forEach(id => { document.getElementById(id).textContent = 'غير متاح'; });
    ['financial-egx30-change', 'financial-egx70-change', 'financial-egx100-change', 'financial-capped-change']
      .forEach(id => { document.getElementById(id).textContent = 'تعذر تحميل البيانات'; });
    sourceStatus.textContent = 'تعذر تحميل بيانات الإغلاق';
    console.error('Unable to load daily market closes:', error);
  }
}


function hasArabic(text) {
  return /[\u0600-\u06ff]/.test(text);
}

async function loadNewsTicker() {
  const ticker = document.getElementById('newsTicker');
  if (!ticker) return;
  try {
    const response = await fetch(`news.json?updated=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const items = Array.isArray(data.items) ? data.items.filter(item => hasArabic(item.title || '')) : [];
    if (!items.length) throw new Error('No news items');
    ticker.innerHTML = items.slice(0, 20).map((item, index) => {
      const link = document.createElement('a');
      const safeUrl = new URL(item.url || 'https://foudalens.com/en/news', location.href);
      if (!['https:', 'http:'].includes(safeUrl.protocol)) safeUrl.href = 'https://foudalens.com/en/news';
      link.href = safeUrl.href;
      link.title = item.source || 'مصدر الخبر';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = item.title || 'خبر سوق جديد';
      const separator = document.createElement('span');
      separator.textContent = '◆';
      return link.outerHTML + (index < Math.min(items.length, 20) - 1 ? separator.outerHTML : '');
    }).join('');
    ticker.title = 'آخر تحديث: ' + (data.updatedAt || 'غير محدد') + ' · المصدر: ' + (data.source || 'FoudaLens');
  } catch (error) {
    ticker.innerHTML = '<a href="https://news.google.com/search?q=%D8%A7%D9%84%D8%A8%D9%88%D8%B1%D8%B5%D8%A9%20%D8%A7%D9%84%D9%85%D8%B5%D8%B1%D9%8A%D8%A9&hl=ar&gl=EG&ceid=EG%3Aar" target="_blank" rel="noopener noreferrer">لا توجد أخبار عربية متاحة الآن — افتح أخبار البورصة المصرية</a>';
    console.error('Unable to load news feed:', error);
  }
}

loadNewsTicker();
setInterval(loadNewsTicker, 10 * 60 * 1000);

loadMarketData();
setInterval(loadMarketData, 5 * 60 * 1000);
['moverList', 'topGainers', 'topLosers', 'watchTable'].forEach(id => {
  document.getElementById(id).addEventListener('click', event => {
    const button = event.target.closest('button[data-stock]');
    if (button) selectStock(button.dataset.stock, { scroll: true });
  });
});
window.addEventListener('resize', () => {
  const item = currentMarketData?.stocks?.[selectedStockCode];
  if (item) drawStockChart(item.series || [{ date: item.date, close: item.close }]);
});

const modal=document.getElementById('searchModal');
document.getElementById('searchBtn').onclick=()=>{modal.classList.add('open');document.getElementById('searchInput').focus()};
document.getElementById('closeSearch').onclick=()=>modal.classList.remove('open');
modal.onclick=e=>{if(e.target===modal)modal.classList.remove('open')};
