/**
 * Tools layout — SERVER component wrapper.
 * 
 * The actual interactive shell (sidebar, command palette, animations) lives in
 * tools-client-shell.tsx as a "use client" component.  Keeping this layout as
 * a server component allows Next.js to server-render the *children* (tool pages),
 * which is critical for SEO: crawlers can see the <h1>, description text, and
 * structured data that page.tsx now emits.
 */

import { ToolsClientShell } from './tools-client-shell';

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
    return (
        <ToolsClientShell>
            {children}
        </ToolsClientShell>
    );
}
