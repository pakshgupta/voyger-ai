import { NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { HttpExceptionFilter } from './http-exception.filter';

function run(thrown: unknown) {
  const json = jest.fn((body: Record<string, unknown>) => body);
  const status = jest.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ method: 'POST', url: '/api/v1/x' }),
      getResponse: () => ({ status }),
    }),
  };

  new HttpExceptionFilter().catch(thrown, host as never);

  return {
    status: (status.mock.calls[0] as unknown[])[0],
    body: json.mock.calls[0][0],
  };
}

describe('HttpExceptionFilter', () => {
  it('answers invalid input with 400 and the fields, not 500', () => {
    const result = z
      .object({ email: z.string().email() })
      .safeParse({ email: 'nope' });
    const { status, body } = run(result.error);

    expect(status).toBe(400);
    expect(body.error).toMatchObject({
      message: 'Validation failed',
      errors: [expect.objectContaining({ path: 'email' })],
    });
  });

  it('keeps HTTP errors as they are', () => {
    expect(run(new NotFoundException('Trip not found')).status).toBe(404);
  });

  it('hides the details of unexpected errors', () => {
    const { status, body } = run(new Error('db password is hunter2'));

    expect(status).toBe(500);
    expect(body.error).toBe('Internal Server Error');
  });
});
