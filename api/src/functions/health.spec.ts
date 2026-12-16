import type * as AzureFunctions from '@azure/functions';
import { type HttpHandler, type InvocationContext } from '@azure/functions';
import { describe, expect, it, vi } from 'vitest';

const registered = vi.hoisted(() => new Map<string, HttpHandler>());

vi.mock('@azure/functions', () => ({
  app: {
    http: (name: string, options: { handler: HttpHandler }) => {
      registered.set(name, options.handler);
    },
  },
}));

describe('health function', () => {
  it('should register a handler that answers 200 when called', async () => {
    await import('./health.js');
    const handler = registered.get('health');
    // The module is mocked above, so the real request class comes from the actual package.
    const { HttpRequest } = await vi.importActual<typeof AzureFunctions>('@azure/functions');

    const response = await handler?.(
      new HttpRequest({ method: 'GET', url: 'http://localhost/api/health' }),
      { error: vi.fn() } as unknown as InvocationContext,
    );

    expect(response?.status).toBe(200);
  });
});
