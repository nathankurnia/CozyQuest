/**
 * Sends a value while it is still changing: one request at a time, at most one every `gap` ms, and
 * always the newest value. After a failure it stays quiet until `settle`.
 */
export function createLiveValue(send: (value: number) => Promise<unknown>, gap = 300) {
  // A single key press settles before this ends, so it does not send its value twice.
  const DELAY = 40
  let waiting: number | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let running: Promise<void> | undefined
  let last = 0
  let failed = false

  const schedule = () => {
    if (timer !== undefined || running) return
    timer = setTimeout(() => {
      timer = undefined
      const value = waiting!
      waiting = undefined
      last = Date.now()
      running = send(value).then(() => {}, () => { failed = true }).then(() => {
        running = undefined
        if (waiting !== undefined && !failed) schedule()
      })
    }, Math.max(DELAY, last + gap - Date.now()))
  }

  return {
    push(value: number) {
      if (failed) return
      waiting = value
      schedule()
    },
    /** Drops what is not sent yet and waits for the request under way, so the final value arrives last. */
    async settle() {
      clearTimeout(timer)
      timer = undefined
      waiting = undefined
      await running
      failed = false
    },
  }
}
