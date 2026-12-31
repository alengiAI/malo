/** Turns the ways people write a Malawian mobile number into +265XXXXXXXXX. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, '').replace(/^00/, '');
  const local = digits.startsWith('265') ? digits.slice(3) : digits.replace(/^0/, '');
  return /^[89]\d{8}$/.test(local) ? `+265${local}` : null;
}

/** Spaces a stored number so it is easy to read back: +265 991 23 45 67. */
export function displayPhone(phone: string): string {
  return phone.replace(/^(\+265)(\d{3})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5');
}
