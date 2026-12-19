import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { changeIncidentStatus, deleteIncident, getIncident } from "../api/incidentApi";
import ConfirmDialog from "../components/ConfirmDialog";
import SeverityBadge from "../components/SeverityBadge";
import StatusBadge from "../components/StatusBadge";
import { formatDate, getErrorMessage } from "../utils/format";
import { nextStatuses } from "../utils/status";

function Detail({ label, value }) {
  return <div className="detail-item"><span>{label}</span><strong>{value || "—"}</strong></div>;
}

export default function IncidentDetail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [note, setNote] = useState("");
  const [changing, setChanging] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  useEffect(() => {
    getIncident(id)
      .then(setIncident)
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleStatus(status) {
    setError("");
    setChanging(true);
    try {
      setIncident(await changeIncidentStatus(id, status, note));
      setNote("");
      setNotice(`Incident marked ${status}.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setChanging(false);
    }
  }

  async function handleDelete() {
    setChanging(true);
    try {
      await deleteIncident(id);
      navigate("/incidents", { state: { notice: "Incident deleted." } });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setShowDelete(false);
      setChanging(false);
    }
  }

  if (loading) return <p className="state-message">Loading incident…</p>;
  if (error && !incident) return <div className="alert alert-error">{error}</div>;
  if (!incident) return null;

  return (
    <div className="page-stack">
      <Link className="back-link" to="/incidents">← All incidents</Link>
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <section className="panel detail-header">
        <div>
          <p className="eyebrow">INCIDENT · {incident._id.slice(-6).toUpperCase()}</p>
          <h1>{incident.title}</h1>
          <div className="badge-row"><SeverityBadge severity={incident.severity} /><StatusBadge status={incident.status} /></div>
        </div>
        <div className="detail-actions">
          <Link className="button button-muted" to={`/incidents/${id}/edit`}>Edit incident</Link>
          <button className="button button-danger-outline" onClick={() => setShowDelete(true)}>Delete</button>
        </div>
      </section>
      <section className="panel">
        <div className="panel-heading"><h2>Incident details</h2></div>
        <div className="detail-grid">
          <Detail label="Service" value={incident.service} />
          <Detail label="Environment" value={incident.environment} />
          <Detail label="Cloud provider" value={incident.cloudProvider} />
          <Detail label="Region" value={incident.region} />
          <Detail label="Affected resource" value={incident.affectedResource} />
          <Detail label="Created" value={formatDate(incident.createdAt)} />
          <Detail label="Resolved" value={formatDate(incident.resolvedAt)} />
          <Detail label="Root cause" value={incident.rootCause} />
          <Detail label="Resolution" value={incident.resolution} />
        </div>
        <div className="description-block"><h3>Description</h3><p>{incident.description || "No description provided."}</p></div>
      </section>
      <section className="panel status-panel">
        <div className="panel-heading"><div><h2>Update status</h2><p className="muted">Only valid next steps are available.</p></div></div>
        <label className="form-field note-field"><span>Timeline note (optional)</span><input value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} placeholder="Add context for this status change" /></label>
        <div className="status-actions">
          {(nextStatuses[incident.status] || []).map((status) => (
            <button className="button button-primary" key={status} disabled={changing} onClick={() => handleStatus(status)}>
              {changing ? "Updating…" : status === "investigating" && incident.status === "resolved" ? "Reopen incident" : `Mark ${status}`}
            </button>
          ))}
          {!nextStatuses[incident.status]?.length && <span className="muted">No further status transitions.</span>}
        </div>
      </section>
      <section className="panel">
        <div className="panel-heading"><h2>Timeline</h2></div>
        <ol className="timeline">
          {incident.timeline.map((item, index) => (
            <li key={`${item.at}-${index}`}><span className="timeline-dot" /><div><div className="timeline-title"><StatusBadge status={item.status} /><time>{formatDate(item.at)}</time></div><p>{item.note || "Status updated"}</p></div></li>
          ))}
        </ol>
      </section>
      {showDelete && <ConfirmDialog title="Delete this incident?" message="This action cannot be undone. The incident and its timeline will be permanently removed." onCancel={() => setShowDelete(false)} onConfirm={handleDelete} busy={changing} />}
    </div>
  );
}
