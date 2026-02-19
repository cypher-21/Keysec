"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { getToolById } from '@/core/registry';
import { useRecentTools } from '@/hooks/use-recent-tools';
import { ToolExecutor } from '@/components/tool-executor';
import { ToolStructuredData } from '@/components/tool-structured-data';
import { useToolsLayout } from '../tools-layout-context';

// Lazy-load heavy components only used for specific tools
const JWTInteractive = dynamic(() => import('@/toolkits/jwt/jwt-interactive').then(m => ({ default: m.JWTInteractive })));
const JWTEncode = dynamic(() => import('@/toolkits/jwt/jwt-encode').then(m => ({ default: m.JWTEncode })));

interface ToolPageClientProps {
    toolId: string;
}

export function ToolPageClient({ toolId }: ToolPageClientProps) {
    const router = useRouter();
    const { toggleSidebar } = useToolsLayout();
    const [toolInput, setToolInput] = useState('');
    const { addRecentTool } = useRecentTools();
    const [isLoading, setIsLoading] = useState(false);
    const prevToolIdRef = React.useRef(toolId);

    // Get the tool from registry
    const selectedTool = useMemo(() => getToolById(toolId) || null, [toolId]);

    // Show brief loading state when switching tools
    useEffect(() => {
        if (prevToolIdRef.current !== toolId) {
            setIsLoading(true);
            prevToolIdRef.current = toolId;
            // Use requestAnimationFrame to allow the loading spinner to render
            // before the heavy tool component mounts
            const raf = requestAnimationFrame(() => {
                setIsLoading(false);
            });
            return () => cancelAnimationFrame(raf);
        }
    }, [toolId]);

    // Add to recent tools on mount
    useEffect(() => {
        if (selectedTool) {
            addRecentTool(selectedTool);
        }
    }, [selectedTool, addRecentTool]);

    const handleBackFromTool = () => {
        router.push('/');
    };

    if (!selectedTool) {
        return (
            <div className="flex h-full items-center justify-center bg-background">
                <div className="text-center">
                    <h1 className="text-2xl font-bold mb-2">Tool Not Found</h1>
                    <p className="text-muted-foreground mb-4">The requested tool could not be found.</p>
                    <Link href="/" className="text-primary hover:underline">
                        Go back to home
                    </Link>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="flex h-full items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin text-primary">
                        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 2v4" /><path d="m16.2 7.8 2.9-2.9" /><path d="M18 12h4" /><path d="m16.2 16.2 2.9 2.9" /><path d="M12 18v4" /><path d="m4.9 19.1 2.9-2.9" /><path d="M2 12h4" /><path d="m4.9 4.9 2.9 2.9" />
                        </svg>
                    </div>
                    <p className="text-sm text-muted-foreground font-medium">Loading {selectedTool.name}...</p>
                </div>
            </div>
        );
    }

    return (
        <>
            {/* Tool-specific structured data for SEO */}
            <ToolStructuredData tool={selectedTool} />

            {selectedTool.customComponent === 'jwt-interactive' ? (
                <JWTInteractive
                    key={selectedTool.id}
                    onMenuToggle={toggleSidebar}
                    toolId={selectedTool.id}
                    toolName={selectedTool.name}
                    toolDescription={selectedTool.description}
                />
            ) : selectedTool.customComponent === 'jwt-encode' ? (
                <JWTEncode
                    key={selectedTool.id}
                    onMenuToggle={toggleSidebar}
                    toolId={selectedTool.id}
                    toolName={selectedTool.name}
                    toolDescription={selectedTool.description}
                />
            ) : (
                <ToolExecutor
                    tool={selectedTool}
                    key={selectedTool.id}
                    onBack={handleBackFromTool}
                    onMenuToggle={toggleSidebar}
                    initialInput={toolInput}
                    onPrimaryInputChange={setToolInput}
                />
            )}
        </>
    );
}
