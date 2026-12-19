export function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatDuration(minutes = 0) {
  const total = Math.max(0, Math.round(minutes));
  if (total < 60) return `${total} min`;
  const hours = Math.floor(total / 60);
  const remainder = total % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

export function getErrorMessage(error) {
  const data = error.response?.data;
  if (data?.errors?.length) {
    return data.errors.map((item) => `${item.field}: ${item.message}`).join(" · ");
  }
  return data?.message || error.message || "Something went wrong.";
}
