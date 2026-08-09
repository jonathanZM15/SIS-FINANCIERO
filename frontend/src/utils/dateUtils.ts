/**
 * Retorna la fecha de hoy en formato YYYY-MM-DD según la zona horaria local del navegador.
 */
export function getLocalDateString(): string {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  return today.toISOString().split('T')[0];
}

/**
 * Convierte un string de fecha (YYYY-MM-DD o ISO) a un string ISO pero forzando la hora a mediodía UTC,
 * lo cual previene que el navegador lo atrase un día al aplicar la zona horaria (UTC-X)
 * y garantiza que al renderizarse se muestre siempre el mismo día.
 */
export function toSafeISOString(dateStr: string): string {
  if (!dateStr) return '';
  // Si ya tiene tiempo, nos quedamos solo con la parte de la fecha
  const onlyDate = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
  return `${onlyDate}T12:00:00.000Z`;
}

/**
 * Formatea una fecha ISO o YYYY-MM-DD a un string de fecha local (ej. 8/9/2026).
 * Al asumir que se guardó a las 12:00:00 UTC (usando toSafeISOString), 
 * al convertirla a local en cualquier parte del mundo (hasta UTC-12 o UTC+12), 
 * seguirá cayendo exactamente en el MISMO día.
 */
export function formatLocalDate(dateStr: string): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString();
}

/**
 * Extrae solo la parte YYYY-MM-DD de cualquier fecha para pre-llenar inputs <input type="date">
 */
export function extractDateForInput(dateStr: string): string {
  if (!dateStr) return '';
  return dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
}
