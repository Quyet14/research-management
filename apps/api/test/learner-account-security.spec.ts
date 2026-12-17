import { createHash, randomBytes } from 'node:crypto';
import { env } from '../src/config/env';
import { LearnerAccountController } from '../src/modules/training/learner-account.controller';

describe('learner registration access protection', () => {
  it('sets the request capability in a scoped HttpOnly cookie instead of the response body', async () => {
    const tx = { learnerAccountRequest: { create: jest.fn().mockResolvedValue(undefined) } };
    const db = { $transaction: jest.fn(async (work: (client: typeof tx) => unknown) => work(tx)) };
    const email = { send: jest.fn().mockResolvedValue(undefined) };
    const audit = { log: jest.fn().mockResolvedValue(undefined) };
    const response = { cookie: jest.fn() };
    const controller = new LearnerAccountController(db as never, email as never, audit as never);

    const result = await controller.create({
      fullName: 'Người đăng ký',
      email: 'learner@example.test',
      privacyAcknowledged: true,
    }, response as never);

    expect(result).not.toHaveProperty('accessToken');
    expect(response.cookie).toHaveBeenCalledWith(
      'learner_request_access',
      expect.any(String),
      expect.objectContaining({
        httpOnly: true,
        secure: env.COOKIE_SECURE,
        sameSite: 'lax',
        path: expect.stringMatching(/^\/api\/v1\/training\/account-requests\/[0-9a-f-]+$/),
      }),
    );
    const storedHash = tx.learnerAccountRequest.create.mock.calls[0][0].data.requestAccessHash;
    expect(storedHash).toMatch(/^[a-f0-9]{64}$/);
    expect(email.send).toHaveBeenCalledTimes(1);
  });

  it('authorizes status using the scoped cookie without requiring a browser-visible token', async () => {
    const token = randomBytes(32).toString('base64url');
    const requestId = '1685c3c4-7024-41bf-9387-5f75e776f3f0';
    const request = {
      requestNo: 'HV-TEST',
      status: 'SUBMITTED',
      version: 1,
      reason: null,
      fullName: 'Người đăng ký',
      phone: null,
      orgName: null,
      trainingNeed: null,
      activationRequired: false,
      account: null,
    };
    const findFirst = jest.fn().mockResolvedValue(request);
    const db = { learnerAccountRequest: { findFirst } };
    const controller = new LearnerAccountController(db as never, {} as never, {} as never);

    await expect(controller.status(requestId, {}, {
      cookies: { learner_request_access: token },
    } as never, { cookie: jest.fn() } as never)).resolves.toMatchObject({ requestNo: 'HV-TEST', activationAvailable: false });

    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: requestId, requestAccessHash: createHash('sha256').update(token).digest('hex') },
    }));
  });
});
