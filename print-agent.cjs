const express = require('express');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const cp = require('child_process');

const app = express();
const PORT = 9100;

// Enable CORS and JSON parsing
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json({ limit: '10mb' }));

// Health/Status check endpoint
app.get('/status', (req, res) => {
  console.log('[PrintAgent] Status request received.');
  res.status(200).json({ status: 'ok', platform: process.platform });
});

// Print endpoint
app.post('/print', (req, res) => {
  const { data, printerName } = req.body;

  if (!data) {
    console.error('[PrintAgent] Missing print data.');
    return res.status(400).json({ error: 'Missing print data' });
  }

  console.log(`[PrintAgent] Print request received. Printer: ${printerName || 'Default'}`);

  // Create a unique temporary file path for the binary data
  const tempFileName = `print_job_${crypto.randomUUID()}.bin`;
  const tempFilePath = path.join(os.tmpdir(), tempFileName);

  try {
    // Decode base64 to binary buffer
    const buffer = Buffer.from(data, 'base64');
    fs.writeFileSync(tempFilePath, buffer);

    // Call PowerShell script to print raw bytes
    const scriptPath = path.join(__dirname, 'print-agent.ps1');
    const args = [
      '-NoProfile',
      '-ExecutionPolicy', 'Bypass',
      '-File', scriptPath,
      '-PrinterName', printerName || '',
      '-FilePath', tempFilePath
    ];

    console.log(`[PrintAgent] Launching PowerShell raw print for job...`);
    const child = cp.spawn('powershell.exe', args);

    let stdoutData = '';
    let stderrData = '';

    child.stdout.on('data', (chunk) => {
      stdoutData += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderrData += chunk.toString();
    });

    child.on('close', (code) => {
      // Clean up the temp file
      try {
        if (fs.existsSync(tempFilePath)) {
          fs.unlinkSync(tempFilePath);
        }
      } catch (err) {
        console.error('[PrintAgent] Failed to clean up temp file:', err);
      }

      if (code === 0) {
        console.log(`[PrintAgent] Print successful: ${stdoutData.trim()}`);
        res.status(200).json({ success: true, message: stdoutData.trim() });
      } else {
        console.error(`[PrintAgent] PowerShell process exited with code ${code}. Error: ${stderrData.trim()}`);
        res.status(500).json({ error: `Printing failed`, details: stderrData.trim() });
      }
    });

  } catch (err) {
    // Clean up temp file in case of exception before spawn
    try {
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
    } catch (_) {}

    console.error('[PrintAgent] Unexpected error during print handling:', err);
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  }
});

// Fallback error handler
app.use((err, req, res, next) => {
  console.error('[PrintAgent] Unhandled error:', err);
  res.status(500).json({ error: 'Server error', details: err.message });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`==================================================`);
  console.log(`  DineMitras Local Print Agent Running on Windows `);
  console.log(`  Listening on: http://localhost:${PORT}          `);
  console.log(`  Endpoints:                                      `);
  console.log(`    - GET  /status                                `);
  console.log(`    - POST /print                                 `);
  console.log(`==================================================`);
});
