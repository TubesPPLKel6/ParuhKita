import React from 'react';
import BrandMark from './BrandMark';

export default function Footer() {
  return (
    <footer className="mt-auto bg-[#03045E] text-white/80 border-t border-white/10 text-xs py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        
        <div className="flex items-center gap-2.5">
          <BrandMark className="h-7 w-7" />
          <span className="font-bold text-base text-white tracking-tight">ParuhKita</span>
          <span className="text-white/30 hidden sm:inline">&middot;</span>
          <span className="text-slate-300 text-xs">
            Langkah kecil, masa depan besar. &copy; {new Date().getFullYear()} ParuhKita
          </span>
        </div>

        {/* Right: Policy Links */}
        <div className="flex items-center gap-3 text-slate-300 text-xs">
          <a href="#" className="hover:text-white transition">Pusat bantuan</a>
          <span>&middot;</span>
          <a href="#" className="hover:text-white transition">Privasi</a>
          <span>&middot;</span>
          <a href="#" className="hover:text-white transition">Ketentuan</a>
        </div>

      </div>
    </footer>
  );
}
