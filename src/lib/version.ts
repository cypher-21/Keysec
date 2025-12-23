import pkg from '../../package.json' assert { type: 'json' };

export const appVersion: string = pkg.version as unknown as string;
