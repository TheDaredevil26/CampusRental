import { createClient } from '@supabase/supabase-js';
import multer from 'multer';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_KEY || '';
const supabaseBucket = process.env.SUPABASE_BUCKET || 'campus-rentals';

// Initialize Supabase only if credentials exist
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // limit 5MB
  }
});

export const uploadToSupabase = async (file) => {
  if (!supabase) {
    console.warn('Supabase credentials not configured in .env. Falling back to placeholder mockup image.');
    return `https://images.unsplash.com/photo-1595231712426-63e4da2267f7?auto=format&fit=crop&w=600&q=80`;
  }

  const fileExt = file.originalname.split('.').pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
  const filePath = `listings/${fileName}`;

  const { data, error } = await supabase.storage
    .from(supabaseBucket)
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: true
    });

  if (error) {
    console.error('Supabase upload error:', error);
    throw new Error(`Failed to upload to Supabase: ${error.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from(supabaseBucket)
    .getPublicUrl(filePath);

  return publicUrlData.publicUrl;
};
