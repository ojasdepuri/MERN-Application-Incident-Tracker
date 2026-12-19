import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createIncident, getIncident, updateIncident } from "../api/incidentApi";
import IncidentForm from "../components/IncidentForm";
import { getErrorMessage } from "../utils/format";

export default function NewIncident() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    getIncident(id)
      .then(setIncident)
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSave(values) {
    try {
      const saved = id ? await updateIncident(id, values) : await createIncident(values);
      navigate(`/incidents/${saved._id}`, { state: { notice: id ? "Incident updated." : "Incident created." } });
    } catch (saveError) {
      const message = getErrorMessage(saveError);
      throw new Error(message);
    }
  }

  if (loading) return <p className="state-message">Loading incident…</p>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (id && !incident) return <div className="alert alert-error">Incident not found.</div>;

  return (
    <div className="page-stack narrow-page">
      <Link className="back-link" to={id ? `/incidents/${id}` : "/incidents"}>← Back</Link>
      <div className="page-heading"><div><p className="eyebrow">INCIDENT MANAGEMENT</p><h1>{id ? "Edit incident" : "Report an incident"}</h1><p className="muted">Capture impact and cloud context for your team.</p></div></div>
      <section className="panel"><IncidentForm incident={incident} onSubmit={handleSave} submitLabel={id ? "Save changes" : "Create incident"} /></section>
    </div>
  );
}
