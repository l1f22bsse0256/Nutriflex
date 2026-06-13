import { isMongoConnected } from '../services/mongo.js';

export function requireMongo(_req, res, next) {
  if (!isMongoConnected()) {
    return res.status(503).json({
      error: 'MongoDB not connected. Set MONGODB_URI in backend/.env',
      hint: 'See docs/MONGODB_AUTH.md',
    });
  }
  next();
}
