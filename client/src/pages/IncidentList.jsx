import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { listIncidents } from "../api/incidentApi";
import FilterBar from "../components/FilterBar";
import IncidentTable from "../components/IncidentTable";
import { getErrorMessage } from "../utils/format";

const initialFilters = {
  q: "",
  environment: "",
  severity: "",
  status: "",
  cloudProvider: "",
  service: "",
};

export default function IncidentList() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    ...initialFilters,
    ...Object.fromEntries(
      Object.keys(initialFilters).map((key) => [key, searchParams.get(key) || ""])
    ),
  }));
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], meta: { pages: 0, total: 0 } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const activeFilters = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value !== "")
    );
    listIncidents({ ...activeFilters, page, limit: 10 })
      .then((response) => { if (active) setResult(response); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters, page]);

  function handleFilterChange(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  }

  const services = [...new Set([
    "payments-api", "auth-service", "orders-db", "frontend-cdn",
    ...result.data.map((incident) => incident.service),
  ])].sort();

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div><p className="eyebrow">OPERATIONS</p><h1>Incidents</h1><p className="muted">{result.meta.total} incidents recorded</p></div>
        <Link className="button button-primary" to="/incidents/new">＋ New incident</Link>
      </div>
      {location.state?.notice && <div className="alert alert-success" role="status">{location.state.notice}</div>}
      <section className="panel">
        <FilterBar filters={filters} onChange={handleFilterChange} services={services} />
        {error && <div className="alert alert-error">{error}</div>}
        {loading ? <p className="state-message">Loading incidents…</p> : <IncidentTable incidents={result.data} />}
        <div className="pagination">
          <span>Page {page} of {Math.max(result.meta.pages, 1)}</span>
          <div>
            <button className="button button-muted" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || loading}>Previous</button>
            <button className="button button-muted" onClick={() => setPage((value) => Math.min(result.meta.pages, value + 1))} disabled={page >= result.meta.pages || loading}>Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}
