import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button.tsx';
import { useAuth } from '../hooks/useAuth.ts';

function navLinkClassName({ isActive }: { isActive: boolean }): string {
  return `rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
    isActive ? 'bg-primary/10 text-primary' : 'text-ink/80 hover:bg-surface hover:text-ink'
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
    <div className="flex min-h-screen flex-col bg-surface text-ink">
      <header className="sticky top-0 z-20 border-b border-ink/10 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/events"
            className="text-xl font-bold tracking-tight text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Evently
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-2 md:flex">
            {navLinks}
          </nav>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-lg border border-ink/15 px-3 py-2 text-sm font-medium text-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden"
          >
            {mobileMenuOpen ? 'Close' : 'Menu'}
          </button>
        </div>

        {mobileMenuOpen ? (
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-2 border-t border-ink/10 bg-white px-4 py-3 md:hidden"
          >
            {navLinks}
          </nav>
        ) : null}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-ink/10 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-ink/60 sm:flex-row sm:px-6 lg:px-8">
          <span>Evently — Event Discovery &amp; Ticket Booking</span>
          <span>Incubyte Software Craftsperson Assessment</span>
        </div>
      </footer>
    </div>
  );
}
