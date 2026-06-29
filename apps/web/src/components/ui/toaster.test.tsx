// SHADCN_VERSION_AT_COPY: n/a — not shadcn-derived (hand-written, AgDR-0047)
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { toast } from '@/hooks/use-toast';

import { Toaster } from './toaster';

// AgDR-0047: validates the Base UI toast-manager wiring end-to-end — the
// module-level `toast()` must enqueue into the manager and the mounted
// <Toaster/> (Provider + Viewport) must render it to the DOM. tsc cannot prove
// this (runtime-only), so this happy-dom test is the real verification that the
// 245 `toast()` call sites still surface notifications after the migration.
describe('Toaster (Base UI toast manager, AgDR-0047)', () => {
  it('renders a toast queued via the module-level toast() with its title + description', async () => {
    render(<Toaster />);

    act(() => {
      toast({ title: 'Saved', description: 'Your changes were saved' });
    });

    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(screen.getByText('Your changes were saved')).toBeInTheDocument();
  });

  // WCAG 2.2 SC 4.1.2 (Name, Role, Value) — #725: the icon-only close button
  // must expose an accessible name (i18n aria-label). Base UI keeps the close
  // control `aria-hidden` until the toast is hovered/focused, so query the
  // element directly rather than via the accessibility-tree role.
  it('exposes an accessible name on the toast close button (#725)', async () => {
    render(<Toaster />);

    act(() => {
      toast({ title: 'Saved' });
    });

    await screen.findByText('Saved');
    // The viewport renders in a Base UI portal under document.body, so query the
    // document rather than the render container.
    const closeButton = document.body.querySelector<HTMLButtonElement>('button[aria-label]');
    expect(closeButton).not.toBeNull();
    // i18n aria-label resolved to a real, non-empty translation (not a bare key).
    const name = closeButton?.getAttribute('aria-label') ?? '';
    expect(name.length).toBeGreaterThan(0);
    expect(name).not.toBe('common.close');
  });
});
