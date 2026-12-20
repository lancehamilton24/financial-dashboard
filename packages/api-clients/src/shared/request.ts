export type ProviderRequest = (
  operation: string,
  params: Record<string, string>,
) => Promise<unknown>;

export class ProviderHttpError extends Error {
  constructor(operation: string, readonly status: number) {
    super(`${operation} request failed with status ${status}.`);
  }
}

export async function requestJson(
  url: URL,
  operation: string,
): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new ProviderHttpError(operation, response.status);
  }
  const body: unknown = await response.json();
  return body;
}
