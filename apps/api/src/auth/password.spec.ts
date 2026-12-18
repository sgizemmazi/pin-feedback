import { hashPassword, verifyPassword } from './password.js';

describe('şifreler', () => {
  it('doğru şifreyi kabul eder, yanlışı reddeder', async () => {
    const stored = await hashPassword('demo1234');
    expect(await verifyPassword('demo1234', stored)).toBe(true);
    expect(await verifyPassword('demo12345', stored)).toBe(false);
  });

  it('aynı şifre her seferinde farklı saklanır (salt)', async () => {
    expect(await hashPassword('demo1234')).not.toBe(await hashPassword('demo1234'));
  });

  it('bozuk kayıtta hata vermez, false döner', async () => {
    expect(await verifyPassword('demo1234', 'bozuk')).toBe(false);
  });
});
