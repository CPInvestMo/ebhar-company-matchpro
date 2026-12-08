module.exports = {
  apps: [
    {
      name: "matchpro-preview",
      script: "node_modules/wrangler/bin/wrangler.js",
      args: "pages dev dist/preview --ip 0.0.0.0 --port 3000",
      watch: false,
    },
  ],
};
