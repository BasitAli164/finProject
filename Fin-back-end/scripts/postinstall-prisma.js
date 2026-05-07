const fs = require('fs');
const path = require('path');

const pnpmDir = path.join(__dirname, '../node_modules/.pnpm');
const prismaClientTarget = path.join(__dirname, '../node_modules/@prisma/client/.prisma');

function findPrismaSourceDir() {
  const dirs = fs.readdirSync(pnpmDir);
  for (const dir of dirs) {
    if (dir.startsWith('@prisma+client@')) {
      const candidate = path.join(pnpmDir, dir, 'node_modules/.prisma');
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  for (const item of fs.readdirSync(src)) {
    const srcPath = path.join(src, item);
    const destPath = path.join(dest, item);
    if (fs.lstatSync(srcPath).isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

const source = findPrismaSourceDir();
if (!source) {
  console.error('Could not find generated .prisma directory in pnpm store.');
  process.exit(1);
}

copyDir(source, prismaClientTarget);
console.log('Copied .prisma directory to @prisma/client/.prisma'); 