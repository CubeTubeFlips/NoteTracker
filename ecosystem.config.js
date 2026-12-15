module.exports = {
    apps: [{
        name: "notetrack",
        script: "index.js",
        cwd: __dirname,
        instances: 1,
        exec_mode: "fork",
        autorestart: true,
        watch: false,
        env_production: {
            NODE_ENV: "production"
        }
    }]
};
