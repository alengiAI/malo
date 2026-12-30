/** Turns the ways people write a Malawian mobile number into +265XXXXXXXXX. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, '').replace(/^00/, '');
  const local = digits.startsWith('265') ? digits.slice(3) : digits.replace(/^0/, '');
  return /^[89]\d{8}$/.test(local) ? `+265${local}` : null;
}
