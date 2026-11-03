import { useState, type ChangeEvent } from 'react';

// Phone photos run to many megabytes: over the upload limit, and slow for every visitor. Anything the browser can't decode goes up as is.
async function shrinkImage(file: File, size = 1600) {
    try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
        let blob = await encode('image/webp');
        // Safari can't write WebP and hands back a huge PNG instead. Only a PNG upload may have transparency to keep.
        if (blob?.type !== 'image/webp') blob = await encode(file.type === 'image/png' ? 'image/png' : 'image/jpeg');
        return blob && blob.size < file.size ? new File([blob], file.name, { type: blob.type }) : file;
    } catch {
        return file;
    }
}

// For a file input's onChange. `shrinking` stays true until the smaller file is handed over, so the save button can wait for it.
export function useImagePick() {
    const [busy, setBusy] = useState(0);
    const pick = (apply: (file: File | null) => void, size?: number) => async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        setBusy((n) => n + 1);
        apply(file ? await shrinkImage(file, size) : null);
        setBusy((n) => n - 1);
    };
    return { shrinking: busy > 0, pick };
}
