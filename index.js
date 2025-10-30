// Using Cloud Functions (2nd gen) for Node.js 22 support
const {onRequest} = require("firebase-functions/v2/https");
const app2 = require('./lyrics-bot/appRoutes');

exports.app2 = onRequest({ region: 'us-east1' }, app2);
