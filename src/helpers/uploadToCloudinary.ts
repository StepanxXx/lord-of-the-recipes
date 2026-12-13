import { v2 as cloudinary } from 'cloudinary';
import fs from 'node:fs/promises';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const uploadToCloudinary = async (filePath: string, userId: string): Promise<string> => {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder: 'foodies/avatars',
      public_id: `avatar_${userId}_${Date.now()}`,
      transformation: [
        { width: 250, height: 250, crop: 'fill', gravity: 'face' },
        { quality: 'auto', fetch_format: 'auto' },
      ],
    });
    return result.secure_url;
  } finally {
    await fs.unlink(filePath).catch(() => {});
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
