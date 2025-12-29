
import { Suspense } from 'react';
import { HomeClient } from './home-client';
import type { Metadata } from 'next';
import { allTools } from '@/core/registry';
import { parseShareableLink } from '@/lib/export-utils';

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export async function generateMetadata(
  props: Props
): Promise<Metadata> {
  const searchParams = await props.searchParams;
  const config = parseShareableLink(searchParams as unknown as URLSearchParams);

  // Custom metadata based on toolId if present
  if (config?.toolId) {
    const tool = allTools.find(t => t.id === config.toolId);
    if (tool) {
      return {
        title: `${tool.name} - Keyora`,
        description: tool.description,
        openGraph: {
          title: `${tool.name} - Keyora`,
          description: tool.description,
        },
        twitter: {
          title: `${tool.name} - Keyora`,
          description: tool.description,
        }
      };
    }
  }

  // Default metadata falls back to layout.tsx
  return {};
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeClient />
    </Suspense>
  );
}
