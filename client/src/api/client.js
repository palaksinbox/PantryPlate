/** An error with a message that is ready to show, plus per-field messages when there are any. */
export class ApiError extends Error {
  constructor({ status = 0, code, message, fields = {} }) {
    super(message);
    this.status = status; // 0 means the server could not be reached
    this.code = code;
    this.fields = fields;
  }
}

const UNREACHABLE = 'We can’t reach the server. Check your connection and try again.';

export async function api(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError({ code: 'UNREACHABLE', message: UNREACHABLE });
  }

  if (response.status === 204) return null;

  // A proxy in front of a stopped API answers with something other than our JSON.
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new ApiError({
      status: response.status,
      ...(data?.error ?? { code: 'BAD_RESPONSE', message: UNREACHABLE }),
    });
  }
  return data;
}
