"use client";

import React from 'react';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToolsLayout } from '@/app/tools/tools-layout-context';

interface SidebarToggleProps {
    className?: string;
}

export function SidebarToggle({ className }: SidebarToggleProps) {
    const { isSidebarOpen, isDesktopCollapsed, toggleSidebar } = useToolsLayout();

    // On desktop (lg:), only show when the sidebar is collapsed
    // On mobile (<lg:), only show when the mobile drawer is closed
    const isVisible = isDesktopCollapsed || !isSidebarOpen;

    if (!isVisible) return null;

    return (
        <Button
            variant="ghost"
            size="sm"
            onClick={toggleSidebar}
            className={`h-8 w-8 p-0 shrink-0 text-muted-foreground hover:text-foreground hover:bg-muted ${
                isDesktopCollapsed ? 'flex' : 'flex lg:hidden'
            } ${className || ''}`}
            title="Toggle Sidebar (Ctrl+B)"
            aria-label="Toggle Sidebar"
        >
            <Menu className="h-4 w-4" />
        </Button>
    );
}
