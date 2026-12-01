import * as authService from './auth.service.js';
import prisma from '../../prisma.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
};

export const getMe = async (req, res, next) => {
  try {
    res.status(200).json({ user: req.user });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    res.clearCookie('token');
    res.status(200).json({ message: 'Logged out successfully.' });
  } catch (error) {
    next(error);
  }
};

export const verifyCollege = async (req, res, next) => {
  try {
    const { collegeEmail } = req.body;
    if (!collegeEmail) {
      return res.status(400).json({ error: 'College email is required.' });
    }

    const updatedUser = await authService.verifyCollegeEmail(req.user.id, collegeEmail);
    res.status(200).json({ 
      message: 'College email verified successfully.',
      user: updatedUser
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const devLogin = async (req, res, next) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ error: 'Dev login is disabled in production.' });
    }
    const { email, name, gradYear } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required for dev login.' });
    }

    const user = await authService.handleDevLogin(email, name, gradYear);
    const token = authService.generateToken(user);

    res.cookie('token', token, COOKIE_OPTIONS);
    res.status(200).json({
      message: 'Logged in via development mode.',
      user,
      token
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const googleCallback = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/login?error=OAuthFailed`);
    }

    const token = authService.generateToken(req.user);
    res.cookie('token', token, COOKIE_OPTIONS);

    res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/dashboard`);
  } catch (error) {
    next(error);
  }
};

export const getUserProfile = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        name: true,
        avatar_url: true,
        lender_score: true,
        taker_score: true,
        created_at: true,
        college_verified: true,
        institution_id: true,
        institution: {
          select: { name: true }
        }
      }
    });

    // Enforce strict campus tenant boundary
    if (!user || user.institution_id !== req.user.institution_id) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

// Onboarding page complete logic
export const completeOnboarding = async (req, res, next) => {
  try {
    const { name, gradYear, institutionId } = req.body;
    if (!name || !gradYear) {
      return res.status(400).json({ error: 'Name and graduation year are required.' });
    }

    // Enforce domain-scoped institution binding: never trust an arbitrary institutionId from the client
    let resolvedInstitutionId = req.user.institution_id;

    if (resolvedInstitutionId) {
      if (institutionId && institutionId !== resolvedInstitutionId) {
        return res.status(403).json({ error: 'Cannot select an institution outside your verified email domain.' });
      }
    } else {
      const emailToCheck = req.user.college_email || req.user.personal_email;
      const details = authService.extractInstitutionDetails(emailToCheck);
      if (!details) {
        return res.status(403).json({ error: 'Your email domain is not authorized for campus onboarding.' });
      }
      const institution = await prisma.institution.findUnique({
        where: { email_domain: details.domain }
      });
      if (!institution) {
        return res.status(404).json({ error: 'Institution for your email domain not found.' });
      }
      resolvedInstitutionId = institution.id;
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name,
        grad_year: parseInt(gradYear),
        institution_id: resolvedInstitutionId,
        profile_completed: true
      },
      include: { institution: true }
    });

    res.status(200).json({
      message: 'Onboarding data saved successfully.',
      user: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

// Fetch available institutions list
export const getInstitutions = async (req, res, next) => {
  try {
    const institutions = await prisma.institution.findMany({
      orderBy: { name: 'asc' }
    });
    res.status(200).json({ institutions });
  } catch (error) {
    next(error);
  }
};
