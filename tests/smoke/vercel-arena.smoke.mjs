export async function runVercelSmokeCheck(targetUrl, page) {
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  const canvasCount = await page.locator('canvas').count();
  return {
    ok: errors.length === 0 && canvasCount > 0,
    canvasCount,
    errors
  };
}
