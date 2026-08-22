/**
 * Exporta um array de objetos para arquivo CSV
 */
export function exportToCSV(data, filename = 'transacoes.csv') {
  if (!data || !data.length) return;

  const headers = ['ID', 'Descrição', 'Tipo', 'Categoria', 'Valor (R$)', 'Data', 'Método', 'Observação'];
  const rows = data.map((item) => [
    item.id,
    `"${(item.description || '').replace(/"/g, '""')}"`,
    item.type,
    `"${(item.category || '').replace(/"/g, '""')}"`,
    item.value,
    item.date,
    `"${(item.method || '').replace(/"/g, '""')}"`,
    `"${(item.observation || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
