import { NextRequest, NextResponse } from 'next/server';
import { storageProvider } from '@/lib/storage';
import { getSessionUser } from '@/lib/auth/better-auth';
import { parseBuffer } from 'music-metadata';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB limit
const VIDEO_TYPES: Record<string, string> = {
  'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov',
};

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized. Please login to upload files.' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const requestedPrefix = (formData.get('prefix') as string) || 'listing';
    const prefix = `${user.id}/${requestedPrefix.replace(/[^a-zA-Z0-9_-]/g, '')}`;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No upload file provided.' }, { status: 400 });
    }

    const videoType = Object.keys(VIDEO_TYPES).find((type) => file.type.startsWith(type));
    if (videoType) {
      if (file.size > 200 * 1024 * 1024) {
        return NextResponse.json({ success: false, error: 'Product video must be smaller than 200MB.' }, { status: 400 });
      }
      const videoBuffer = Buffer.from(await file.arrayBuffer());
      let duration: number;
      try { duration = (await parseBuffer(videoBuffer, videoType, { duration: true })).format.duration || 0; }
      catch { return NextResponse.json({ success: false, error: 'This video could not be checked. Try an MP4, WebM, or MOV file.' }, { status: 400 }); }
      if (!duration || duration > 10.1) return NextResponse.json({ success: false, error: 'Product videos must be 10 seconds or shorter. Select the video again to trim it automatically.' }, { status: 400 });
      const url = await storageProvider.uploadVideo(videoBuffer, file.name || `product${VIDEO_TYPES[videoType]}`, videoType, prefix);
      return NextResponse.json({ success: true, url, mediaType: 'video' });
    }

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      return NextResponse.json({ success: false, error: 'Only PNG, JPEG, and WebP images are allowed.' }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: 'Invalid file format. Allowed formats: JPEG, PNG, WEBP, GIF.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ success: false, error: 'File size exceeds maximum 10MB threshold.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Process image through Sharp WebP optimization pipeline
    const processed = await storageProvider.uploadImage(buffer, file.name, prefix);

    return NextResponse.json({
      success: true,
      url: processed.url,
      thumbnailUrl: processed.thumbnailUrl,
      width: processed.width,
      height: processed.height,
      size: processed.size,
    });
  } catch (error) {
    console.error('Image Upload Handler Error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Server file processing failed.' },
      { status: 500 }
    );
  }
}
