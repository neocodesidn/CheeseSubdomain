# Architecture

`src/index.js` bootstraps the database and Discord client. Events route interactions to command handlers; services coordinate domain and claim operations; database and Cloudflare modules isolate infrastructure. UI panels contain Components V2 rendering. Pure quota and DNS validation live in `src/domain`.

This refactor preserves MVP behavior and database schema. Existing limitations remain; no live integration verification was performed.

```sh
npm install
npm run register
npm test
npm start
```
