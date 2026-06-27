export const ensureProfileCompleted = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  if (!req.user.profile_completed) {
    return res.status(403).json({ error: 'ONBOARDING_INCOMPLETE' });
  }

  next();
};
