import { writeFile } from 'node:fs/promises';

const instruments = [
  { code: 'EGX30', symbol: '^CASE30', type: 'index' },
  { code: 'EGX70', symbol: '^CASE70', type: 'index' },
  { code: 'EGX100', symbol: '^CASE100', type: 'index' },
  { code: 'EGX30CAPPED', symbol: '^CASE30C', type: 'index' },
  { code: 'COMI', symbol: 'COMI.CA', type: 'stock' },
  { code: 'TMGH', symbol: 'TMGH.CA', type: 'stock' },
  { code: 'ETEL', symbol: 'ETEL.CA', type: 'stock' },
  { code: 'FWRY', symbol: 'FWRY.CA', type: 'stock' },
  { code: 'SWDY', symbol: 'SWDY.CA', type: 'stock' }
];

function dateInCairo(timestamp) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date(timestamp * 1000));
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

async function fetchInstrument(instrument) {
  const url = new URL(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(instrument.symbol)}`);
  url.searchParams.set('range', '10d');
  url.searchParams.set('interval', '1d');
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 EgyptMarketDashboard/1.0' }
  });
  if (!response.ok) throw new Error(`${instrument.symbol}: HTTP ${response.status}`);

  const payload = await response.json();
  const chart = payload.chart;
  if (chart?.error) throw new Error(`${instrument.symbol}: ${chart.error.description}`);
  const result = chart?.result?.[0];
  const closes = result?.indicators?.quote?.[0]?.close || [];
  const timestamps = result?.timestamp || [];
  const valid = closes.map((close, index) => ({ close, timestamp: timestamps[index] }))
    .filter(point => Number.isFinite(point.close) && Number.isFinite(point.timestamp));
  if (valid.length === 0) throw new Error(`${instrument.symbol}: no daily close returned`);

  const latest = valid[valid.length - 1];
  const previous = valid.length > 1 ? valid[valid.length - 2] : null;
  return {
    code: instrument.code,
    type: instrument.type,
    value: {
      close: Number(latest.close),
      changePct: previous ? ((latest.close - previous.close) / previous.close) * 100 : null,
      date: dateInCairo(latest.timestamp),
      series: valid.map(point => ({
        date: dateInCairo(point.timestamp),
        close: Number(point.close)
      })),
      currency: instrument.type === 'stock' ? 'EGP' : 'نقطة'
    }
  };
}

const results = await Promise.all(instruments.map(async instrument => {
  try {
    return await fetchInstrument(instrument);
  } catch (error) {
    console.warn(`Skipping ${instrument.code}: ${error.message}`);
    return null;
  }
}));

const successful = results.filter(Boolean);
if (successful.length === 0) {
  throw new Error('No EGX instruments returned daily closes; refusing to publish empty or invented prices.');
}

const output = {
  source: 'Yahoo Finance',
  updatedAt: new Date().toISOString(),
  sessionDate: successful.map(item => item.value.date).sort().at(-1),
  stocks: {},
  indices: {}
};

for (const item of successful) {
  output[item.type === 'stock' ? 'stocks' : 'indices'][item.code] = item.value;
}

await writeFile('market-data.json', `${JSON.stringify(output, null, 2)}\n`);
console.log(`Saved ${successful.length}/${instruments.length} instruments for ${output.sessionDate}.`);
