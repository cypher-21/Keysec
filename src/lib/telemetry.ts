type TelemetryConfig = {
  enabled: boolean;
};

const cfg: TelemetryConfig = {
  enabled: typeof process !== 'undefined' && !!process.env.NEXT_PUBLIC_TELEMETRY,
};

function ts() {
  return new Date().toISOString();
}

export const Telemetry = {
  isEnabled(): boolean {
    return cfg.enabled;
  },

  logRaw(message: string) {
    if (!cfg.enabled) return;
     
    console.debug(`[telemetry ${ts()}] ${message}`);
  },

  logTool(label: string, durationMs: number, success: boolean, error?: string) {
    if (!cfg.enabled) return;
    const status = success ? 'success' : 'fail';
    const msg = `[tool] ${label} ${status} in ${Math.round(durationMs)}ms${error ? `: ${error}` : ''}`;
    this.logRaw(msg);
  },

  logBakeStart(executionId: string, recipeId: string) {
    if (!cfg.enabled) return;
    this.logRaw(`[bake] start exec=${executionId} recipe=${recipeId}`);
  },

  logBakeEnd(execution: { id: string; recipeId: string; success: boolean; executionTime: number; error?: string }) {
    if (!cfg.enabled) return;
    const status = execution.success ? 'success' : 'fail';
    const msg = `[bake] end exec=${execution.id} recipe=${execution.recipeId} ${status} in ${Math.round(execution.executionTime)}ms${execution.error ? `: ${execution.error}` : ''}`;
    this.logRaw(msg);
  },
};
