export function formatDateTime(value, fallback = "—") {
  if (!value) {
    return fallback;
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatDateOnly(value, fallback = "—") {
  if (!value) {
    return fallback;
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
  }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
}

export function formatHttpCode(value, fallback = "—") {
  return value || value === 0 ? value : fallback;
}

export function formatResponseTime(value, fallback = "—") {
  return value || value === 0 ? `${value} ms` : fallback;
}

export function formatCount(count, singularLabel, pluralLabel) {
  return `${count} ${count === 1 ? singularLabel : pluralLabel}`;
}
