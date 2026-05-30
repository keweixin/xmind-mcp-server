const archiver = require('archiver');
const fs = require('fs');
const path = require('path');
const os = require('os');

function packageXmind(contentJson, outputPath, attachments) {
  return new Promise((resolve, reject) => {
    if (!outputPath) {
      const title = contentJson[0]?.rootTopic?.title || 'MindMap';
      const sanitized = title.replace(/[<>:"/\\|?*]/g, '_').substring(0, 50);
      const desktop = path.join(os.homedir(), 'Desktop');
      outputPath = path.join(desktop, `${sanitized}.xmind`);
    }

    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const tmpPath = outputPath + '.tmp';
    const output = fs.createWriteStream(tmpPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => {
      fs.renameSync(tmpPath, outputPath);
      resolve(outputPath);
    });

    archive.on('error', (err) => {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      reject(err);
    });

    archive.pipe(output);

    archive.append(JSON.stringify(contentJson, null, 2), { name: 'content.json' });

    const metadata = {
      creator: { name: 'xmind-mcp-server', version: '2.0.0' },
      created: new Date().toISOString()
    };
    archive.append(JSON.stringify(metadata, null, 2), { name: 'metadata.json' });

    const manifestEntries = {
      'content.json': {},
      'metadata.json': {}
    };

    if (attachments) {
      for (const att of attachments) {
        if (fs.existsSync(att.filePath)) {
          archive.file(att.filePath, { name: att.archivePath });
          manifestEntries[att.archivePath] = {};
        }
      }
    }

    const manifest = { 'file-entries': manifestEntries };
    archive.append(JSON.stringify(manifest, null, 2), { name: 'manifest.json' });

    archive.finalize();
  });
}

module.exports = { packageXmind };
