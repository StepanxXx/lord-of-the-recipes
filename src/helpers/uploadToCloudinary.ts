import { v2 as cloudinary, type UploadApiOptions } from 'cloudinary';
import HttpError from './HttpError.js';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export interface ImageUploadOptions {
  folder: string;
  prefix: string;
  transformation: UploadApiOptions['transformation'];
}

const AVATAR_UPLOAD: ImageUploadOptions = {
  folder: 'foodies/avatars',
  prefix: 'avatar',
  transformation: [
    { width: 250, height: 250, crop: 'fill', gravity: 'face' },
    { quality: 'auto', fetch_format: 'auto' },
  ],
};

export const RECIPE_IMAGE_UPLOAD: ImageUploadOptions = {
  folder: 'foodies/recipes',
  prefix: 'recipe',
  transformation: [
    { width: 1200, height: 1200, crop: 'limit' },
    { quality: 'auto', fetch_format: 'auto' },
  ],
};

export const uploadToCloudinary = async (
  filePath: string,
  userId: string,
  { folder, prefix, transformation }: ImageUploadOptions = AVATAR_UPLOAD,
): Promise<string> => {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      public_id: `${prefix}_${userId}_${Date.now()}`,
      transformation,
    });
    return result.secure_url;
  } catch {
    throw new HttpError(502, 'Image upload failed');
  }
};

export const deleteFromCloudinary = async (imageUrl?: string | null): Promise<void> => {
  if (!imageUrl || !imageUrl.includes('res.cloudinary.com')) {
    return;
  }

  const match = imageUrl.match(/\/upload\/(?:v\d+\/)?(.+?)\.[a-zA-Z0-9]+(?:[?#].*)?$/);
  const publicId = match?.[1];
  if (!publicId) return;

  await cloudinary.uploader.destroy(publicId).catch(() => {});
};
