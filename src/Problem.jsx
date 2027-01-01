export default function Problem({ message, onDismiss }) {
  return (
    <div role="alert">
      {message && <p className="problem">{message} <button onClick={onDismiss}>Dismiss</button></p>}
    </div>
  )
}
