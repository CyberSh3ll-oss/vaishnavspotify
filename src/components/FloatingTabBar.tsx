import React from 'react';
import { Home, Library, Search } from 'lucide-react';
import type { AppTab } from '../types/music';

interface FloatingTabBarProps {
  activeTab: AppTab;
  onSelect: (tab: AppTab) => void;
}

const TABS: Array<{ id: AppTab; label: string; Icon: React.FC<{ size?: number; strokeWidth?: number }> }> = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'search', label: 'Search', Icon: Search },
  { id: 'library', label: 'Library', Icon: Library },
];

export const FloatingTabBar = React.memo(function FloatingTabBar({
  activeTab,
  onSelect,
}: FloatingTabBarProps) {
  return (
    <nav className="floating-tab-bar glass-surface glass-capsule no-select" aria-label="Main navigation">
      {TABS.map(({ id, label, Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            className={`tab-btn ${isActive ? 'active' : ''}`}
            onClick={() => onSelect(id)}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
});
