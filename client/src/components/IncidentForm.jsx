import { useState } from "react";

const initialValues = {
  title: "",
  description: "",
  service: "",
  environment: "prod",
  cloudProvider: "Other",
  region: "",
  affectedResource: "",
  severity: "medium",
  rootCause: "",
  resolution: "",
};

const enumOptions = {
  environment: ["dev", "staging", "prod"],
  cloudProvider: ["AWS", "Azure", "GCP", "Other"],
  severity: ["low", "medium", "high", "critical"],
};

function validate(values) {
  const errors = {};
  if (values.title.trim().length < 5) errors.title = "Enter at least 5 characters.";
  if (values.title.trim().length > 120) errors.title = "Use 120 characters or fewer.";
  if (!values.service.trim()) errors.service = "Service is required.";
  if (values.description.length > 2000) errors.description = "Use 2000 characters or fewer.";
  return errors;
}

const submitFields = [
  "title", "description", "service", "environment", "cloudProvider", "region",
  "affectedResource", "severity", "rootCause", "resolution",
];

function SelectField({ name, label, value, onChange, options }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <select name={name} value={value} onChange={onChange}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

export default function IncidentForm({ incident, onSubmit, submitLabel }) {
  const [values, setValues] = useState({ ...initialValues, ...incident });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validate(values);
    setErrors(validationErrors);
    setServerError("");
    if (Object.keys(validationErrors).length) return;

    setSaving(true);
    try {
      const payload = Object.fromEntries(submitFields.map((field) => [field, values[field] ?? ""]));
      await onSubmit(payload);
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="incident-form" onSubmit={handleSubmit} noValidate>
      {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}
      <div className="form-grid">
        <label className="form-field form-span">
          <span>Title <b>*</b></span>
          <input name="title" value={values.title} onChange={handleChange} maxLength={120} required />
          {errors.title && <small className="field-error">{errors.title}</small>}
        </label>
        <label className="form-field">
          <span>Service <b>*</b></span>
          <input name="service" value={values.service} onChange={handleChange} required />
          {errors.service && <small className="field-error">{errors.service}</small>}
        </label>
        <SelectField name="environment" label="Environment" value={values.environment} onChange={handleChange} options={enumOptions.environment} />
        <SelectField name="severity" label="Severity" value={values.severity} onChange={handleChange} options={enumOptions.severity} />
        <SelectField name="cloudProvider" label="Cloud provider" value={values.cloudProvider} onChange={handleChange} options={enumOptions.cloudProvider} />
        <label className="form-field">
          <span>Region</span>
          <input name="region" value={values.region} onChange={handleChange} placeholder="e.g. us-east-1" />
        </label>
        <label className="form-field">
          <span>Affected resource</span>
          <input name="affectedResource" value={values.affectedResource} onChange={handleChange} />
        </label>
        <label className="form-field form-span">
          <span>Description</span>
          <textarea name="description" value={values.description} onChange={handleChange} maxLength={2000} rows={4} />
          {errors.description && <small className="field-error">{errors.description}</small>}
        </label>
        {incident && (
          <>
            <label className="form-field form-span">
              <span>Root cause</span>
              <textarea name="rootCause" value={values.rootCause} onChange={handleChange} maxLength={2000} rows={3} />
            </label>
            <label className="form-field form-span">
              <span>Resolution</span>
              <textarea name="resolution" value={values.resolution} onChange={handleChange} maxLength={2000} rows={3} />
            </label>
          </>
        )}
      </div>
      <div className="form-actions">
        <button className="button button-primary" type="submit" disabled={saving}>
          {saving ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
