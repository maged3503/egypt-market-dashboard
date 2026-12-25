const stocks = [
  ['التجاري الدولي', 'COMI', 'https://www.tradingview.com/symbols/EGX-COMI/'],
  ['طلعت مصطفى', 'TMGH', 'https://www.tradingview.com/symbols/EGX-TMGH/'],
  ['المصرية للاتصالات', 'ETEL', 'https://www.tradingview.com/symbols/EGX-ETEL/'],
  ['فاروس المالية', 'FARE', 'https://www.tradingview.com/symbols/EGX-FARE/'],
  ['السويدى إلكتر', 'SWDY', 'https://www.tradingview.com/symbols/EGX-SWDY/']
];
const unavailable = stocks.map(stock =>
  `<a class="stock-source-row" href="${stock[2]}" target="_blank" rel="noopener noreferrer"><div class="stock-logo">${stock[1]}</div><div class="mover-name"><b>${stock[0]}</b><span>${stock[1]}</span></div><div class="mover-price"><b>السعر الحى</b><span class="up">فتح TradingView</span></div></a>`
).join('');

const marketSources = {
  tradingview: {
    name: 'TradingView',
    link: 'https://www.tradingview.com/symbols/EGX-EGX30/',
    url: 'https://s.tradingview.com/widgetembed/?frameElementId=marketSourceFrame&symbol=EGX%3AEGX30&interval=D&hidesidetoolbar=0&symboledit=1&saveimage=1&toolbarbg=f1f3f6&studies=%5B%5D&theme=light&style=1&timezone=Africa%2FCairo&locale=ar&allow_symbol_change=1'
  },
  investing: {
    name: 'Investing',
    link: 'https://www.investing.com/indices/egypt-egx30',
    url: 'https://www.investing.com/indices/egypt-egx30'
  },
  mubasher: {
    name: 'مباشر',
    link: 'https://www.mubasher.info/markets/EGX',
    url: 'https://www.mubasher.info/markets/EGX'
  },
  mist: {
    name: 'MIST',
    link: 'https://mist.eg/',
    url: 'https://mist.eg/'
  }
};

const marketFrame = document.getElementById('marketSourceFrame');
const sourceName = document.getElementById('sourceName');
const sourceStatus = document.getElementById('sourceStatus');
const sourceLink = document.getElementById('sourceLink');

function showMarketSource(key) {
  const source = marketSources[key];
  sourceName.textContent = source.name;
  sourceStatus.textContent = 'جارٍ التحميل';
  sourceLink.href = source.link;
  document.getElementById('openSource').onclick = () => window.open(source.link, '_blank', 'noopener,noreferrer');
  marketFrame.src = source.url;

  window.clearTimeout(showMarketSource.timer);
  showMarketSource.timer = window.setTimeout(() => {
    sourceStatus.textContent = 'يستخدم التحديث من المصدر';
  }, 8000);
}

document.querySelectorAll('.source-tabs button').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.source-tabs button').forEach(item => item.classList.remove('active'));
    button.classList.add('active');
    showMarketSource(button.dataset.source);
  });
});

marketFrame.addEventListener('load', () => {
  sourceStatus.textContent = 'تم محاولة تحميل المصدر';
});

showMarketSource('tradingview');
setInterval(() => showMarketSource(document.querySelector('.source-tabs button.active').dataset.source), 5 * 60 * 1000);

document.querySelectorAll('.tradingview-widget-container').forEach(container => {
  const fallback = container.querySelector('.widget-fallback');
  const updateFallback = () => { fallback.hidden = Boolean(container.querySelector('iframe')); };
  new MutationObserver(updateFallback).observe(container, {childList: true, subtree: true});
  updateFallback();
});

document.getElementById('moverList').innerHTML = unavailable;
document.getElementById('indicesTable').innerHTML = ['EGX30', 'EGX70', 'EGX100', 'EGX30 Capped'].map(name =>
  `<div class="index-col"><div class="index-name"><b>${name}</b></div><div class="index-price">—</div><div class="index-meta"><span>بانتظار بيانات TradingView</span></div></div>`
).join('');
document.getElementById('sectorList').innerHTML = unavailable;

const modal=document.getElementById('searchModal');
document.getElementById('searchBtn').onclick=()=>{modal.classList.add('open');document.getElementById('searchInput').focus()};
document.getElementById('closeSearch').onclick=()=>modal.classList.remove('open');
modal.onclick=e=>{if(e.target===modal)modal.classList.remove('open')};
