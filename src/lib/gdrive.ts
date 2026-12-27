/**
 * Minimal client helpers for opt-in hybrid Google Drive photo storage.
 * Uses only the narrow `drive.file` scope so Stamped can access only files it creates.
 */
export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file'
export const DRIVE_FOLDER_NAME = 'Stamped Photos'

/** Builds a multipart/related upload body for Google Drive API v3. */
export function buildDriveMetadata(name: string, mimeType: string, parentFolderId?: string) {
  return {
    name,
    mimeType,
    ...(parentFolderId ? { parents: [parentFolderId] } : {}),
  }
}

/** Direct download URL for an authorized fetch (requires Bearer access token). */
export function driveMediaUrl(fileId: string): string {
  return `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`
}
