const { isLoggedIn } = require('../src/session');

describe('session', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  describe('isLoggedIn', () => {
    it('is true when the final path is /', async () => {
      global.fetch.mockResolvedValue({ ok: true, url: 'https://shaarli.example.com/' });

      await expect(isLoggedIn('https://shaarli.example.com')).resolves.toBe(true);
    });

    it('is false when the final path is /login/', async () => {
      global.fetch.mockResolvedValue({ ok: true, url: 'https://shaarli.example.com/login/' });

      await expect(isLoggedIn('https://shaarli.example.com/')).resolves.toBe(false);
    });

    it('rejects on HTTP 500', async () => {
      global.fetch.mockResolvedValue({ ok: false, status: 500, url: 'https://shaarli.example.com/login' });

      await expect(isLoggedIn('https://shaarli.example.com')).rejects.toThrow('HTTP 500');
    });
  });
});
