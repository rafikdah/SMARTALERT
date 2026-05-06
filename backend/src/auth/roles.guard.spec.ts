import { RolesGuard } from './roles.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext } from '@nestjs/common';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  function createMockContext(userRole: string): ExecutionContext {
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user: { id: 1, role: userRole } }),
        getResponse: jest.fn(),
        getNext: jest.fn(),
      }),
      getArgs: jest.fn(),
      getArgByIndex: jest.fn(),
      switchToRpc: jest.fn(),
      switchToWs: jest.fn(),
      getType: jest.fn(),
    } as unknown as ExecutionContext;
  }

  it('should allow access when no roles are defined', () => {
    jest.spyOn(reflector, 'get').mockReturnValue(undefined);
    const context = createMockContext('OPERATOR');

    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow OPERATOR when roles include OPERATOR', () => {
    jest.spyOn(reflector, 'get').mockReturnValue(['OPERATOR', 'QUALITY_TECH']);
    const context = createMockContext('OPERATOR');

    expect(guard.canActivate(context)).toBe(true);
  });

  it('should deny MAINTENANCE_TECH when roles only include OPERATOR', () => {
    jest.spyOn(reflector, 'get').mockReturnValue(['OPERATOR']);
    const context = createMockContext('MAINTENANCE_TECH');

    expect(guard.canActivate(context)).toBe(false);
  });

  it('should allow PLANT_MANAGER for manager-only routes', () => {
    jest.spyOn(reflector, 'get').mockReturnValue(['PLANT_MANAGER']);
    const context = createMockContext('PLANT_MANAGER');

    expect(guard.canActivate(context)).toBe(true);
  });

  it('should deny OPERATOR from accepting alerts (MAINTENANCE_TECH only)', () => {
    jest.spyOn(reflector, 'get').mockReturnValue(['MAINTENANCE_TECH']);
    const context = createMockContext('OPERATOR');

    expect(guard.canActivate(context)).toBe(false);
  });

  it('should deny MAINTENANCE_TECH from validating (QUALITY_TECH only)', () => {
    jest.spyOn(reflector, 'get').mockReturnValue(['QUALITY_TECH']);
    const context = createMockContext('MAINTENANCE_TECH');

    expect(guard.canActivate(context)).toBe(false);
  });

  it('should allow QUALITY_TECH for validation routes', () => {
    jest.spyOn(reflector, 'get').mockReturnValue(['QUALITY_TECH']);
    const context = createMockContext('QUALITY_TECH');

    expect(guard.canActivate(context)).toBe(true);
  });

  it('should deny TEAM_LEADER from creating users when only PLANT_MANAGER allowed', () => {
    jest.spyOn(reflector, 'get').mockReturnValue(['PLANT_MANAGER']);
    const context = createMockContext('TEAM_LEADER');

    expect(guard.canActivate(context)).toBe(false);
  });
});
