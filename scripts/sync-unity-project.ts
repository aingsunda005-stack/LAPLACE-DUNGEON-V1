import fs from 'node:fs';
import path from 'node:path';
import { getAllExportableUnityFiles } from '../src/data/unityProjectFiles';

const targetRoot = path.resolve(process.cwd(), 'unity-project');

if (fs.existsSync(targetRoot)) {
  fs.rmSync(targetRoot, { recursive: true, force: true });
}

const files = getAllExportableUnityFiles();

for (const file of files) {
  const fullPath = path.join(targetRoot, file.path);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, file.content, 'utf8');
}

console.log(`Synced ${files.length} Unity project files to ${targetRoot}`);
