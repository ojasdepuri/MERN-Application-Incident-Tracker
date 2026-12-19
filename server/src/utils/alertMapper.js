const severityByLevel = {
  info: "low",
  warning: "medium",
  error: "high",
  critical: "critical",
};

function mapAlert(payload) {
  return {
    title: `Alert: ${payload.alertName}`,
    description: [payload.message, payload.source ? `Source: ${payload.source}` : ""]
      .filter(Boolean)
      .join("\n"),
    service: payload.service,
    environment: payload.environment,
    region: payload.region || "",
    severity: severityByLevel[payload.level],
    cloudProvider: payload.cloudProvider || "Other",
  };
}

module.exports = { mapAlert, severityByLevel };
