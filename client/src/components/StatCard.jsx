export default function StatCard({ label, value, detail, accent = "blue" }) {
  return (
    <article className={`stat-card accent-${accent}`}>
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
      {detail && <p className="stat-detail">{detail}</p>}
    </article>
  );
}
