module.exports = {
  apps: [
    {
      name: "matchpro-source-scans",
      cwd: "/home/user/webapp",
      script: "automation/scan.py",
      interpreter: "python3",
      args: "--preview",
      autorestart: false,
      cron_restart: "*/30 * * * *",
      watch: false,
    },
  ],
};
