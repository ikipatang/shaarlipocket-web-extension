const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const storagePath = path.join(__dirname, '..', 'src', 'storage.js');
const original = fs.readFileSync(storagePath, 'utf8');

const devDefaults = {
  url: 'https://demo.shaarli.org/',
};

let patched = original;
patched = patched.replace(/url: '.*'/, `url: '${devDefaults.url}'`);
fs.writeFileSync(storagePath, patched, 'utf8');

function restore() {
  fs.writeFileSync(storagePath, original, 'utf8');
}

process.on('exit', restore);
process.on('SIGINT', () => process.exit());
process.on('SIGTERM', () => process.exit());

const child = spawn('npx', ['web-ext', 'run'], {
  stdio: 'inherit',
  cwd: path.join(__dirname, '..'),
});

child.on('close', (code) => {
  process.exit(code);
});
