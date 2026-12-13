import { expect, test } from './extension.mjs';

test('all views load the local logo and fonts and follow live theme changes', async ({ extension }) => {
  const page = extension.context.pages()[0];
  const external = [];
  page.on('request', request => {
    if (/^https?:/.test(request.url())) external.push(request.url());
  });

  for (const [view, width] of [['?popup', 440], ['?panel', 320], ['', 1200]]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto(extension.url + view);
    const heading = page.getByRole('heading', { level: 1, name: 'Zonzo' });
    const logo = heading.getByRole('img', { name: 'Zonzo' });
    await expect(logo).toBeVisible();
    const icons = await page.locator('link[rel="icon"]').evaluateAll(links =>
      links.map(link => [link.sizes.value, link.getAttribute('href')]));
    expect(icons).toEqual([['16x16', 'icon16.png'], ['32x32', 'icon32.png']]);
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replaceAll('"', ''));
    });
    expect(fonts).toEqual(expect.arrayContaining(['Inter', 'JetBrains Mono']));

    // Chrome can cancel a speculative fallback in dark mode. Verify the selected image decodes.
    for (const [colorScheme, file, background, ratio] of [
      ['light', 'logo.svg', 'rgb(245, 242, 236)', 569.5 / 112],
      ['dark', 'logo-night.svg', 'rgb(22, 21, 29)', 239.75 / 48],
    ]) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator('html')).toHaveCSS('background-color', background);
      await expect.poll(() => logo.evaluate(img => img.currentSrc)).toBe(new URL('brand/' + file, extension.url).href);
      await logo.evaluate(img => img.decode());
      const image = await logo.boundingBox();
      const nav = await page.locator('nav').boundingBox();
      expect(image.width).toBeGreaterThanOrEqual(112);
      expect(image.width / image.height).toBeCloseTo(ratio, 2);
      expect(image.x + image.width).toBeLessThan(nav.x);
      expect(nav.x + nav.width).toBeLessThanOrEqual(width);
    }
  }
  expect(external).toEqual([]);
});
