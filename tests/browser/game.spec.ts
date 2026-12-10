import { test, expect, type Page } from '@playwright/test'

const query = (p: Page, i: number) => p.locator('.query').nth(i - 1)
const phase = (p: Page) => p.locator('[data-phase]')
async function waitForTurn(p: Page, host: number) {
  await expect(p.locator('[data-row="' + host + '"] .creature')).toBeVisible()
  await expect(p.locator('.cabinet')).toHaveClass(/idle/)
}
async function boot(p: Page) {
  await p.goto('/')
  await p.getByRole('button', { name: 'Start Game', exact: true }).click()
}
async function playLive(p: Page) {
  await boot(p)
  await p.getByRole('button', { name: 'Skip' }).click()
}
async function mediaAudit(p: Page) {
  await p.addInitScript(() => {
    const data: { music: HTMLAudioElement[]; contexts: AudioContext[]; decoded: number[] } = {
      music: [],
      contexts: [],
      decoded: [],
    }
    Object.assign(window, { audioAudit: data })
    window.Audio = new Proxy(window.Audio, {
      construct(target, args) {
        const el = Reflect.construct(target, args) as HTMLAudioElement
        data.music.push(el)
        return el
      },
    })
    window.AudioContext = new Proxy(window.AudioContext, {
      construct(target, args) {
        const ctx = Reflect.construct(target, args) as AudioContext
        data.contexts.push(ctx)
        return ctx
      },
    })
    const orig = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      data.decoded.push(this.buffer?.duration ?? 0)
      orig.apply(this, args)
    }
  })
}
test('tutorial spotlights virus, decoy and commands before a clean live run', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.landing-art')).toBeVisible()
  await page.getByRole('button', { name: 'Start Game', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'An evilllll virus has inflitrated your database!' }),
  ).toBeVisible()
  await expect(page.locator('.spotlight')).toHaveAttribute('data-table', 'users')
  await expect(
    page.getByRole('heading', { name: 'Lure it into the decoy db so you can kill it >:)' }),
  ).toBeVisible()
  await expect(page.locator('.spotlight')).toHaveAttribute('data-table', 'virus_decoy')
  for (const lure of ['root_pw', 'api_key', 'admin_id']) {
    const row = page.locator('.spotlight tbody tr').filter({ hasText: lure })
    await expect(row.getByRole('cell', { name: 'bait', exact: true })).toBeVisible()
  }
  await expect(
    page.getByRole('heading', {
      name: 'The virus hates being selected, use an sql select below to attack it',
    }),
  ).toBeVisible()
  await expect(query(page, 3)).toHaveClass(/practice/)
  await expect(phase(page)).toHaveAttribute('data-phase', 'playing', { timeout: 6000 })
  await waitForTurn(page, 102)
  await expect(page.locator('tr.damaged')).toHaveCount(0)
  // Returning players may still have the old tutorial completion flag.
  await page.evaluate(() => localStorage.setItem('dtb.taught', 'yes'))
  await page.setViewportSize({ width: 390, height: 844 })
  await boot(page)
  await expect(
    page.getByRole('heading', { name: 'An evilllll virus has inflitrated your database!' }),
  ).toBeVisible()
  await expect(query(page, 3)).toBeEnabled({ timeout: 9000 })
  const button = (await query(page, 3).boundingBox())!
  expect(button.y + button.height).toBeLessThanOrEqual(844)
  await page.keyboard.press('3')
  await expect(phase(page)).toHaveAttribute('data-phase', 'playing', { timeout: 2000 })
  await waitForTurn(page, 102)
  await expect(query(page, 2)).toHaveAccessibleName('SELECT * FROM users WHERE id = 102;')
  await expect(page.locator('.meter.mint b')).toHaveText('0 / 5')
})
test('desktop chase, anchored jumps, double inputs, containment and victory', async ({
  page,
  context,
}) => {
  const errors: string[] = [],
    foreign: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith('http://127.0.0.1:4173')) foreign.push(r.url())
  })
  await mediaAudit(page)
  await playLive(page)
  const row = page.locator('[data-row="103"]')
  const rowClass = await row.getAttribute('class')
  const openingCommands = await page
    .locator('.query')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')))
  await query(page, 1).hover()
  await query(page, 1).focus()
  await expect(row).toHaveAttribute('class', rowClass!)
  await query(page, 1).click()
  await expect(row).toHaveClass(/scanning/)
  await expect(page.locator('.hit-callout')).toHaveCount(0)
  await expect(page.getByText('NEW QUERIES', { exact: true })).toBeVisible()
  await expect(page.locator('.query:disabled')).toHaveCount(3)
  await expect(query(page, 2)).toHaveCSS('animation-name', 'query-swap')
  const refreshedCommands = await page
    .locator('.query')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')))
  expect(refreshedCommands.every((command, i) => command !== openingCommands[i])).toBe(true)
  await waitForTurn(page, 102)
  await expect(page.locator('tr.corruption-impact')).toHaveCount(2)
  await expect(page.locator('tr.corruption-impact th').first()).toHaveCSS(
    'animation-name',
    'corruption-pulse',
  )
  await expect(
    page.getByRole('button', { name: 'SELECT * FROM users WHERE id = 103;' }),
  ).toHaveCount(0)
  await expect(query(page, 1)).toHaveAccessibleName('SELECT * FROM users WHERE id = 102;')
  await expect(page.getByRole('table')).toHaveCount(6)
  await expect(page.locator('path[data-link]')).toHaveCount(9)
  await expect(page.locator('tr.damaged')).toHaveCount(2)
  await expect(page.getByText('CORRUPTED!', { exact: true })).toHaveCount(2)
  await expect(page.locator('[data-row="101"] .value')).toHaveText('CORRUPTED!')
  for (const [i, [key, to]] of [
    [1, 201],
    [1, 303],
    [3, 202],
    [2, 301],
    [1, 901],
  ].entries()) {
    await page.keyboard.press(String(key))
    await expect(page.locator('.hit-callout')).toHaveText('Ouch!')
    if (i === 0) {
      await expect(query(page, 1)).toHaveAccessibleName(
        "SELECT * FROM orders WHERE item = 'crystal';",
      )
    }
    if (i === 2) {
      await expect(query(page, 2)).toHaveAccessibleName(
        'SELECT * FROM orders WHERE id = (SELECT order_id FROM inventory WHERE id = 502);',
      )
    }
    await page.keyboard.press(String(key))
    const traveler = page.locator('.traveler').last()
    await expect(traveler).toBeAttached()
    const dist = await traveler.evaluate((node, id) => {
      const animation = node
        .getAnimations()
        .find(
          (a) =>
            a instanceof Animation &&
            a.effect instanceof KeyframeEffect &&
            a.effect.getKeyframes().some((k) => String(k.transform).includes('translate')),
        )
      const frames = (animation!.effect as KeyframeEffect).getKeyframes()
      const match = String(frames.at(-1)!.transform).match(
        /translate\(([\d.-]+)px,\s*([\d.-]+)px\)/,
      )!
      const dest = document.querySelector('[data-anchor="' + id + '"]')!.getBoundingClientRect(),
        rect = node.parentElement!.getBoundingClientRect()
      return Math.hypot(
        rect.x +
          parseFloat((node as HTMLElement).style.left) +
          35 +
          Number(match[1]) -
          dest.x -
          dest.width / 2,
        rect.y + parseFloat((node as HTMLElement).style.top) + 60 + Number(match[2]) - dest.bottom,
      )
    }, to)
    expect(dist).toBeLessThan(1)
    await waitForTurn(page, to)
    await expect(page.locator('.meter.mint b')).toHaveText(i + 1 + ' / 5')
  }
  await expect(page.getByText('VIRUS INSIDE', { exact: true })).toBeVisible()
  await expect(page.locator('.query')).toHaveCount(0)
  await page
    .getByRole('button', { name: 'DROP TABLE', exact: true })
    .evaluate((b: HTMLButtonElement) => {
      b.click()
      b.click()
    })
  await expect(page.locator('.trap-door')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'VIRUS DELETED' })).toBeFocused()
  await expect(page.getByRole('table')).toHaveCount(0)
  await expect(page.locator('.victory-score dt')).toHaveText(['Missed query', 'Corrupted rows'])
  await expect(page.locator('.victory-score dd')).toHaveText(['1', '2'])
  const victory = (await page.locator('.victory-screen').boundingBox())!
  expect(victory.width).toBe(page.viewportSize()!.width)
  expect(victory.height).toBeGreaterThanOrEqual(page.viewportSize()!.height)
  await page.getByRole('button', { name: 'Play again' }).click()
  await waitForTurn(page, 102)
  const audit = await page.evaluate(() => {
    const { music, contexts, decoded } = (
      window as unknown as {
        audioAudit: { music: HTMLAudioElement[]; contexts: AudioContext[]; decoded: number[] }
      }
    ).audioAudit
    return {
      instances: music.length,
      playing: !music[0].paused,
      time: music[0].currentTime,
      ctx: contexts[0].state,
      decoded,
    }
  })
  expect(audit.instances).toBe(1)
  expect(audit.playing).toBe(true)
  expect(audit.time).toBeGreaterThan(0)
  expect(audit.ctx).toBe('running')
  expect(audit.decoded.some((d) => d > 4)).toBe(true)
  expect(errors).toEqual([])
  expect(foreign).toEqual([])
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('link', { name: 'Challenge a friend' }).click()
  const url = await page.evaluate(() => navigator.clipboard.readText())
  expect(url).toContain('?challenge=drop-the-bug-v2')
  await page.goto(url)
  await expect(page.getByRole('button', { name: 'Start Game', exact: true })).toBeVisible()
})
test('390px phone, muted offline retry, six damaged rows and reduced motion', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await mediaAudit(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Sound on' }).click()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller)
      await new Promise((r) =>
        navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }),
      )
  })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Sound off' })).toBeVisible()
  await page.getByRole('button', { name: 'Start Game', exact: true }).click()
  await page.getByRole('button', { name: 'Skip' }).click()
  for (const key of [1, 2, 3, 2]) {
    await query(page, key).click()
    await expect(page.locator('.cabinet')).toHaveClass(/idle/)
  }
  await expect(phase(page)).toHaveAttribute('data-phase', 'lost')
  await expect(page.locator('tr.corruption-impact th').first()).toHaveCSS('animation-name', 'none')
  expect(
    await page
      .locator('tr.damaged')
      .evaluateAll((ns) => ns.map((n) => n.getAttribute('data-row')).sort()),
  ).toEqual(['101', '102', '103', '201', '203', '302'])
  await expect(page.locator('tr.hosting.damaged .creature')).toBeVisible()
  await expect(page.getByText('CORRUPTED!', { exact: true })).toHaveCount(6)
  await expect(page.locator('.meter.coral b')).toHaveText('6 / 6')
  await page.getByRole('button', { name: 'Retry' }).click()
  await waitForTurn(page, 102)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  const lastButton = await query(page, 3).boundingBox()
  expect(lastButton!.height).toBeGreaterThanOrEqual(44)
  expect(lastButton!.y + lastButton!.height).toBeLessThan(844)
  for (const [turn, slot] of [2, 1, 3, 2, 1].entries()) {
    await query(page, slot).click()
    await expect(page.locator('.traveler')).toHaveCount(0)
    await expect(page.locator('.cabinet')).toHaveClass(/idle/)
    if (turn === 2) {
      const linkedQuery = (await query(page, 2).boundingBox())!
      expect(linkedQuery.y + linkedQuery.height).toBeLessThanOrEqual(844)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    }
  }
  await page.getByRole('button', { name: 'DROP TABLE', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'VIRUS DELETED' })).toBeVisible()
  const victory = (await page.locator('.victory-screen').boundingBox())!
  expect(victory.width).toBe(390)
  expect(victory.height).toBeGreaterThanOrEqual(844)
  const replay = (await page.getByRole('button', { name: 'Play again' }).boundingBox())!
  expect(replay.y + replay.height).toBeLessThanOrEqual(844)
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { audioAudit: { contexts: AudioContext[] } }).audioAudit.contexts
          .length,
    ),
  ).toBe(0)
  await page.getByRole('button', { name: 'Replay tutorial' }).click()
  await expect(phase(page)).toHaveAttribute('data-phase', 'tutorial')
  await page.getByRole('button', { name: 'Skip' }).click()
  await waitForTurn(page, 102)
})
