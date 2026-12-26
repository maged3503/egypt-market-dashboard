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
      return `<div class="stock-source-row"><div class="stock-logo">${code}</div><div class="mover-name"><b>${stockNames[code]}</b><span>${code}</span></div><div class="mover-price"><b>—</b><span>غير متاح</span></div></div>`;
    }
    const change = item.changePct == null ? '—' : `${item.changePct > 0 ? '+' : ''}${item.changePct.toFixed(2)}%`;
    const direction = item.changePct > 0 ? 'up' : item.changePct < 0 ? 'down' : '';
    return `<div class="stock-source-row"><div class="stock-logo">${code}</div><div class="mover-name"><b>${stockNames[code]}</b><span>${code} · ${item.date || sessionDate}</span></div><div class="mover-price"><b>${formatPrice(item.close)} ${item.currency || 'EGP'}</b><span class="${direction}">${change}</span></div></div>`;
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
      return `<div class="board-stock"><span class="ticker-code">${code}</span><span><b>${stockNames[code]}</b><small>${item.date || 'آخر إغلاق متاح'}</small></span><strong class="${direction}">${change}</strong></div>`;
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
      return `<div class="watch-item"><span>${stockNames[code]}</span><b>${code}</b><strong>${formatPrice(item.close)} ${item.currency || 'EGP'}</strong><small class="${direction}">${change} · ${item.date || 'آخر إغلاق'}</small></div>`;
    }).join('')
    : '<p class="unavailable">لا توجد أسعار أسهم متاحة حاليًا.</p>';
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


function mountTradingViewWidgets() {
  const chart = document.getElementById('tvMainChart');
  if (chart && !chart.dataset.loaded) {
    chart.dataset.loaded = '1';
    const fallback = chart.querySelector('.widget-fallback');
    const observer = new MutationObserver(() => {
      const frame = chart.querySelector('iframe');
      if (frame) {
        frame.addEventListener('load', () => fallback?.remove(), { once: true });
        observer.disconnect();
      }
    });
    observer.observe(chart, { childList: true, subtree: true });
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
    script.onerror = () => {
      observer.disconnect();
      if (fallback) fallback.textContent = 'تعذر تحميل الرسم البياني الخارجي حاليًا';
    };
    container.appendChild(script); chart.appendChild(container);
    setTimeout(() => {
      if (!chart.querySelector('iframe') && fallback) {
        fallback.textContent = 'الرسم البياني غير متاح حاليًا من المصدر الخارجي';
      }
    }, 12000);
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

mountTradingViewWidgets();
loadNewsTicker();
setInterval(loadNewsTicker, 10 * 60 * 1000);

loadMarketData();
setInterval(loadMarketData, 5 * 60 * 1000);

const modal=document.getElementById('searchModal');
document.getElementById('searchBtn').onclick=()=>{modal.classList.add('open');document.getElementById('searchInput').focus()};
document.getElementById('closeSearch').onclick=()=>modal.classList.remove('open');
modal.onclick=e=>{if(e.target===modal)modal.classList.remove('open')};
