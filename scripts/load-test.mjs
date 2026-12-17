const baseUrl = (process.env.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
const concurrency = Math.max(1, Number(process.env.CONCURRENT || 20));
const requests = Math.max(concurrency, Number(process.env.REQUESTS || 500));

async function probe(index) {
  const started = performance.now();
  const response = await fetch(`${baseUrl}/api/v1/health/ready`);
  const elapsed = performance.now() - started;
  return { index, status: response.status, elapsed };
}

const started = performance.now();
let cursor = 0;
const results = [];

async function worker() {
  while (cursor < requests) {
    const index = cursor++;
    results.push(await probe(index));
  }
}

await Promise.all(Array.from({ length: concurrency }, () => worker()));
const duration = performance.now() - started;
const successful = results.filter((result) => result.status === 200).length;
const elapsedValues = results.map((result) => result.elapsed).sort((a, b) => a - b);
const percentile = (fraction) => elapsedValues[Math.min(elapsedValues.length - 1, Math.floor(elapsedValues.length * fraction))] ?? 0;
const average = elapsedValues.reduce((sum, value) => sum + value, 0) / Math.max(1, elapsedValues.length);

console.log(JSON.stringify({
  baseUrl,
  concurrency,
  requests,
  successful,
  failed: requests - successful,
  durationMs: Math.round(duration),
  requestsPerSecond: Number((requests * 1000 / duration).toFixed(2)),
  averageMs: Number(average.toFixed(2)),
  p95Ms: Number(percentile(0.95).toFixed(2)),
  p99Ms: Number(percentile(0.99).toFixed(2)),
}, null, 2));
