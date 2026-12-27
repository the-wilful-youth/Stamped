import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildDriveMetadata,
  clearDriveToken,
  driveMediaUrl,
  findOrCreateDriveFolder,
  getDriveToken,
  saveDriveToken,
  uploadToDrive,
} from './gdrive'

describe('gdrive helpers', () => {
  beforeEach(() => {
    clearDriveToken()
  })

  it('builds metadata with optional parent folder', () => {
    expect(buildDriveMetadata('a.jpg', 'image/jpeg')).toEqual({ name: 'a.jpg', mimeType: 'image/jpeg' })
    expect(buildDriveMetadata('a.jpg', 'image/jpeg', 'folder-1')).toEqual({
      name: 'a.jpg',
      mimeType: 'image/jpeg',
      parents: ['folder-1'],
    })
  })

  it('encodes file ids in download URLs', () => {
    expect(driveMediaUrl('abc/123')).toBe('https://www.googleapis.com/drive/v3/files/abc%2F123?alt=media')
  })

  it('stores and expires tokens cleanly', () => {
    expect(getDriveToken()).toBeNull()
    saveDriveToken('tok-1', 60)
    expect(getDriveToken()).toBe('tok-1')
    saveDriveToken('tok-expired', -1)
    expect(getDriveToken()).toBeNull()
  })

  it('reuses an existing folder when found', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ files: [{ id: 'fld-99' }] }), { status: 200 }),
    )
    const id = await findOrCreateDriveFolder('tok', fetchMock as unknown as typeof fetch)
    expect(id).toBe('fld-99')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('creates the folder when missing', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ files: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'fld-new' }), { status: 200 }))
    const id = await findOrCreateDriveFolder('tok', fetchMock as unknown as typeof fetch)
    expect(id).toBe('fld-new')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('uploads via multipart and returns file id', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ id: 'file-7' }), { status: 200 }))
    const res = await uploadToDrive(
      'tok',
      new Blob(['bytes'], { type: 'image/jpeg' }),
      { name: 'temple.jpg', mimeType: 'image/jpeg', folderId: 'fld-1' },
      fetchMock as unknown as typeof fetch,
    )
    expect(res).toEqual({ id: 'file-7' })
  })

  it('throws a clear error on upload failure', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response('unauthorized', { status: 401 }))
    await expect(
      uploadToDrive(
        'bad',
        new Blob(['x'], { type: 'image/jpeg' }),
        { name: 'x.jpg', mimeType: 'image/jpeg' },
        fetchMock as unknown as typeof fetch,
      ),
    ).rejects.toThrow(/401/)
  })
})
