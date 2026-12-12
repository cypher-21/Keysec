/** Minimal UUID inspection for generator metadata (version + version number). */

export interface UUIDInspection {
    uuid: string;
    version: string;
    versionNumber: number;
}

export interface UUIDGeneratorData {
    uuids: string[];
    count: number;
    versionRequested: string;
    primary: UUIDInspection;
    batch?: {
        index: number;
        uuid: string;
    }[];
}

export function inspectUUID(rawUuid: string): UUIDInspection {
    const uuid = rawUuid.trim();
    const versionNibble = uuid.split('-')[2]?.[0]?.toLowerCase() || '0';
    const versionNumber = parseInt(versionNibble, 16) || 0;
    return { uuid, version: `v${versionNumber}`, versionNumber };
}
