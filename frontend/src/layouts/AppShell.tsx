import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button.tsx';
import { useAuth } from '../hooks/useAuth.ts';

function navLinkClassName({ isActive }: { isActive: boolean }): string {
  return `app-nav-link rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime ${
    isActive ? 'shadow-[inset_0_-2px_0_#d3f36b]' : ''
  }`;
}

export function AppShell() {
  const { isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/events', { replace: true });
  };

  const closeMenu = () => setMobileMenuOpen(false);

  const navLinks = (
    <>
      <NavLink to="/events" className={navLinkClassName} onClick={closeMenu}>
        Events
      </NavLink>
      {isAuthenticated ? (
        <NavLink to="/bookings" className={navLinkClassName} onClick={closeMenu}>
          My Bookings
        </NavLink>
      ) : null}
      {isAdmin ? (
        <NavLink to="/admin" className={navLinkClassName} onClick={closeMenu}>
          Admin Dashboard
        </NavLink>
      ) : null}
      {!isAuthenticated ? (
        <>
          <NavLink to="/login" className={navLinkClassName} onClick={closeMenu}>
            Login
          </NavLink>
          <NavLink to="/register" className={navLinkClassName} onClick={closeMenu}>
            Register
          </NavLink>
        </>
      ) : (
        <Button variant="outline" onClick={handleLogout}>
          Logout
        </Button>
      )}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col bg-transparent text-ink">
      <header className="app-header sticky top-0 z-20 border-b border-white/10 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/events"
            aria-label="Evently"
            className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
          >
            EVENTLY
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-2 md:flex">
            {navLinks}
          </nav>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-xl border border-white/20 px-3 py-2 text-sm font-medium text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime md:hidden"
          >
            {mobileMenuOpen ? 'Close' : 'Menu'}
          </button>
        </div>

        {mobileMenuOpen ? (
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-2 border-t border-white/10 bg-primary px-4 py-3 md:hidden"
          >
            {navLinks}
          </nav>
        ) : null}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-ink/10 bg-white/80">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-ink/60 sm:flex-row sm:px-6 lg:px-8">
          <span>Evently — Event Discovery &amp; Ticket Booking</span>
          <span>Incubyte Software Craftsperson Assessment</span>
        </div>
      </footer>
    </div>
  );
}
