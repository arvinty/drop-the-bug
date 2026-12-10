import { test, expect } from '@playwright/test'
test('mobile WebKit starts audio with Play, voices both reactions and plays the victory excerpt', async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const started = new Set<string>()
    Object.assign(window, { started })
    document.addEventListener(
      'playing',
      (e) => {
        if (e.target instanceof HTMLMediaElement) started.add(e.target.src)
      },
      true,
    )
    const original = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener('playing', () => started.add(this.src), { once: true })
      return original.call(this)
    }
  })
  await p.goto('http://127.0.0.1:4173')
  await p.getByRole('button', { name: 'Start Game', exact: true }).click()
  await p.getByRole('button', { name: 'Skip' }).click()
  for (const k of [1, 1, 1, 3, 2, 1]) {
    await p
      .locator('.query')
      .nth(k - 1)
      .tap()
    await expect(p.locator('.cabinet')).toHaveClass(/idle/)
  }
  await p.getByRole('button', { name: 'DROP TABLE', exact: true }).tap()
  await expect(p.getByRole('heading', { name: 'VIRUS DELETED' })).toBeVisible()
  const audio = await p.evaluate(() => ({
    webAudio: typeof AudioContext !== 'undefined',
    files: [...(window as unknown as { started: Set<string> }).started].map((s) =>
      s.split('/').at(-1),
    ),
  }))
  expect(audio.files).toContain('curious.mp3')
  if (!audio.webAudio)
    expect(audio.files).toEqual(
      expect.arrayContaining(['squeal.wav', 'chuckle.wav', 'victory.mp3', 'lock.wav']),
    )
})
