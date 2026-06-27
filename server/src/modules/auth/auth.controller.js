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
    // req.user is set by requireAuth middleware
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

// Dev login fallback for testing
export const devLogin = async (req, res, next) => {
  try {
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
    next(error);
  }
};

// Passport Google OAuth callbacks (standard Express route handlers)
export const googleCallback = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/login?error=OAuthFailed`);
    }

    const token = authService.generateToken(req.user);
    res.cookie('token', token, COOKIE_OPTIONS);

    // Redirect to frontend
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
        grad_year: true,
        college_verified: true,
        lender_score: true,
        taker_score: true,
        created_at: true,
        institution: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

