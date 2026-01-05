import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileNav from './MobileNav';
import { cn } from '@/lib/utils';

const DashboardLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar - Desktop (fixed position) */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Mobile Navigation */}
      <MobileNav
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      {/* Main Content - add left margin on desktop to account for fixed sidebar */}
      <div 
        className={cn(
          "min-h-screen flex flex-col transition-[margin-left] duration-200 ease-in-out",
          sidebarCollapsed ? "lg:ml-[72px]" : "lg:ml-64"
        )}
      >
        <Header onMenuClick={() => setMobileNavOpen(true)} />
        
        <main className="flex-1 p-4 lg:py-6 lg:pr-6 lg:pl-2">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
