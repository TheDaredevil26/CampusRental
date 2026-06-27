import prisma from '../../prisma.js';
import jwt from 'jsonwebtoken';

// Helper to extract institution details
export const extractInstitutionDetails = (email) => {
  const parts = email.split('@');
  if (parts.length < 2) return null;
  const domain = parts[1].toLowerCase();

  // Simple validation for college emails
  const isCollege = domain.endsWith('.edu') || domain.endsWith('.ac.in') || domain.endsWith('.edu.co') || domain.includes('.edu.');
  if (!isCollege) return null;

  // Derive institution name from domain (e.g. iitb.ac.in -> Iitb)
  const mainPart = domain.split('.')[0];
  const name = mainPart.charAt(0).toUpperCase() + mainPart.slice(1).replace('-', ' ') + ' Campus';
  
  return { domain, name };
};

// Generate JWT token
export const generateToken = (user) => {
  return jwt.sign(
    { userId: user.id, email: user.personal_email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Google Auth handler
export const handleGoogleAuth = async (googleProfile) => {
  const email = googleProfile.emails[0].value;
  const name = googleProfile.displayName || googleProfile.name?.givenName || 'Google User';
  const avatar_url = googleProfile.photos?.[0]?.value || null;

  // Upsert user based on personal email
  let user = await prisma.user.findUnique({
    where: { personal_email: email },
    include: { institution: true }
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        personal_email: email,
        name: name,
        avatar_url: avatar_url,
        grad_year: new Date().getFullYear() + 4, // Default to 4 years from now
        college_verified: false
      },
      include: { institution: true }
    });
  }

  return user;
};

// Dev login fallback for demo testing
export const handleDevLogin = async (email, name, gradYear) => {
  let user = await prisma.user.findUnique({
    where: { personal_email: email },
    include: { institution: true }
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        personal_email: email,
        name: name || email.split('@')[0],
        grad_year: parseInt(gradYear) || (new Date().getFullYear() + 2),
        college_verified: false
      },
      include: { institution: true }
    });
  }

  return user;
};

// Verify college email
export const verifyCollegeEmail = async (userId, collegeEmail) => {
  const details = extractInstitutionDetails(collegeEmail);
  if (!details) {
    throw new Error('Invalid college email domain. Must be a valid .edu or campus email.');
  }

  // 1. Find or create the institution
  let institution = await prisma.institution.findUnique({
    where: { email_domain: details.domain }
  });

  if (!institution) {
    institution = await prisma.institution.create({
      data: {
        name: details.name,
        email_domain: details.domain
      }
    });
  }

  // 2. Link user to institution
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      college_email: collegeEmail,
      institution_id: institution.id,
      college_verified: true
    },
    include: { institution: true }
  });

  return updatedUser;
};
