import client from "./client";

export async function listIncidents(params = {}) {
  const { data } = await client.get("/incidents", { params });
  return data;
}

export async function getIncident(id) {
  const { data } = await client.get(`/incidents/${id}`);
  return data.data;
}

export async function createIncident(incident) {
  const { data } = await client.post("/incidents", incident);
  return data.data;
}

export async function updateIncident(id, incident) {
  const { data } = await client.patch(`/incidents/${id}`, incident);
  return data.data;
}

export async function changeIncidentStatus(id, status, note) {
  const { data } = await client.patch(`/incidents/${id}/status`, { status, note });
  return data.data;
}

export async function deleteIncident(id) {
  const { data } = await client.delete(`/incidents/${id}`);
  return data.data;
}

export async function getStats() {
  const { data } = await client.get("/incidents/stats");
  return data.data;
}
