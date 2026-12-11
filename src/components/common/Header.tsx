import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  ShieldCheck, 
  ChevronDown,
  ArrowRight,
  User as UserIcon,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Header: React.FC = () => {
  const { 
    currentView, 
    setCurrentView, 
    cartCount, 
    setIsCartOpen,
    currentUser,
    logout
  } = useApp();

  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen]);

  const handleMenuNavigate = (view: 'home' | 'account' | 'admin') => {
    setCurrentView(view);
    setIsMenuOpen(false);
  };

  const handlePageLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    view: 'home' | 'store' | 'about' | 'contact',
    closeMenu = false
  ) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      setCurrentView(view);
      if (closeMenu) setIsMenuOpen(false);
    }
  };

  return (
    <>
    <header className="sticky top-0 z-40 bg-[#FAF9F5]/95 backdrop-blur-md border-b border-stone-200 shadow-sm transition-all">
      {/* Main Header Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-2 lg:gap-4">
        {/* Brand Logo & Tagline */}
        <div 
          onClick={() => setCurrentView('home')}
          className="flex items-center gap-2.5 lg:gap-3 cursor-pointer group shrink-0"
        >
          <div className="w-10 h-10 flex items-center justify-center group-hover:scale-105 transition">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#15803d" className="w-10 h-10" aria-hidden="true">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-forest-950 whitespace-nowrap">
                Eco-Sphere
              </span>
            </div>
            <p className="hidden xl:block text-[11px] text-stone-500 font-medium tracking-wide">
              Certified Eco Makers • Global Sustainable Dispatch
            </p>
          </div>
        </div>

        {/* Centered Navigation Links */}
        <nav className="hidden sm:flex items-center justify-center gap-4 lg:gap-6 flex-1">
          {[
            { href: '/', view: 'home' as const, label: 'Home' },
            { href: '/products', view: 'store' as const, label: 'Products' },
            { href: '/about', view: 'about' as const, label: 'About Us' },
            { href: '/contact', view: 'contact' as const, label: 'Contact Us' }
          ].map((item) => {
            const isActive = currentView === item.view;
            return (
              <a
                key={item.view}
                href={item.href}
                onClick={(e) => handlePageLinkClick(e, item.view)}
                className="group relative py-1.5 text-xs lg:text-sm font-semibold text-forest-950 whitespace-nowrap transition-transform duration-200 ease-out hover:-translate-y-1"
              >
                <span>{item.label}</span>
                <span className="pointer-events-none absolute left-0 bottom-0 h-0.5 w-full overflow-hidden rounded-full">
                  <span
                    className={`block h-full w-full bg-emerald-800 transition-transform duration-300 ease-out ${
                      isActive ? 'translate-x-0' : '-translate-x-full group-hover:translate-x-0'
                    }`}
                  />
                </span>
              </a>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 lg:gap-3 shrink-0">

          {/* User Account / Profile Entry with Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                if (currentUser) {
                  setIsProfileDropdownOpen(!isProfileDropdownOpen);
                } else {
                  setCurrentView('account');
                }
              }}
              className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-xl text-xs font-semibold transition border whitespace-nowrap ${
                currentView === 'account' || isProfileDropdownOpen
                  ? 'bg-emerald-900 text-white border-emerald-950 shadow-sm'
                  : currentUser
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-stone-100 text-stone-700 border-stone-200 hover:bg-stone-200'
              }`}
              title={currentUser ? "User Profile Menu" : "Sign In to EcoSphere"}
            >
              <UserIcon className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden sm:inline max-w-[90px] truncate">
                {currentUser ? currentUser.name.split(' ')[0] : 'Sign In'}
              </span>
              {currentUser && (
                <ChevronDown className={`w-3 h-3 transition-transform ${isProfileDropdownOpen ? 'rotate-180' : ''}`} />
              )}
            </button>

            {/* Profile Dropdown Menu */}
            {currentUser && isProfileDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-stone-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                {/* User info header */}
                <div className="px-4 py-2.5 border-b border-stone-100">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-forest-950 truncate max-w-[140px]">
                      {currentUser.name}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      currentUser.role === 'admin'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {currentUser.role}
                    </span>
                  </div>
                  <div className="text-[11px] text-stone-500 truncate mt-0.5">
                    {currentUser.email}
                  </div>
                  {currentUser.role !== 'admin' && (
                    <div className="mt-2 text-[10px] bg-emerald-50 text-emerald-900 px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center justify-between">
                      <span>♻️ {currentUser.plasticDivertedLbs} lbs plastic diverted</span>
                    </div>
                  )}
                </div>

                {/* Dropdown Options */}
                <div className="p-1.5 space-y-0.5 text-xs">
                  <button
                    onClick={() => {
                      setCurrentView('account');
                      setIsProfileDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-stone-700 hover:bg-stone-50 hover:text-emerald-900 transition flex items-center gap-2 font-medium"
                  >
                    <UserIcon className="w-4 h-4 text-emerald-700" />
                    <span>My Profile & Orders</span>
                  </button>

                  {currentUser.role === 'admin' && (
                    <button
                      onClick={() => {
                        setCurrentView('admin');
                        setIsProfileDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-stone-700 hover:bg-stone-50 hover:text-emerald-900 transition flex items-center gap-2 font-medium"
                    >
                      <ShieldCheck className="w-4 h-4 text-amber-600" />
                      <span>Admin Management</span>
                    </button>
                  )}

                  <div className="border-t border-stone-100 my-1"></div>

                  {/* Sign Out Option */}
                  <button
                    onClick={() => {
                      logout();
                      setIsProfileDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition flex items-center gap-2 font-semibold"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Cart Trigger */}
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative p-2 rounded-xl bg-stone-100 hover:bg-emerald-50 text-stone-700 hover:text-emerald-900 border border-stone-200 transition flex items-center gap-1.5 group"
            title="View Eco Cart & Worldwide Delivery Calculation"
          >
            <ShoppingBag className="w-5 h-5 text-emerald-800 group-hover:scale-110 transition" />
            {cartCount > 0 && (
              <span className="bg-emerald-700 text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center -ml-1 shadow-sm">
                {cartCount}
              </span>
            )}
          </button>

          {/* Right-Side Menu Drawer Trigger (only shown below sm when nav buttons collapse) */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open menu"
            title="Open Navigation Menu"
            className="flex sm:hidden p-2 rounded-xl bg-stone-100 hover:bg-emerald-50 text-stone-700 hover:text-emerald-900 border border-stone-200 transition items-center justify-center"
          >
            <Menu className="w-5 h-5 text-emerald-800" />
          </button>
        </div>
      </div>
    </header>

    {/* Right-Side Slide-Over Navigation Menu */}
    {isMenuOpen && (
      <div className="fixed inset-0 z-50 sm:hidden overflow-hidden bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
        <div
          className="absolute inset-0"
          onClick={() => setIsMenuOpen(false)}
          aria-hidden="true"
        />
        <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
          <aside className="w-screen max-w-xs sm:max-w-sm bg-[#FAF9F5] shadow-2xl border-l border-stone-200 flex flex-col justify-between animate-in slide-in-from-right duration-200">
            {/* Menu Header */}
            <div className="p-5 bg-white border-b border-stone-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#15803d" className="w-8 h-8" aria-hidden="true">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
                </svg>
                <span className="font-serif text-lg font-bold text-forest-950">Eco-Sphere</span>
              </div>
              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Menu Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Navigation Links */}
              <nav className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400 px-2 pb-1">
                  Navigation
                </div>

                <a
                  href="/"
                  onClick={(e) => handlePageLinkClick(e, 'home', true)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    currentView === 'home'
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-stone-700 hover:bg-white hover:text-emerald-900'
                  }`}
                >
                  <span>Home</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                </a>

                <a
                  href="/products"
                  onClick={(e) => handlePageLinkClick(e, 'store', true)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    currentView === 'store'
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-stone-700 hover:bg-white hover:text-emerald-900'
                  }`}
                >
                  <span>Products</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                </a>

                <a
                  href="/about"
                  onClick={(e) => handlePageLinkClick(e, 'about', true)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    currentView === 'about'
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-stone-700 hover:bg-white hover:text-emerald-900'
                  }`}
                >
                  <span>About Us</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                </a>

                <a
                  href="/contact"
                  onClick={(e) => handlePageLinkClick(e, 'contact', true)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    currentView === 'contact'
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-stone-700 hover:bg-white hover:text-emerald-900'
                  }`}
                >
                  <span>Contact Us</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    setIsCartOpen(true);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold text-stone-700 hover:bg-white hover:text-emerald-900 transition"
                >
                  <span className="flex items-center gap-2.5">
                    <ShoppingBag className="w-4 h-4" />
                    <span>Eco Cart</span>
                  </span>
                  {cartCount > 0 && (
                    <span className="bg-emerald-700 text-white text-[11px] font-bold px-2 py-0.5 rounded-full">
                      {cartCount}
                    </span>
                  )}
                </button>
              </nav>

              {/* Account Section */}
              <div className="pt-3 border-t border-stone-200 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400 px-2 pb-1">
                  Account
                </div>

                <button
                  type="button"
                  onClick={() => handleMenuNavigate('account')}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    currentView === 'account'
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-stone-700 hover:bg-white hover:text-emerald-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <UserIcon className="w-4 h-4" />
                    <span>{currentUser ? 'My Profile & Orders' : 'Sign In / Create Account'}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                </button>

                {currentUser?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => handleMenuNavigate('admin')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                      currentView === 'admin'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-stone-700 hover:bg-white hover:text-emerald-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Admin Dashboard</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                  </button>
                )}
              </div>
            </div>

            {/* Menu Footer */}
            {currentUser && (
              <div className="p-4 bg-white border-t border-stone-200 space-y-3">
                <div className="text-xs">
                  <div className="font-bold text-forest-950 truncate">{currentUser.name}</div>
                  <div className="text-[11px] text-stone-500 truncate">{currentUser.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setIsMenuOpen(false);
                  }}
                  className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>
    )}
    </>
  );
};
