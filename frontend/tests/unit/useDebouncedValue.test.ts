import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedValue } from '../../src/hooks/useDebouncedValue.js';

describe('useDebouncedValue (Unit)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('returns the initial value immediately and updates after the default 350ms delay', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: string }) => useDebouncedValue(value),
      { initialProps: { value: 'initial' } },
    );

    expect(result.current).toBe('initial');

    rerender({ value: 'updated' });
    expect(result.current).toBe('initial');

    act(() => {
      vi.advanceTimersByTime(349);
    });
    expect(result.current).toBe('initial');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe('updated');
  });

  it('emits only the final value during rapid typing', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: string }) => useDebouncedValue(value, 350),
      { initialProps: { value: '' } },
    );

    rerender({ value: 'r' });
    act(() => vi.advanceTimersByTime(100));
    rerender({ value: 'ro' });
    act(() => vi.advanceTimersByTime(100));
    rerender({ value: 'roc' });
    act(() => vi.advanceTimersByTime(100));
    rerender({ value: 'rock' });

    expect(result.current).toBe('');

    act(() => vi.advanceTimersByTime(350));
    expect(result.current).toBe('rock');
  });

  it('clears pending timeout on unmount', () => {
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');
    const { rerender, unmount } = renderHook(
      ({ value }: { value: string }) => useDebouncedValue(value, 350),
      { initialProps: { value: 'a' } },
    );

    rerender({ value: 'ab' });
    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
  });
});
