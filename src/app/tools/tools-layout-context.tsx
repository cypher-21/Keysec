"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

interface ToolsLayoutContextType {
    isSidebarOpen: boolean;
    isDesktopCollapsed: boolean;
    toggleSidebar: () => void;
    closeSidebar: () => void;
    openSidebar: () => void;
}

const ToolsLayoutContext = createContext<ToolsLayoutContextType>({
    isSidebarOpen: false,
    isDesktopCollapsed: false,
    toggleSidebar: () => { },
    closeSidebar: () => { },
    openSidebar: () => { },
});

export function useToolsLayout() {
    return useContext(ToolsLayoutContext);
}

export function ToolsLayoutProvider({ children }: { children: React.ReactNode }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);

    // Read stored preference on mount
    useEffect(() => {
        try {
            const saved = localStorage.getItem('keysec_sidebar_collapsed');
            if (saved === 'true') {
                setIsDesktopCollapsed(true);
            }
        } catch {
            // ignore
        }
    }, []);

    const toggleSidebar = useCallback(() => {
        if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
            setIsDesktopCollapsed(prev => {
                const next = !prev;
                try {
                    localStorage.setItem('keysec_sidebar_collapsed', String(next));
                } catch {
                    // ignore
                }
                return next;
            });
        } else {
            setIsSidebarOpen(prev => !prev);
        }
    }, []);

    const closeSidebar = useCallback(() => {
        if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
            setIsDesktopCollapsed(true);
            try {
                localStorage.setItem('keysec_sidebar_collapsed', 'true');
            } catch {
                // ignore
            }
        } else {
            setIsSidebarOpen(false);
        }
    }, []);

    const openSidebar = useCallback(() => {
        if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
            setIsDesktopCollapsed(false);
            try {
                localStorage.setItem('keysec_sidebar_collapsed', 'false');
            } catch {
                // ignore
            }
        } else {
            setIsSidebarOpen(true);
        }
    }, []);

    return (
        <ToolsLayoutContext.Provider
            value={{
                isSidebarOpen,
                isDesktopCollapsed,
                toggleSidebar,
                closeSidebar,
                openSidebar,
            }}
        >
            {children}
        </ToolsLayoutContext.Provider>
    );
}
