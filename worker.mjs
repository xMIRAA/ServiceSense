// Starts the backend on Cloudflare. On your own computer, use "npm run dev" instead.
import { httpServerHandler } from 'cloudflare:node';
import db from './backend/db.js';
import app from './backend/server.js';

app.listen(8080);
const server = httpServerHandler({ port: 8080 });

export default {
  fetch(request, env, ctx) {
    // Hyperdrive is Cloudflare's link to our database. Its address can only be read during a request.
    process.env.DATABASE_URL = env.HYPERDRIVE.connectionString;
    return db.runVisit(() => server.fetch(request, env, ctx));
  },
};
