/** Body encoding for the Pterodactyl API, which mixes JSON, raw file text and empty replies. */

/** File contents are sent as they are; anything else as JSON. An empty string is a valid (empty) file. */
export function encodeBody(body: unknown): string | undefined {
  if (body === undefined || body === null) return undefined;
  return typeof body === 'string' ? body : JSON.stringify(body);
}

/** Writes and power actions reply with no body, and file contents come back as plain text. */
export async function decodeBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (response.headers.get('Content-Type')?.includes('json')) return text ? JSON.parse(text) : null;
  return text || null;
}
