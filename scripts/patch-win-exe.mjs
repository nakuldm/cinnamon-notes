import fs from 'node:fs';
import path from 'node:path';
import { NtExecutable, NtExecutableResource, Resource, Data } from 'resedit';

const exePath = process.argv[2];
const icoPath = process.argv[3];

if (!exePath || !icoPath) {
  console.error('Usage: node scripts/patch-win-exe.mjs <exePath> <icoPath>');
  process.exit(1);
}

const exeData = fs.readFileSync(exePath);
const exe = NtExecutable.from(exeData);
const res = NtExecutableResource.from(exe);

// 1. Replace icon group
const iconFile = Data.IconFile.from(fs.readFileSync(icoPath));
Resource.IconGroupEntry.replaceIconsForResource(
  res.entries,
  1,
  1033,
  iconFile.icons.map((item) => item.data)
);

// 2. Patch PE Version Info
const viList = Resource.VersionInfo.fromEntries(res.entries);
const vi = viList[0] ?? Resource.VersionInfo.createEmpty();
vi.setFileVersion(1, 1, 0, 0, 1033);
vi.setProductVersion(1, 1, 0, 0, 1033);
vi.setStringValues(
  { lang: 1033, codepage: 1200 },
  {
    FileDescription: 'Cinnamon Notes — AI Notes & Tasks',
    ProductName: 'Cinnamon Notes',
    CompanyName: 'Cinnamon',
    LegalCopyright: 'Copyright © 2026 Cinnamon Notes',
    OriginalFilename: 'Cinnamon Notes.exe',
    InternalName: 'Cinnamon Notes',
    FileVersion: '1.1.0',
    ProductVersion: '1.1.0',
  }
);
vi.outputToResourceEntries(res.entries);

res.outputResource(exe);
const newBinary = Buffer.from(exe.generate());
fs.writeFileSync(exePath, newBinary);
console.log(`Patched ${path.basename(exePath)} (${(newBinary.length / 1024 / 1024).toFixed(2)} MB)`);
