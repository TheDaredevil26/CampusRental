import prisma from '../../prisma.js';
import jwt from 'jsonwebtoken';

// Hardcoded authorized college domains whitelist
export const whitelistDomains = ['srmist.edu.in', 'iitb.ac.in', 'bits-pilani.ac.in', 'stanford.edu', 'mit.edu'];

// Helper to extract institution details
export const extractInstitutionDetails = (email) => {
  const parts = email.split('@');
  if (parts.length < 2) return null;
  const domain = parts[1].toLowerCase();

  // Simple validation for college emails
  if (!whitelistDomains.includes(domain)) return null;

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

  const domain = email.split('@')[1]?.toLowerCase();
  if (!whitelistDomains.includes(domain)) {
    throw new Error(`Unauthorized domain: ${domain}. Login is restricted to whitelisted campus domains.`);
  }

  // Upsert user based on personal email
  let user = await prisma.user.findUnique({
    where: { personal_email: email },
    include: { institution: true }
  });

  if (!user) {
    let institution = await prisma.institution.findUnique({
      where: { email_domain: domain }
    });

    if (!institution) {
      const details = extractInstitutionDetails(email);
      institution = await prisma.institution.create({
        data: {
          name: details?.name || (domain.split('.')[0].toUpperCase() + ' Campus'),
          email_domain: domain
        }
      });
    }

    user = await prisma.user.create({
      data: {
        personal_email: email,
        college_email: email,
        name: name,
        avatar_url: avatar_url,
        grad_year: new Date().getFullYear() + 4,
        college_verified: true,
        institution_id: institution.id,
        profile_completed: false // Trigger onboarding redirection
      },
      include: { institution: true }
    });
  }

  return user;
};

// Dev login fallback for demo testing (acting as manual registration bypass)
export const handleDevLogin = async (email, name, gradYear) => {
  const emailRegex = new RegExp(`^[a-zA-Z0-9._%+-]+@(${whitelistDomains.join('|')})$`, 'i');
  if (!emailRegex.test(email)) {
    throw new Error(`Registration restricted: College email must end in one of: ${whitelistDomains.join(', ')}`);
  }

  const domain = email.split('@')[1].toLowerCase();
  let institution = await prisma.institution.findUnique({
    where: { email_domain: domain }
  });

  if (!institution) {
    const details = extractInstitutionDetails(email);
    institution = await prisma.institution.create({
      data: {
        name: details?.name || (domain.split('.')[0].toUpperCase() + ' Campus'),
        email_domain: domain
      }
    });
  }

  let user = await prisma.user.findFirst({
    where: {
      OR: [
        { personal_email: email },
        { college_email: email }
      ]
    },
    include: { institution: true }
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        personal_email: email,
        college_email: email,
        name: name || email.split('@')[0],
        grad_year: parseInt(gradYear) || (new Date().getFullYear() + 2),
        college_verified: true,
        institution_id: institution.id,
        profile_completed: false // Trigger onboarding redirection
      },
      include: { institution: true }
    });
  }

  return user;
};

// Verify college email manually (if they signed up with a personal Gmail first)
export const verifyCollegeEmail = async (userId, collegeEmail) => {
  const details = extractInstitutionDetails(collegeEmail);
  if (!details) {
    throw new Error(`Invalid college email. Allowed domains: ${whitelistDomains.join(', ')}`);
  }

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
