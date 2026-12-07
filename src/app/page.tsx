
import { Suspense } from 'react';
import { HomeClient } from './home-client';
import type { Metadata } from 'next';
import { allTools, categories } from '@/core/registry';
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
        title: `${tool.name} - keysec`,
        description: tool.description,
        openGraph: {
          title: `${tool.name} - keysec`,
          description: tool.description,
        },
        twitter: {
          title: `${tool.name} - keysec`,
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
      <HomeClient categories={categories.map(({ id, name, tools }) => ({
        id, name, tools: tools.map(({ id, name, category, description, keywords }) =>
          ({ id, name, category, description, keywords })),
      }))} />
    </Suspense>
  );
}
