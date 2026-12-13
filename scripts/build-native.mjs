import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
if (process.platform !== 'darwin') {
  // The receiver is a macOS executable (swiftc for Apple targets, lipo, codesign).
  // The verify chain passes --if-macos so the plugin checks still run elsewhere;
  // a direct build, as for a release, keeps failing off macOS.
  if (process.argv.includes('--if-macos')) {
    console.log(`NOT VERIFIED on ${process.platform}: the native receiver build needs macOS and Xcode Command Line Tools. Run npm run verify on a Mac before a release that changes native/.`);
    process.exit(0);
  }
  throw new Error('A full release requires macOS and Xcode Command Line Tools to build the native receiver.');
}
const out = 'outputs/obsidian-outlook-drop';
mkdirSync(out, { recursive: true });
for (const arch of ['arm64', 'x86_64']) {
  execFileSync('swiftc', ['-O', '-target', `${arch}-apple-macosx13.0`, 'native/outlook-file-promises.swift', '-o', `${out}/receiver-${arch}`], { stdio: 'inherit' });
}
execFileSync('lipo', ['-create', `${out}/receiver-arm64`, `${out}/receiver-x86_64`, '-output', `${out}/outlook-file-promises`], { stdio: 'inherit' });
execFileSync('codesign', ['--force', '--sign', '-', `${out}/outlook-file-promises`], { stdio: 'inherit' });
for (const arch of ['arm64', 'x86_64']) rmSync(`${out}/receiver-${arch}`);
