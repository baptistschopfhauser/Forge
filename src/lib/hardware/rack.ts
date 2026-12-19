/** Spalten und Reihen der Einschübe einer Rackfront. Was dort nicht hinpasst, sitzt innen oder hinten. */
export function rackGrid(bays: number, height: number, width: number) {
  const maxColumns = Math.max(1, Math.floor((width - 20) / 102));
  const most = Math.max(1, Math.round((height - 12) / 26.1));
  const columns = Math.min(maxColumns, Math.max(1, Math.ceil(bays / Math.max(1, Math.floor((height - 12) / 26.1)))));
  return { columns, rows: Math.min(most, Math.max(1, Math.ceil(bays / columns))) };
}
