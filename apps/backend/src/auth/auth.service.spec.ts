import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

describe('Login validation and throttling', () => {
  let service: AuthService;
  beforeEach(() => {
    service = new AuthService({} as any, { query: jest.fn().mockResolvedValue([]) } as any);
  });

  it.each([{ username: '', password: 'test' }, { username: 'operator', password: '' }, { username: 'operator', password: 'é'.repeat(37) }])('rejects invalid credentials without querying credentials', async credentials => {
    const validate = jest.spyOn(service, 'validateUser');
    await expect(service.login(credentials)).rejects.toThrow(BadRequestException);
    expect(validate).not.toHaveBeenCalled();
  });

  it('limits repeated attempts for an account, including username case variants', async () => {
    const validate = jest.spyOn(service, 'validateUser').mockResolvedValue(null);
    for (let i = 0; i < 10; i++)
      await expect(service.login({ username: i % 2 ? 'Operator' : 'operator', password: 'wrong' })).rejects.toThrow(UnauthorizedException);
    await expect(service.login({ username: 'operator', password: 'wrong' })).rejects.toMatchObject({ status: 429 });
    expect(validate).toHaveBeenCalledTimes(10);
  });

  it('allows attempts again after the cooldown', async () => {
    jest.useFakeTimers();
    try {
      jest.spyOn(service, 'validateUser').mockResolvedValue(null);
      for (let i = 0; i < 10; i++) await service.login({ username: 'operator', password: 'wrong' }).catch(() => undefined);
      jest.advanceTimersByTime(15 * 60 * 1000);
      await expect(service.login({ username: 'operator', password: 'wrong' })).rejects.toThrow(UnauthorizedException);
    } finally { jest.useRealTimers(); }
  });
});
