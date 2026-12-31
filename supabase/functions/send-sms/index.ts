// Supabase Auth calls this each time someone asks for a login code. It checks that the call
// really comes from Supabase Auth, then sends the code by SMS through Mithenga.
// Mithenga API: https://mithenga.com/developers?tab=sms
import { Webhook } from 'standardwebhooks';

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Promise<Response>): void;
};

const MITHENGA_URL = 'https://mithenga.com/api/v1/sms/messages';
// Supabase Auth gives up after 5 seconds, so stop a little earlier and report it properly.
const TIMEOUT_MS = 4000;
/** Airtel and TNM mobile numbers, the only ones Mithenga reaches. */
const MALAWI_MOBILE = /^\+?265[89]\d{8}$/;

type SmsEvent = { user: { phone?: string }; sms: { otp: string } };

const reply = (status: number, message?: string) =>
  Response.json(message ? { error: { http_code: status, message } } : {}, { status });

/** The dashboard joins several secrets with "|" while one is being replaced by another. */
function readEvent(body: string, headers: Record<string, string>, secrets: string): SmsEvent {
  let failure: unknown = new Error('No hook secret');
  for (const secret of secrets.split('|')) {
    try {
      return new Webhook(secret.replace(/[\s"']/g, '').replace('v1,whsec_', '')).verify(
        body,
        headers,
      ) as SmsEvent;
    } catch (error) {
      failure = error;
    }
  }
  throw failure;
}

Deno.serve(async (request) => {
  const apiKey = Deno.env.get('MITHENGA_API_KEY');
  const hookSecret = Deno.env.get('SEND_SMS_HOOK_SECRET');
  if (!apiKey || !hookSecret) {
    console.error('MITHENGA_API_KEY or SEND_SMS_HOOK_SECRET is not set');
    return reply(500, 'SMS is not set up yet');
  }

  const headers = Object.fromEntries(request.headers);
  let event: SmsEvent;
  try {
    event = readEvent(await request.text(), headers, hookSecret);
  } catch (error) {
    // Says why without showing the secret. The format is wrong when another value was pasted.
    const format = hookSecret.includes('v1,whsec_') ? 'expected' : 'unexpected';
    console.error(
      'Signature check failed:',
      (error as Error).message,
      `(secret format: ${format})`,
    );
    return reply(401, 'Invalid signature');
  }

  const phone = event.user.phone ?? '';
  if (!MALAWI_MOBILE.test(phone)) return reply(422, 'Only Malawian mobile numbers are supported');

  // Never log the phone number or the code.
  try {
    const response = await fetch(MITHENGA_URL, {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
        // If Supabase repeats the same call, Mithenga does not send or charge twice.
        'Idempotency-Key': headers['webhook-id'],
      },
      body: JSON.stringify({
        // "Mithenga" is the shared test sender: it only reaches numbers verified in their account.
        sender_id: Deno.env.get('MITHENGA_SENDER_ID') || 'Mithenga',
        to: [phone],
        text: `Your Malo code is ${event.sms.otp}. Do not share it with anyone.`,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const result = await response.json().catch(() => ({}));
    if (response.ok && result.accepted > 0) return reply(200);
    console.error(
      'Mithenga refused the SMS',
      response.status,
      result.code,
      result.rejected?.[0]?.code,
    );
  } catch (error) {
    console.error('Mithenga could not be reached', (error as Error).name);
  }
  return reply(502, 'The SMS could not be sent');
});
