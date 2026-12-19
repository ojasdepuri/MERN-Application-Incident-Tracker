import { Link } from "react-router-dom";
import SeverityBadge from "./SeverityBadge";
import StatusBadge from "./StatusBadge";
import { formatDate } from "../utils/format";

export default function IncidentTable({ incidents }) {
  if (!incidents.length) {
    return <div className="empty-state">No incidents match these filters.</div>;
  }

  return (
    <div className="table-scroll">
      <table className="incident-table">
        <thead>
          <tr>
            <th>Incident</th>
            <th>Service</th>
            <th>Environment</th>
            <th>Severity</th>
            <th>Status</th>
            <th>Provider / region</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((incident) => (
            <tr key={incident._id}>
              <td>
                <Link className="incident-title" to={`/incidents/${incident._id}`}>
                  {incident.title}
                </Link>
              </td>
              <td>{incident.service}</td>
              <td>{incident.environment}</td>
              <td><SeverityBadge severity={incident.severity} /></td>
              <td><StatusBadge status={incident.status} /></td>
              <td>{incident.cloudProvider}{incident.region ? ` · ${incident.region}` : ""}</td>
              <td>{formatDate(incident.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
