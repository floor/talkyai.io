// PM2 — talkyai.io local site. No public deploy; viewing is through an ssh tunnel.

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
