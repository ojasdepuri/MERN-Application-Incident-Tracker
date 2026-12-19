const filterOptions = {
  environment: ["dev", "staging", "prod"],
  severity: ["low", "medium", "high", "critical"],
  status: ["open", "investigating", "resolved"],
  cloudProvider: ["AWS", "Azure", "GCP", "Other"],
};

function FilterSelect({ name, label, value, onChange, options }) {
  return (
    <label className="filter-field">
      <span>{label}</span>
      <select name={name} value={value} onChange={onChange}>
        <option value="">All</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function FilterBar({ filters, onChange, services }) {
  return (
    <form className="filter-bar" onSubmit={(event) => event.preventDefault()}>
      <label className="search-field">
        <span>Search incidents</span>
        <input
          type="search"
          name="q"
          placeholder="Search title or description"
          value={filters.q}
          onChange={onChange}
        />
      </label>
      <FilterSelect name="environment" label="Environment" value={filters.environment} onChange={onChange} options={filterOptions.environment} />
      <FilterSelect name="severity" label="Severity" value={filters.severity} onChange={onChange} options={filterOptions.severity} />
      <FilterSelect name="status" label="Status" value={filters.status} onChange={onChange} options={filterOptions.status} />
      <FilterSelect name="cloudProvider" label="Provider" value={filters.cloudProvider} onChange={onChange} options={filterOptions.cloudProvider} />
      <FilterSelect name="service" label="Service" value={filters.service} onChange={onChange} options={services} />
    </form>
  );
}
