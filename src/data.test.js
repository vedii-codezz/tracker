import test from 'node:test'
import assert from 'node:assert/strict'
import { localStore, remoteStore, tracker } from './data.js'

// A stand-in for supabase-js: just the calls data.js makes.
function fakeClient(given) {
  const tables = { ticks: [], days: [], exams: [], ...given }
  const fake = {
    tables,
    writes: [],
    fail: null, // (table, row) => 'error message' | 'empty' | undefined
    from: (table) => ({
      delete() {
        const match = {}
        const query = {
          eq(column, value) { match[column] = value; return query },
          async select() {
            if (fake.fail?.(table, match)) return { data: null, error: { message: fake.fail(table, match) } }
            fake.writes.push({ removed: match })
            return { data: [match], error: null }
          },
        }
        return query
      },
      select: async () => ({ data: fake.fail?.(table) ? null : tables[table], error: fake.fail?.(table) ? { message: fake.fail(table) } : null }),
      upsert: (row) => ({
        async select() {
          const problem = fake.fail?.(table, row)
          await new Promise((r) => setImmediate(r))
          if (problem === 'empty') return { data: [], error: null }
          if (problem) return { data: null, error: { message: problem } }
          fake.writes.push(row)
          return { data: [row], error: null }
        },
      }),
    }),
    auth: {
      onAuthStateChange(cb) { fake.emit = cb },
      async signInWithPassword({ password }) {
        if (password !== 'right') return { error: { message: 'Invalid login credentials' } }
        fake.emit('SIGNED_IN', {})
        return { error: null }
      },
      async signOut() { fake.emit('SIGNED_OUT', null); return { error: null } },
    },
  }
  return fake
}

async function signedIn(client = fakeClient()) {
  const t = tracker(remoteStore(client))
  await t.start()
  await t.signIn('me@example.com', 'right')
  return { t, client }
}

const memory = (initial) => {
  const items = new Map(initial)
  return { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, v) }
}

test('without Supabase, progress is kept in storage', async () => {
  const storage = memory()
  const t = tracker(localStore(() => storage))
  assert.equal(t.get().canEdit, true)
  await t.toggle('1-dsa')
  await t.saveDay('2027-02-01', { problems: 2, minutes: 0, note: 'hi' })
  const again = tracker(localStore(() => storage)).get()
  assert.equal(again.done['1-dsa'], true)
  assert.equal(again.log['2027-02-01'].note, 'hi')
})

test('broken or refused storage still leaves a working page', async () => {
  for (const storage of [() => { throw new Error('denied') }, () => memory([['tracker-v1', '{oops']])]) {
    const t = tracker(localStore(storage))
    await t.toggle('1-cs')
    assert.equal(t.get().done['1-cs'], true)
  }
})

test('visitors see progress but cannot change it', async () => {
  const client = fakeClient({ ticks: [{ key: '1-ai', done: true }], days: [{ day: '2027-02-01', problems: 1, minutes: 5, note: 'n' }] })
  const t = tracker(remoteStore(client))
  await t.start()
  assert.equal(t.get().done['1-ai'], true)
  assert.deepEqual(t.get().log['2027-02-01'], { problems: 1, minutes: 5, note: 'n' })
  assert.equal(t.get().canEdit, false)
  await t.toggle('1-ai')
  await t.saveDay('2027-02-02', { problems: 1, minutes: 0, note: '' })
  assert.equal(client.writes.length, 0)
})

test('signing in allows edits, a wrong password does not, signing out stops them', async () => {
  const t = tracker(remoteStore(fakeClient()))
  await t.start()
  await assert.rejects(t.signIn('me@example.com', 'wrong'), /Invalid login/)
  assert.equal(t.get().canEdit, false)
  await t.signIn('me@example.com', 'right')
  assert.equal(t.get().canEdit, true)
  await t.signOut()
  assert.equal(t.get().canEdit, false)
})

test('a failed load says so and allows no edits', async () => {
  const client = fakeClient()
  client.fail = () => 'offline'
  const { t } = await signedIn(client)
  assert.equal(t.get().canEdit, false)
  assert.match(t.get().error, /Couldn't load.*offline/)
})

test('a failed tick is put back and reported, an error or an empty result alike', async () => {
  for (const problem of ['network down', 'empty']) {
    const { t, client } = await signedIn()
    client.fail = () => problem
    const saving = t.toggle('1-dsa')
    assert.equal(t.get().done['1-dsa'], true) // shown at once
    assert.equal(await saving, false)
    assert.equal(!!t.get().done['1-dsa'], false)
    assert.match(t.get().error, /put back/)
    client.fail = null
    await t.toggle('1-dsa')
    assert.equal(t.get().error, '')
  }
})

test('quick ticks are written in order and end where you left them', async () => {
  const { t, client } = await signedIn()
  await Promise.all([t.toggle('1-dsa'), t.toggle('1-dsa'), t.toggle('1-dsa')])
  assert.deepEqual(client.writes.map((w) => w.done), [true, false, true])
  assert.equal(t.get().done['1-dsa'], true)
})

test('an older failure does not undo a newer tick, and a newer failure keeps the older save', async () => {
  for (const failing of [1, 2]) {
    const { t, client } = await signedIn()
    let call = 0
    client.fail = (table, row) => (row && ++call === failing ? 'blip' : undefined)
    const first = t.toggle('1-cs') // on
    const second = t.toggle('1-cs') // off
    await first
    await second
    assert.equal(!!t.get().done['1-cs'], failing === 2)
  }
})

test('a failed log save leaves the saved log unchanged', async () => {
  const { t, client } = await signedIn()
  client.fail = () => 'nope'
  assert.equal(await t.saveDay('2027-02-01', { problems: 1, minutes: 0, note: '' }), false)
  assert.equal(t.get().log['2027-02-01'], undefined)
  assert.match(t.get().error, /still in the form/)
})

const march = { first: '2027-03-01', last: '2027-03-05' }
const day = { first: '2027-02-10', last: '2027-02-10' }

test('exam dates are kept in storage, in date order, without duplicates', async () => {
  const storage = memory([['tracker-v1', '{"done":{"1-cs":true}}']]) // saved before exam mode existed
  const t = tracker(localStore(() => storage))
  await t.addExam(march)
  await t.addExam(day)
  await t.addExam(march)
  assert.deepEqual(tracker(localStore(() => storage)).get().exams, [day, march])
  await t.removeExam(march)
  assert.deepEqual(tracker(localStore(() => storage)).get().exams, [day])
  assert.equal(t.get().done['1-cs'], true)
})

test('an exam range cannot end before it starts', async () => {
  const t = tracker(localStore(() => memory()))
  assert.equal(await t.addExam({ first: '2027-03-05', last: '2027-03-01' }), false)
  assert.deepEqual(t.get().exams, [])
})

test('exam dates save to the database, and a failure leaves them unchanged', async () => {
  const { t, client } = await signedIn(fakeClient({ exams: [march] }))
  assert.deepEqual(t.get().exams, [march])
  await t.addExam(day)
  await t.removeExam(march)
  assert.deepEqual(client.writes, [day, { removed: march }])
  client.fail = () => 'nope'
  assert.equal(await t.removeExam(day), false)
  assert.deepEqual(t.get().exams, [day])
  assert.match(t.get().error, /Couldn't remove/)
})

test('clicking remove twice removes once and reports nothing', async () => {
  const { t, client } = await signedIn(fakeClient({ exams: [march] }))
  await Promise.all([t.removeExam(march), t.removeExam(march)])
  assert.equal(client.writes.length, 1)
  assert.equal(t.get().error, '')
})

test('a later successful save clears the error from an earlier one', async () => {
  const { t, client } = await signedIn()
  let call = 0
  client.fail = (table, row) => (row && ++call % 2 === 1 ? 'blip' : undefined)
  await Promise.all([t.toggle('1-cs'), t.toggle('1-cs')])
  assert.equal(t.get().error, '')
  const entry = { problems: 1, minutes: 0, note: '' }
  await Promise.all([t.saveDay('2027-02-01', entry), t.saveDay('2027-02-01', entry)])
  assert.equal(t.get().error, '')
})
