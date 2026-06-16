import { assertPremiumFeature } from '../services/premiumService.js';

export function requirePremium(featureLabel = 'This feature') {
  return async (req, res, next) => {
    try {
      await assertPremiumFeature(req.userId, featureLabel);
      next();
    } catch (e) {
      res.status(e.status || 403).json({
        error: e.message,
        code: e.code || 'PREMIUM_REQUIRED',
      });
    }
  };
}
