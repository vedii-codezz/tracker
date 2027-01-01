import { useRef, useState } from 'react'

export default function SignIn({ signedIn, onSignIn, onSignOut }) {
  const dialog = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    setBusy(true)
    setError('')
    try {
      await onSignIn(f.get('email'), f.get('password'))
      form.reset()
      dialog.current.close()
    } catch (problem) {
      setError(`Couldn't sign in. ${problem.message}`)
    }
    setBusy(false)
  }

  if (signedIn) return <button className="link" onClick={onSignOut}>Sign out</button>
  return (
    <>
      <button className="link" onClick={() => dialog.current.showModal()}>Owner sign in</button>
      <dialog ref={dialog} className="sign-in" aria-labelledby="sign-in">
        <div>
          <h2 id="sign-in">Owner sign in</h2>
          <form onSubmit={submit}>
            <label>Email<input name="email" type="email" autoComplete="username" required /></label>
            <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
            <p role="alert">{error}</p>
            <button className="button" disabled={busy}>Sign in</button>
            <button type="button" className="link" onClick={() => dialog.current.close()}>Cancel</button>
          </form>
        </div>
      </dialog>
    </>
  )
}
