export function Barra({ p }: { p: number }) {
  return (
    <div className="barra">
      <div style={{ width: `${Math.min(100, Math.max(0, p * 100))}%` }} />
    </div>
  )
}
