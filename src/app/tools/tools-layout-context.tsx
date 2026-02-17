"use client";

import React, { createContext, useContext, useState, useCallback } from 'react';

interface ToolsLayoutContextType {
    isSidebarOpen: boolean;
    toggleSidebar: () => void;
    closeSidebar: () => void;
}

const ToolsLayoutContext = createContext<ToolsLayoutContextType>({
    isSidebarOpen: false,
    toggleSidebar: () => { },
    closeSidebar: () => { },
});

export function useToolsLayout() {
    return useContext(ToolsLayoutContext);
}

export function ToolsLayoutProvider({ children }: { children: React.ReactNode }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const toggleSidebar = useCallback(() => {
        setIsSidebarOpen(prev => !prev);
    }, []);

    const closeSidebar = useCallback(() => {
        setIsSidebarOpen(false);
    }, []);

    return (
        <ToolsLayoutContext.Provider value={{ isSidebarOpen, toggleSidebar, closeSidebar }}>
            {children}
        </ToolsLayoutContext.Provider>
    );
}
