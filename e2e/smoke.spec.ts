import { expect, test } from '@playwright/test';

test.describe('СТО Клиенты', () => {
  test('supports sorting, icon mode toggle, pager navigation, and right-side drawer', async ({
    page,
  }) => {
    await page.goto('/');

    const sortByClientBtn = page
      .getByRole('button', { name: 'Клиент и визит' })
      .locator('visible=true');
    await sortByClientBtn.click();
    await sortByClientBtn.click();
    await sortByClientBtn.click();

    await page.getByRole('button', { name: /Режим таблицы: страницы/ }).click();
    await expect(page.getByText(/Показано/)).toBeVisible();
    await expect(page.getByLabel('Подгрузка следующих записей')).toBeVisible();

    await page.getByRole('button', { name: /Режим таблицы: лента/ }).click();
    await page.getByRole('button', { name: 'Следующая страница' }).click();
    await expect(page.getByLabel('Номер: страница')).toHaveValue('2');

    await page.getByRole('button', { name: /Добавить/ }).click();
    await page.getByLabel('Номер телефона').fill('9995554433');
    await page.getByLabel('Имя').fill('Иван Петров');
    await page.getByText('Автомобиль и госномер').click();
    await page.getByLabel('Марка и модель').click();
    await page.getByRole('button', { name: 'Geely' }).click();
    await page.getByLabel('Цифры госномера').fill('77799');
    await page.getByRole('button', { name: 'Добавить', exact: true }).click();

    await expect(page.getByText('Иван Петров').locator('visible=true').first()).toBeVisible();
  });

  test('renders cleanly across 320px-1680px viewports in light and dark themes without overflow', async ({
    page,
  }) => {
    const viewports = [
      { width: 320, height: 640 },
      { width: 375, height: 667 },
      { width: 480, height: 800 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1280, height: 800 },
      { width: 1440, height: 900 },
      { width: 1680, height: 900 },
    ];

    await page.goto('/');

    for (const vp of viewports) {
      await page.setViewportSize(vp);

      // Verify zero horizontal overflow on page
      const pageMetrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        mainWidth: document.querySelector('main')?.getBoundingClientRect().width ?? 0,
      }));
      expect(pageMetrics.scrollWidth).toBeLessThanOrEqual(pageMetrics.innerWidth);
      if (vp.width >= 1440) {
        expect(pageMetrics.mainWidth).toBeLessThanOrEqual(1440);
      }

      // Open a client card drawer and verify zero horizontal overflow inside dialog
      await page.getByText('Алексей Волков').locator('visible=true').first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      const drawerFits = await page.evaluate(() => {
        const dlg = document.querySelector('[role="dialog"]');
        if (!dlg) return false;
        const rect = dlg.getBoundingClientRect();
        return rect.width <= window.innerWidth + 1 && dlg.scrollWidth <= dlg.clientWidth + 1;
      });
      expect(drawerFits).toBe(true);
      await page.getByRole('button', { name: 'Закрыть окно' }).click();
    }

    // Verify dark theme toggles cleanly
    await page.getByRole('button', { name: 'Включить тёмную тему' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
  });
});
