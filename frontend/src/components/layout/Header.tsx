import ThemeToggle from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { Bell, Menu } from 'lucide-react';
import React from 'react';

interface HeaderProps {
  onMenuClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user } = useAuth();

  return (
    <header className="h-16 border-b border-border bg-background/80 backdrop-blur-xl sticky top-0 z-30 px-4 lg:px-6">
      <div className="h-full flex items-center justify-end lg:justify-end gap-4">
        {/* Mobile Menu Button - Pushed to start on mobile via order or absolute */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden mr-auto"
          onClick={onMenuClick}
        >
          <Menu className="w-5 h-5" />
        </Button>

       
        {/* Right Side */}
        <div className="flex items-center gap-3">
          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Notifications */}
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary rounded-full animate-pulse" />
          </Button>

          {/* Market Status */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-bullish/10 border border-bullish/20">
            <span className="w-2 h-2 bg-bullish rounded-full animate-pulse" />
            <span className="text-xs font-medium text-bullish">Market Open</span>
          </div>

          {/* User Badge */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary">
            <span className="text-sm font-medium text-foreground">{user?.name}</span>
            <span className="text-xs text-primary font-medium capitalize">{user?.role}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
