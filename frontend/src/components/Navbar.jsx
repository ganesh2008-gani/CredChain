import { useState } from 'react';
import { Menu, ShieldCheck, X } from 'lucide-react';
import { NAV_LINKS } from '../data/landingContent.js';

export default function Navbar({ onOpenModal, currentUser, onOpenPortal }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  const handleActionClick = (mode) => {
    setMobileOpen(false);
    onOpenModal(mode);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060B18]/90 backdrop-blur-md">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8"
      >
        {/* Brand Logo */}
        <a
          href="#home"
          className="group flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-600/25 transition-transform duration-200 group-hover:scale-105">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-lg font-bold tracking-tight text-white">
              CredChain
            </span>
            <span className="text-[11px] font-medium text-blue-300/80">
              Academic Trust Layer
            </span>
          </span>
        </a>

        {/* Desktop Links */}
        <div className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-300 transition-colors hover:text-white focus:outline-none focus-visible:text-blue-400"
            >
              {item.label}
            </a>
          ))}
        </div>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {currentUser ? (
            <button
              type="button"
              onClick={onOpenPortal}
              className="cursor-pointer rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-violet-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              Open {currentUser.role === 'institution' ? 'Institution' : currentUser.role === 'employer' ? 'Employer' : currentUser.role === 'admin' ? 'Admin' : 'My'} Portal
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleActionClick('login')}
                className="cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => handleActionClick('get-started')}
                className="cursor-pointer rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:from-blue-500 hover:to-violet-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                Get Started
              </button>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="cursor-pointer rounded-lg border border-slate-700 p-2 text-slate-200 transition hover:bg-slate-800 md:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-menu"
          className="border-t border-slate-800 bg-[#080F24] px-4 py-4 md:hidden"
        >
          <div className="flex flex-col space-y-2">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={handleLinkClick}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/5 hover:text-white"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-2 border-t border-slate-800 pt-4">
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenPortal();
                  }}
                  className="w-full cursor-pointer rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:from-blue-500 hover:to-violet-500"
                >
                  Open {currentUser.role === 'institution' ? 'Institution' : currentUser.role === 'employer' ? 'Employer' : currentUser.role === 'admin' ? 'Admin' : 'My'} Portal
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleActionClick('login')}
                    className="cursor-pointer rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => handleActionClick('get-started')}
                    className="cursor-pointer rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:from-blue-500 hover:to-violet-500"
                  >
                    Get Started
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
