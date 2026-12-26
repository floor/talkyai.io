// PM2 — talkyai.io server.

module.exports = {
  apps: [
    {
      name: "talkyai-io",
      script: "bun",
      args: "server.ts",
      interpreter: "none",
      cwd: __dirname,
      env: {
        PORT: 4800,
      },
      autorestart: true,
    },
  ],
};
