import test from 'node:test';
import assert from 'node:assert/strict';
import { buildZipArchive, computeCrc32 } from './zipBuilder';

test('computeCrc32 produces standard IEEE 802.3 CRC32 for "123456789"', () => {
  const bytes = new TextEncoder().encode('123456789');
  assert.equal(computeCrc32(bytes), 0xcbf43926);
});

test('buildZipArchive emits valid PKZIP signatures, file count, and file contents', () => {
  const archive = buildZipArchive([
    { path: 'README.md', content: '# Laplace\n' },
    { path: 'Assets/Scripts/Core/GameBootstrap.cs', content: 'public class GameBootstrap {}' },
  ]);

  const view = new DataView(archive.buffer);
  // Local file header signature at byte 0: PK\x03\x04
  assert.equal(view.getUint32(0, true), 0x04034b50);

  // End of Central Directory signature at tail: PK\x05\x06
  const eocdOffset = archive.length - 22;
  assert.equal(view.getUint32(eocdOffset, true), 0x06054b50);
  assert.equal(view.getUint16(eocdOffset + 8, true), 2);
  assert.equal(view.getUint16(eocdOffset + 10, true), 2);

  const decoded = new TextDecoder().decode(archive);
  assert.ok(decoded.includes('README.md'));
  assert.ok(decoded.includes('Assets/Scripts/Core/GameBootstrap.cs'));
  assert.ok(decoded.includes('public class GameBootstrap {}'));
});
