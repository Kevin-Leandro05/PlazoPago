const MESES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "set",
  "oct",
  "nov",
  "dic",
];

export function formatearMonto(monto: number): string {
  const [entero, decimales] = monto.toFixed(2).split(".");
  const agrupado = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `S/ ${agrupado}.${decimales}`;
}

export function formatearFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.slice(0, 10).split("-");
  return `${Number(dia)} ${MESES[Number(mes) - 1]} ${anio}`;
}

export function formatearFechaHora(fecha: string): string {
  return `${formatearFecha(fecha)}, ${fecha.slice(11, 16)}`;
}
