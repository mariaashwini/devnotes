import { ArgumentsHost, Logger } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { DatabaseExceptionFilter } from './database-exception.filter.js';

function mockHost() {
  const response = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  };
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;
  return { host, response };
}

describe('DatabaseExceptionFilter', () => {
  it("NFR-6: database errors return 500 'Something went wrong' with no SQL", () => {
    const logError = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    const driverError = Object.assign(
      new Error("Table 'devnotes.secret_table' doesn't exist"),
      { code: 'ER_NO_SUCH_TABLE' },
    );
    const error = new QueryFailedError(
      'SELECT password_hash FROM secret_table WHERE id = ?',
      ['42'],
      driverError,
    );
    const { host, response } = mockHost();

    new DatabaseExceptionFilter().catch(error, host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 500,
      message: 'Something went wrong',
      error: 'Internal Server Error',
    });
    const body = JSON.stringify(response.json.mock.calls[0][0]);
    expect(body).not.toMatch(/SELECT|secret_table|password_hash|ER_NO_SUCH_TABLE/);
    // The real error goes to the server log only.
    expect(logError).toHaveBeenCalled();

    logError.mockRestore();
  });
});
