import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type AppView = 'home' | 'colleges' | 'admin';

interface NavbarProps {
  brandName: string;
  activeView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onOpenApply: () => void;
}

export function Navbar({
  brandName,
  activeView,
  onNavigate,
  onOpenApply,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (view: AppView, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="text-lg font-display font-bold tracking-tight text-[#0b1f3a] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#1d4ed8] transition-colors"
        >
          {brandName}
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => handleLink('colleges')}
            className={`whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 transition-colors ${
              activeView === 'colleges'
                ? 'border-[#1d4ed8] text-[#0b1f3a]'
                : 'border-transparent hover:text-[#0b1f3a] hover:border-slate-300'
            }`}
          >
            Colleges
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'courses')}
            className="whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 border-transparent hover:text-[#0b1f3a] hover:border-slate-300 transition-colors"
          >
            Courses
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'process')}
            className="whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 border-transparent hover:text-[#0b1f3a] hover:border-slate-300 transition-colors"
          >
            Process
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'contact')}
            className="whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 border-transparent hover:text-[#0b1f3a] hover:border-slate-300 transition-colors"
          >
            Contact
          </button>
          <button
            type="button"
            onClick={() => handleLink('admin')}
            className={`whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 transition-colors ${
              activeView === 'admin'
                ? 'border-[#1d4ed8] text-[#0b1f3a]'
                : 'border-transparent hover:text-[#0b1f3a] hover:border-slate-300'
            }`}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenApply();
            }}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Apply Now
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
          <button
            type="button"
            onClick={() => handleLink('home')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-md"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLink('colleges')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-md"
          >
            Explore Colleges
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'courses')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-md"
          >
            Courses
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'about')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-md"
          >
            About Us
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'process')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-md"
          >
            Admission Process
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'contact')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-md"
          >
            Contact
          </button>
          <button
            type="button"
            onClick={() => handleLink('admin')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-md"
          >
            Admin Dashboard
          </button>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenApply();
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] transition-colors"
            >
              Apply for Admission
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
