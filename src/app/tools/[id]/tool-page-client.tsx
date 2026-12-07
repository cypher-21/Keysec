"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { getToolById } from '@/core/registry';
import { useRecentTools } from '@/hooks/use-recent-tools';
import { parseShareableLink } from '@/lib/export-utils';
import { ToolExecutor } from '@/components/tool-executor';

// Lazy-load heavy components only used for specific tools
const JWTInteractive = dynamic(() => import('@/toolkits/jwt/jwt-interactive').then(m => ({ default: m.JWTInteractive })));
const JWTEncode = dynamic(() => import('@/toolkits/jwt/jwt-encode').then(m => ({ default: m.JWTEncode })));
const DiffViewer = dynamic(() => import('@/toolkits/developer/diff-viewer').then(m => ({ default: m.DiffViewer })));
const HexEditorDashboard = dynamic(() => import('@/toolkits/forensics/hex-editor-dashboard').then(m => ({ default: m.HexEditorDashboard })));

interface ToolPageClientProps {
    toolId: string;
}

export function ToolPageClient({ toolId }: ToolPageClientProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [toolInput, setToolInput] = useState('');
    const { addRecentTool } = useRecentTools();

    // Get the tool from registry
    const selectedTool = useMemo(() => getToolById(toolId) || null, [toolId]);

    const [fragment, setFragment] = useState('');
    useEffect(() => {
        const readFragment = () => setFragment(window.location.hash.slice(1));
        readFragment();
        window.addEventListener('hashchange', readFragment);
        return () => window.removeEventListener('hashchange', readFragment);
    }, [toolId]);

    const sharedInputs = useMemo(() => {
        const params = new URLSearchParams(fragment || searchParams.toString());
        const config = parseShareableLink(params);
        return config && config.toolId === toolId ? config.inputs : undefined;
    }, [fragment, searchParams, toolId]);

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

    return (
        <>
            {selectedTool.customComponent === 'jwt-interactive' ? (
                <JWTInteractive
                    key={selectedTool.id}
                    toolId={selectedTool.id}
                    toolName={selectedTool.name}
                    toolDescription={selectedTool.description}
                />
            ) : selectedTool.customComponent === 'jwt-encode' ? (
                <JWTEncode
                    key={selectedTool.id}
                    toolId={selectedTool.id}
                    toolName={selectedTool.name}
                    toolDescription={selectedTool.description}
                />
            ) : selectedTool.customComponent === 'diff-viewer' ? (
                <DiffViewer
                    key={selectedTool.id}
                    toolId={selectedTool.id}
                    toolName={selectedTool.name}
                    toolDescription={selectedTool.description}
                />
            ) : selectedTool.customComponent === 'hex-editor' ? (
                <HexEditorDashboard
                    key={selectedTool.id}
                    toolId={selectedTool.id}
                    toolName={selectedTool.name}
                    toolDescription={selectedTool.description}
                />
            ) : (
                <ToolExecutor
                    tool={selectedTool}
                    key={selectedTool.id}
                    onBack={handleBackFromTool}
                    initialInput={toolInput}
                    initialInputs={sharedInputs}
                    onPrimaryInputChange={setToolInput}
                />
            )}
        </>
    );
}

