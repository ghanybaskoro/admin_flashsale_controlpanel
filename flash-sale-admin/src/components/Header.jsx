import React from 'react';

export default function Header() {
  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        {/* Breadcrumbs Kiri */}
        <div className="flex items-center text-gray-500 text-sm">
            <span>Home</span> 
            <span className="mx-2">/</span> 
            <span>Marketing</span> 
            <span className="mx-2">/</span> 
            <span className="text-orange-600 font-medium">Flash Sale</span>
        </div>

        {/* Profil Kanan */}
        <div className="flex items-center space-x-4">
            <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">Marketing Admin</p>
                <p className="text-xs text-gray-500">marketing@tokoadmin.com</p>
            </div>
            <div className="h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-500">
                {/* Avatar Placeholder */}
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
            </div>
        </div>
    </header>
  );
}