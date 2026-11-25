import { decodePem, loadEnv } from './env';

const PEM = '-----BEGIN PUBLIC KEY-----\nabc\n-----END PUBLIC KEY-----';
const base = {
  DATABASE_URL: 'postgres://u:p@localhost:5432/db',
  JWT_PRIVATE_KEY: Buffer.from(PEM).toString('base64'),
  JWT_PUBLIC_KEY: PEM,
};

describe('loadEnv', () => {
  it('applies defaults and decodes base64 PEMs', () => {
    const env = loadEnv(base);
    expect(env.PORT).toBe(3000);
    expect(env.WEB_ORIGINS).toEqual(['http://localhost:5173']);
    expect(env.JWT_PRIVATE_KEY).toBe(PEM);
  });

  it('splits WEB_ORIGINS and strips trailing slashes', () => {
    const env = loadEnv({ ...base, WEB_ORIGINS: 'http://localhost:5173/, http://127.0.0.1:5173' });
    expect(env.WEB_ORIGINS).toEqual(['http://localhost:5173', 'http://127.0.0.1:5173']);
  });

  it('refuses localhost or http origins in production', () => {
    expect(() => loadEnv({ ...base, NODE_ENV: 'production', WEB_ORIGINS: 'http://localhost:5173' })).toThrow(
      /WEB_ORIGINS/,
    );
  });

  it('lists every missing variable at once', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL[\s\S]*JWT_PRIVATE_KEY/);
  });

  it('accepts PEMs pasted with literal \\n', () => {
    expect(decodePem(PEM.replace(/\n/g, '\\n'))).toBe(PEM);
  });
});
