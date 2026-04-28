"use client";

import { useEffect } from 'react';

/**
 * Component to register the service worker for PWA functionality.
 * Silently handles registration without blocking the UI.
 */
export function ServiceWorkerRegistration() {
    useEffect(() => {
        // Only register in production or when explicitly enabled
        if (typeof window === 'undefined') return;
        if (!('serviceWorker' in navigator)) return;

        let intervalId: ReturnType<typeof setInterval> | null = null;

        // Register service worker
        const registerSW = async () => {
            try {
                const registration = await navigator.serviceWorker.register('/sw.js', {
                    scope: '/',
                    updateViaCache: 'none',
                });

                // Check for updates periodically (every 60 minutes)
                intervalId = setInterval(() => {
                    registration.update().catch(() => {
                        // Silently ignore update errors
                    });
                }, 60 * 60 * 1000);

                // Handle updates
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    if (newWorker) {
                        newWorker.addEventListener('statechange', () => {
                            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                // New content available, could show update prompt
                                console.log('[SW] New content available, refresh to update');
                            }
                        });
                    }
                });

                console.log('[SW] Service worker registered successfully');
            } catch (error) {
                console.warn('[SW] Service worker registration failed:', error);
            }
        };

        // Delay registration to not block initial render
        if (document.readyState === 'complete') {
            registerSW();
        } else {
            window.addEventListener('load', registerSW);
        }

        // Cleanup: clear update-check interval and remove listener
        return () => {
            if (intervalId) clearInterval(intervalId);
            window.removeEventListener('load', registerSW);
        };
    }, []);

    return null;
}
