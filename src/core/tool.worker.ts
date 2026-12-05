import { getToolById } from './registry';
import { adaptFiles, prepareInputs } from './input-validation';

self.onmessage = async (event: MessageEvent<{ toolId: string; inputs: Record<string, unknown> }>) => {
  try {
    const tool = getToolById(event.data.toolId);
    if (!tool || tool.execution === 'main') throw new Error('Tool is unavailable in a worker');
    const inputs = await adaptFiles(tool, prepareInputs(tool, event.data.inputs));
    self.postMessage(await tool.execute(inputs));
  } catch (error) {
    self.postMessage({ success: false, error: error instanceof Error ? error.message : String(error) });
  }
};
