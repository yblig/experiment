// Issues short-lived tokens so the app uploads dub videos and thumbnails straight to Blob storage.
import { handleUpload } from '@vercel/blob/client';
import { json, options } from './_cors.js';

export const OPTIONS = options;

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad json' }, 400); }
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!/^(videos|thumbs)\/[a-z0-9-]+\.(webm|mp4|jpg)$/.test(pathname)) throw new Error('bad path');
        const isThumb = pathname.startsWith('thumbs/');
        return {
          allowedContentTypes: isThumb ? ['image/jpeg'] : ['video/webm', 'video/mp4'],
          maximumSizeInBytes: isThumb ? 300 * 1024 : 60 * 1024 * 1024,
          addRandomSuffix: true
        };
      },
      onUploadCompleted: async () => {}
    });
    return json(result);
  } catch (e) {
    return json({ error: String(e.message || e) }, 400);
  }
}
