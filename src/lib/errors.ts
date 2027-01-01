/** The short code Supabase gives an error, such as 'invalid_credentials'. */
export function errorCode(error: unknown): string | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
}

export const codedError = (message: string, code?: string) =>
  Object.assign(new Error(message), { code });
