function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDateTime(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return `${value.getFullYear()}-${pad2(value.getMonth() + 1)}-${pad2(value.getDate())} ${pad2(value.getHours())}:${pad2(
      value.getMinutes(),
    )}:${pad2(value.getSeconds())}`;
  }
  return value;
}

module.exports = { formatDateTime };

