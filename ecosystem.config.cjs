const path = require('path');

module.exports = {
  apps: [
    {
      name: 'sparkify',
      cwd: __dirname,
      script: path.join(__dirname, 'node_modules/vite/bin/vite.js'),
      args: 'preview --host 0.0.0.0 --port 4173',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 4173,
      },
    },
  ],
};
