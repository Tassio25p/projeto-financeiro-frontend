/**
 * Máscara para moeda brasileira R$ 0,00
 */
export function maskCurrency(value) {
  if (value === undefined || value === null || value === '') return '';
  const onlyDigits = String(value).replace(/\D/g, '');
  if (!onlyDigits) return '';
  const amount = (parseFloat(onlyDigits) / 100).toFixed(2);
  const parts = amount.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `R$ ${parts.join(',')}`;
}

/**
 * Converte string mascarada "R$ 1.250,50" para float 1250.50
 */
export function unmaskCurrency(maskedValue) {
  if (!maskedValue) return 0;
  const clean = String(maskedValue)
    .replace(/[R$\s.]/g, '')
    .replace(',', '.');
  return parseFloat(clean) || 0;
}

/**
 * Máscara para telefone (00) 00000-0000 ou (00) 0000-0000
 */
export function maskPhone(value) {
  if (!value) return '';
  let digits = String(value).replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 10) {
    return digits
      .replace(/^(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  }
  return digits
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2');
}

/**
 * Máscara para datas DD/MM/AAAA
 */
export function maskDate(value) {
  if (!value) return '';
  const digits = String(value).replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Converte DD/MM/AAAA para YYYY-MM-DD para o backend
 */
export function parseDateToISO(dateString) {
  if (!dateString) return '';
  const parts = dateString.split('/');
  if (parts.length === 3) {
    const [day, month, year] = parts;
    if (day && month && year && year.length === 4) {
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
  }
  return dateString;
}

/**
 * Converte YYYY-MM-DD para DD/MM/AAAA para exibição
 */
export function parseISOToDisplayDate(isoString) {
  if (!isoString) return '';
  const parts = isoString.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
  }
  return isoString;
}
