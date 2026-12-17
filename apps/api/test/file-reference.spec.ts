import { containsFileReference } from '../src/modules/projects/file-reference';

describe('containsFileReference', () => {
  it('finds an exact file ID nested in a saved snapshot', () => {
    expect(containsFileReference({ files: [{ id: 'file-123' }] }, 'file-123')).toBe(true);
  });

  it('does not treat a partial ID or unrelated scalar as a reference', () => {
    expect(containsFileReference({ note: 'file-1234', count: 2 }, 'file-123')).toBe(false);
  });
});
