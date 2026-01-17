import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn('Supabase credentials not configured. Image uploads will not work.');
}

const supabase = supabaseUrl && supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey)
  : null;

const BUCKET_NAME = 'event-covers';

export class StorageService {
  async uploadImage(file: Buffer, fileName: string, contentType: string): Promise<string> {
    if (!supabase) {
      throw new Error('Supabase storage not configured');
    }

    // Generate unique filename
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 15);
    const extension = fileName.split('.').pop() || 'jpg';
    const uniqueFileName = `${timestamp}-${randomStr}.${extension}`;

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(uniqueFileName, file, {
        contentType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Failed to upload image: ${error.message}`);
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(uniqueFileName);

    return urlData.publicUrl;
  }

  async deleteImage(fileName: string): Promise<void> {
    if (!supabase) {
      return;
    }

    await supabase.storage
      .from(BUCKET_NAME)
      .remove([fileName]);
  }
}

export default new StorageService();

