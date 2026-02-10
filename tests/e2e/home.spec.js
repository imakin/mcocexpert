const { test, expect } = require('@playwright/test')

test('search, select, and preview content', async ({ page }) => {
  await page.route('**/api/files', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        files: ['/data/excerpts/test_file.md']
      })
    })
  })

  await page.route('**/data/excerpts/test_file.md', async (route) => {
    await route.fulfill({
      contentType: 'text/plain',
      body: 'hello world'
    })
  })

  await page.goto('/')

  const input = page.getByLabel('Search input')
  await input.click()
  await input.type('test')

  await expect(page.getByText('test_file.md')).toBeVisible()
  await input.press('Enter')

  await expect(page.getByText('hello world')).toBeVisible()
})
