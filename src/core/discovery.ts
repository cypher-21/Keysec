import type { Tool } from './types';

export type ToolSummary = Pick<Tool, 'id' | 'name' | 'category' | 'description' | 'keywords'>;
export interface DiscoveryCategory<T extends ToolSummary = ToolSummary> {
  id: string;
  name: string;
  tools: T[];
}
