import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGracefulShutdownHandler } from '../../src/server.js';

describe('createGracefulShutdownHandler (Unit)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('ignores repeated shutdown signals and disconnects MongoDB + exits 0 once on graceful close', async () => {
    let closeCallback: ((err?: Error) => void) | undefined;
    const server = {
      close: vi.fn((cb: (err?: Error) => void) => {
        closeCallback = cb;
      }),
      closeAllConnections: vi.fn(),
    };
    const disconnectDatabase = vi.fn().mockResolvedValue(undefined);
    const exit = vi.fn();

    const shutdown = createGracefulShutdownHandler({
      server,
      disconnectDatabase,
      exit,
      timeoutMs: 10_000,
    });

    shutdown('SIGINT');
    shutdown('SIGTERM');

    expect(server.close).toHaveBeenCalledTimes(1);
    expect(disconnectDatabase).not.toHaveBeenCalled();

    closeCallback?.();
    await vi.runAllTicks();

    // Advancing timers after graceful close must not trigger forced timeout
    await vi.advanceTimersByTimeAsync(15_000);

    expect(server.closeAllConnections).not.toHaveBeenCalled();
    expect(disconnectDatabase).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(0);
  });

  it('force-closes connections on timeout and never double-disconnects if server.close fires afterward', async () => {
    let closeCallback: ((err?: Error) => void) | undefined;
    const server = {
      close: vi.fn((cb: (err?: Error) => void) => {
        closeCallback = cb;
      }),
      closeAllConnections: vi.fn(() => {
        // Simulate server.close callback firing synchronously when sockets are force-closed
        closeCallback?.();
      }),
    };
    const disconnectDatabase = vi.fn().mockResolvedValue(undefined);
    const exit = vi.fn();

    const shutdown = createGracefulShutdownHandler({
      server,
      disconnectDatabase,
      exit,
      timeoutMs: 10_000,
    });

    shutdown('SIGTERM');
    await vi.advanceTimersByTimeAsync(10_000);

    expect(server.closeAllConnections).toHaveBeenCalledTimes(1);
    expect(disconnectDatabase).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(1);
  });

  it('exits with code 1 when server.close reports an error', async () => {
    const server = {
      close: vi.fn((cb: (err?: Error) => void) => {
        cb(new Error('close failure'));
      }),
      closeAllConnections: vi.fn(),
    };
    const disconnectDatabase = vi.fn().mockResolvedValue(undefined);
    const exit = vi.fn();

    const shutdown = createGracefulShutdownHandler({
      server,
      disconnectDatabase,
      exit,
    });

    shutdown('SIGINT');
    await vi.runAllTicks();

    expect(disconnectDatabase).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(1);
  });

  it('exits with code 1 when disconnectDatabase rejects', async () => {
    const server = {
      close: vi.fn((cb: (err?: Error) => void) => {
        cb();
      }),
      closeAllConnections: vi.fn(),
    };
    const disconnectDatabase = vi.fn().mockRejectedValue(new Error('db disconnect failure'));
    const exit = vi.fn();

    const shutdown = createGracefulShutdownHandler({
      server,
      disconnectDatabase,
      exit,
    });

    shutdown('SIGTERM');
    await vi.runAllTicks();

    expect(disconnectDatabase).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(1);
  });
});
