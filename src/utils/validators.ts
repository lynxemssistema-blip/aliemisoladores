export function onlyDigits(value: string): string {
  return String(value || '').replace(/\D/g, '');
}

export function isValidCPF(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(digits[i]) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  return remainder === Number(digits[10]);
}

export function isValidCNPJ(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(digits)) return false;

  const calcDigit = (slice: string, weights: number[]): number => {
    const sum = weights.reduce((acc, w, idx) => acc + Number(slice[idx]) * w, 0);
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };

  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const d1 = calcDigit(digits.slice(0, 12), w1);
  if (d1 !== Number(digits[12])) return false;

  const d2 = calcDigit(digits.slice(0, 13), w2);
  return d2 === Number(digits[13]);
}

export function validateCpfOrCnpj(
  raw: string,
  expectedType?: 'pf' | 'pj'
): { valid: boolean; type: 'pf' | 'pj' | null; digits: string; error?: string } {
  const digits = onlyDigits(raw);

  if (!digits) {
    return {
      valid: false,
      type: null,
      digits,
      error: expectedType === 'pj' ? 'Informe um CNPJ válido.' : expectedType === 'pf' ? 'Informe um CPF válido.' : 'Informe um CPF ou CNPJ válido.',
    };
  }

  if (expectedType === 'pf') {
    if (digits.length !== 11 || !isValidCPF(digits)) {
      return { valid: false, type: 'pf', digits, error: 'CPF inválido. Verifique os dígitos informados.' };
    }
    return { valid: true, type: 'pf', digits };
  }

  if (expectedType === 'pj') {
    if (digits.length !== 14 || !isValidCNPJ(digits)) {
      return { valid: false, type: 'pj', digits, error: 'CNPJ inválido. Verifique os dígitos informados.' };
    }
    return { valid: true, type: 'pj', digits };
  }

  if (digits.length === 11) {
    return isValidCPF(digits)
      ? { valid: true, type: 'pf', digits }
      : { valid: false, type: 'pf', digits, error: 'CPF inválido. Verifique os dígitos informados.' };
  }
  if (digits.length === 14) {
    return isValidCNPJ(digits)
      ? { valid: true, type: 'pj', digits }
      : { valid: false, type: 'pj', digits, error: 'CNPJ inválido. Verifique os dígitos informados.' };
  }

  return {
    valid: false,
    type: null,
    digits,
    error: 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.',
  };
}

export function formatCpfCnpj(raw: string): string {
  const d = onlyDigits(raw).slice(0, 14);
  if (d.length <= 11) {
    return d
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1-$2');
  }
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export function isValidBrazilianPhone(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 10 && digits.length !== 11) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  const ddd = Number(digits.slice(0, 2));
  if (ddd < 11 || ddd > 99) return false;

  if (digits.length === 11 && digits[2] !== '9') return false;
  return true;
}

export function formatBrazilianPhone(raw: string): string {
  const d = onlyDigits(raw).slice(0, 11);
  if (!d) return '';
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7, 11)}`;
}

export function isValidEmail(raw: string): boolean {
  const trimmed = String(raw || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isValidCustomerName(raw: string): boolean {
  const trimmed = String(raw || '').trim();
  if (trimmed.length < 3) return false;
  const words = trimmed.split(/\s+/).filter(Boolean);
  return words.length >= 2;
}
