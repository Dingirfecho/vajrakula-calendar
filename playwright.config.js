import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests/browser',timeout:60000,workers:1,use:{baseURL:'http://127.0.0.1:4174',headless:true,launchOptions:{args:['--enable-unsafe-swiftshader']}},webServer:{command:'npm run dev',url:'http://127.0.0.1:4174',reuseExistingServer:!process.env.CI,timeout:120000}});
