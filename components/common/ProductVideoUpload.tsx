'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Video, X } from 'lucide-react';
import { readApiResponse } from '@/lib/api-client';

const MAX_SECONDS = 10;

function capturePoster(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.playsInline = true;
    video.src = objectUrl;
    const cleanup = () => URL.revokeObjectURL(objectUrl);
    video.onerror = () => { cleanup(); reject(new Error('Could not create a cover image from this video.')) };
    video.onloadeddata = () => {
      video.currentTime = Math.min(0.2, Math.max(0, video.duration / 2));
    };
    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (!context || !canvas.width || !canvas.height) {
        cleanup();
        reject(new Error('Could not create a cover image from this video.'));
        return;
      }
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        cleanup();
        if (!blob) return reject(new Error('Could not create a cover image from this video.'));
        resolve(new File([blob], 'product-video-cover.webp', { type: 'image/webp', lastModified: Date.now() }));
      }, 'image/webp', 0.88);
    };
  });
}

function capturePosterFromUrl(url: string): Promise<File> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'auto';
    video.playsInline = true;
    video.src = url;
    video.onerror = () => reject(new Error('Could not read the uploaded video to create its cover image.'));
    video.onloadeddata = () => { video.currentTime = Math.min(0.2, Math.max(0, video.duration / 2)); };
    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (!context || !canvas.width || !canvas.height) return reject(new Error('Could not create a cover image from this video.'));
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (!blob) return reject(new Error('Could not create a cover image from this video.'));
        resolve(new File([blob], 'product-video-cover.webp', { type: 'image/webp', lastModified: Date.now() }));
      }, 'image/webp', 0.88);
    };
  });
}

function trimVideo(file: File, duration: number): Promise<File> {
  return new Promise((resolve, reject) => {
    const sourceUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.src = sourceUrl;
    video.onloadedmetadata = async () => {
      try {
        if (duration <= MAX_SECONDS) return resolve(file);
        const capture = (video as HTMLVideoElement & { captureStream?: () => MediaStream; mozCaptureStream?: () => MediaStream });
        const stream = capture.captureStream?.() || capture.mozCaptureStream?.();
        if (!stream || typeof MediaRecorder === 'undefined') throw new Error('Automatic trimming is not supported in this browser. Please choose a video that is 10 seconds or shorter.');
        const mimeType = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((type) => MediaRecorder.isTypeSupported(type));
        if (!mimeType) throw new Error('This browser cannot trim the selected video. Please choose a video that is 10 seconds or shorter.');
        const recorder = new MediaRecorder(stream, { mimeType });
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
        recorder.onerror = () => { URL.revokeObjectURL(sourceUrl); reject(new Error('Could not trim this video. Please try another file.')); };
        recorder.onstop = () => {
          URL.revokeObjectURL(sourceUrl);
          stream.getTracks().forEach((track) => track.stop());
          const blob = new Blob(chunks, { type: mimeType });
          if (!blob.size) return reject(new Error('Could not trim this video. Please try another file.'));
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.webm'), { type: mimeType, lastModified: Date.now() }));
        };
        video.currentTime = 0;
        await video.play();
        recorder.start();
        window.setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
          video.pause();
        }, MAX_SECONDS * 1000);
      } catch (error) {
        URL.revokeObjectURL(sourceUrl);
        reject(error);
      }
    };
    video.onerror = () => { URL.revokeObjectURL(sourceUrl); reject(new Error('Could not read this video file.')); };
  });
}

export default function ProductVideoUpload({ value, onChange, createPoster = false }: { value: string | null; onChange: (url: string | null, posterUrl: string | null) => void; createPoster?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!value || !createPoster) return;
    let cancelled = false;
    setBusy(true);
    setError('');
    void (async () => {
      try {
        const poster = await capturePosterFromUrl(value);
        const body = new FormData();
        body.append('file', poster);
        body.append('prefix', 'product-video-cover');
        const response = await fetch('/api/v1/upload', { method: 'POST', body });
        const data = await readApiResponse<{ success?: boolean; url?: string; error?: string }>(response);
        if (!response.ok || !data.success || !data.url) throw new Error(data.error || 'Could not save the video cover image.');
        if (!cancelled) onChangeRef.current(value, data.url);
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not create the video cover image.');
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => { cancelled = true; };
  }, [createPoster, value]);

  const upload = async (file?: File) => {
    if (!file) return;
    setError('');
    if (!file.type.startsWith('video/')) return setError('Choose a video file.');
    setBusy(true);
    try {
      const objectUrl = URL.createObjectURL(file);
      const metadata = document.createElement('video');
      metadata.preload = 'metadata';
      metadata.src = objectUrl;
      const duration = await new Promise<number>((resolve, reject) => {
        metadata.onloadedmetadata = () => { URL.revokeObjectURL(objectUrl); resolve(metadata.duration); };
        metadata.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Could not read this video file.')); };
      });
      const clippedFile = duration > MAX_SECONDS ? await trimVideo(file, duration) : file;
      let posterUrl: string | null = null;
      if (createPoster) {
        const poster = await capturePoster(clippedFile);
        const posterBody = new FormData();
        posterBody.append('file', poster);
        posterBody.append('prefix', 'product-video-cover');
        const posterResponse = await fetch('/api/v1/upload', { method: 'POST', body: posterBody });
        const posterData = await readApiResponse<{ success?: boolean; url?: string; error?: string }>(posterResponse);
        if (!posterResponse.ok || !posterData.success || !posterData.url) throw new Error(posterData.error || 'Could not save the video cover image.');
        posterUrl = posterData.url;
      }
      const body = new FormData();
      body.append('file', clippedFile);
      body.append('prefix', 'product-video');
      const response = await fetch('/api/v1/upload', { method: 'POST', body });
      const data = await readApiResponse<{ success?: boolean; url?: string; error?: string }>(response);
      if (!response.ok || !data.success || !data.url) throw new Error(data.error || 'Video upload failed.');
      onChange(data.url, posterUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Video upload failed.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return <div className="space-y-2 sm:col-span-2">
    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">Product video (optional, max 10 seconds)</label>
    <p className="text-[11px] text-slate-500">Longer videos are automatically trimmed to the first 10 seconds.</p>
    {value ? <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
      <span className="flex items-center gap-2 text-xs font-medium text-emerald-700"><Video className="h-4 w-4" /> Product video uploaded</span>
      <button type="button" onClick={() => onChange(null, null)} aria-label="Remove video" className="rounded-full p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><X className="h-4 w-4" /></button>
    </div> : <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-sky-300 bg-sky-50/50 px-4 py-5 text-sm font-semibold text-slate-700 hover:bg-sky-50 disabled:opacity-60">
      {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> {createPoster ? 'Creating cover and uploading…' : 'Trimming and uploading…'}</> : <><Video className="h-4 w-4 text-sea" /> Choose product video</>}
    </button>}
    <input ref={inputRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={(event) => void upload(event.target.files?.[0])} />
    {error && <p className="text-xs text-rose-700">{error}</p>}
  </div>;
}
