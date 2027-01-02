// All loading and saving. No JSX and no env here, so node can test it with a fake client.
const KEY = 'tracker-v1'
const empty = () => ({ done: {}, log: {}, exams: [] })
const same = (a, b) => a.first === b.first && a.last === b.last
const withExam = (exams, range) => [...exams.filter((x) => !same(x, range)), range].sort((a, b) => a.first.localeCompare(b.first))
const without = (exams, range) => exams.filter((x) => !same(x, range))

// Saving in this browser. `storage` is a function because touching localStorage can itself throw.
export function localStore(storage) {
  const read = () => {
    try {
      return { ...empty(), ...JSON.parse(storage().getItem(KEY)) }
    } catch {
      return empty()
    }
  }
  const write = (change) => {
    const data = read()
    change(data)
    try {
      storage().setItem(KEY, JSON.stringify(data))
    } catch {
      // Private windows can refuse storage. The page still works for this visit.
    }
  }
  return {
    remote: false,
    initial: read(),
    saveTick: async (key, done) => write((d) => { d.done[key] = done }),
    saveDay: async (day, entry) => write((d) => { d.log[day] = entry }),
    addExam: async (range) => write((d) => { d.exams = withExam(d.exams, range) }),
    removeExam: async (range) => write((d) => { d.exams = without(d.exams, range) }),
  }
}

// Saving in Supabase. `connect` resolves to a client.
export function remoteStore(connect) {
  const rows = async (query) => {
    const { data, error } = await query
    if (error) throw new Error(error.message)
    return data
  }
  // A write the security rules filter out can come back empty with no error.
  const written = async (query) => {
    if (!(await rows(query.select())).length) throw new Error('Nothing was changed. Are you signed in as the owner?')
  }
  // One write at a time, so quick ticks reach the database in the order they were made.
  let tail = Promise.resolve()
  const inOrder = (job) => (tail = tail.then(job, job))

  return {
    remote: true,
    async load() {
      const db = await connect
      const [ticks, days, exams] = await Promise.all(['ticks', 'days', 'exams'].map((table) => rows(db.from(table).select())))
      return {
        done: Object.fromEntries(ticks.map((t) => [t.key, t.done])),
        log: Object.fromEntries(days.map(({ day, ...entry }) => [day, entry])),
        exams: exams.reduce(withExam, []),
      }
    },
    saveTick: (key, done) => inOrder(async () => written((await connect).from('ticks').upsert({ key, done }))),
    saveDay: (day, entry) => inOrder(async () => written((await connect).from('days').upsert({ day, ...entry }))),
    addExam: (range) => inOrder(async () => written((await connect).from('exams').upsert(range))),
    removeExam: ({ first, last }) => inOrder(async () => written((await connect).from('exams').delete().eq('first', first).eq('last', last))),
    async onSession(callback) {
      (await connect).auth.onAuthStateChange((_event, session) => callback(Boolean(session)))
    },
    async signIn(email, password) {
      const { error } = await (await connect).auth.signInWithPassword({ email, password })
      if (error) throw new Error(error.message)
    },
    async signOut() {
      const { error } = await (await connect).auth.signOut({ scope: 'local' })
      if (error) throw new Error(error.message)
    },
  }
}

// What the page shows. `saved` is what the store has confirmed, and `pending` holds ticks still on
// their way, so a failed tick falls back to the last confirmed value without undoing a newer one.
export function tracker(store) {
  let saved = store.initial ?? empty()
  const pending = new Map()
  const removing = new Set()
  const errors = new Map()
  const listeners = new Set()
  let status = store.initial ? 'ready' : 'loading'
  let signedIn = false
  let state

  function update() {
    const done = { ...saved.done }
    for (const [key, { value }] of pending) done[key] = value
    state = {
      done,
      log: saved.log,
      exams: saved.exams,
      status,
      signedIn,
      canEdit: status === 'ready' && (!store.remote || signedIn),
      error: [...errors.values()].at(-1) ?? '',
    }
    listeners.forEach((listener) => listener())
  }
  update()

  async function attempt(id, save, failure) {
    errors.delete(id)
    update()
    try {
      await save()
      // an earlier save of the same thing may have failed while this one was queued
      errors.delete(id)
      return true
    } catch (e) {
      errors.set(id, `${failure} ${e.message}`)
      return false
    }
  }

  return {
    remote: store.remote,
    get: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    async start() {
      if (!store.remote) return
      try {
        await store.onSession((session) => { signedIn = session; update() })
        saved = await store.load()
        status = 'ready'
      } catch (e) {
        status = 'failed'
        errors.set('load', `Couldn't load progress. Reload the page to try again. ${e.message}`)
      }
      update()
    },
    async toggle(key) {
      if (!state.canEdit) return
      const mine = { value: !state.done[key] }
      pending.set(key, mine)
      const ok = await attempt(key, async () => {
        await store.saveTick(key, mine.value)
        saved = { ...saved, done: { ...saved.done, [key]: mine.value } }
      }, "Couldn't save that tick, so it was put back.")
      if (pending.get(key) === mine) pending.delete(key)
      update()
      return ok
    },
    async saveDay(day, entry) {
      if (!state.canEdit) return false
      const ok = await attempt(day, async () => {
        await store.saveDay(day, entry)
        saved = { ...saved, log: { ...saved.log, [day]: entry } }
      }, "Couldn't save the log. What you typed is still in the form.")
      update()
      return ok
    },
    async addExam(range) {
      if (!state.canEdit || !(range.first <= range.last)) return false
      const ok = await attempt(`exam ${range.first} ${range.last}`, async () => {
        await store.addExam(range)
        saved = { ...saved, exams: withExam(saved.exams, range) }
      }, "Couldn't save those exam dates. They are still in the form.")
      update()
      return ok
    },
    async removeExam(range) {
      const id = `exam ${range.first} ${range.last}`
      // a second click would find nothing left to remove and report a failure
      if (!state.canEdit || removing.has(id)) return false
      removing.add(id)
      const ok = await attempt(id, async () => {
        await store.removeExam(range)
        saved = { ...saved, exams: without(saved.exams, range) }
      }, "Couldn't remove those exam dates.")
      removing.delete(id)
      update()
      return ok
    },
    signIn: (email, password) => store.signIn(email, password),
    signOut: () => attempt('signout', () => store.signOut(), "Couldn't sign out.").then(update),
    dismiss() {
      errors.clear()
      update()
    },
  }
}
