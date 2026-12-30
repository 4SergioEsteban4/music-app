export function Loader() {
  return (
    <div className="center loader" role="status" aria-label="Preparando tu biblioteca">
      <div className="eq-load">
        {Array.from({ length: 21 }, (_, i) => (
          <i key={i} style={{ animationDelay: `${-Math.abs(i - 10) * 0.11}s`, height: `${100 - Math.abs(i - 10) * 6}%` }} />
        ))}
      </div>
      <strong>LMusic</strong>
      <small className="muted">Preparando tu biblioteca</small>
    </div>
  )
}
