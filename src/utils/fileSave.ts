export interface SaveFilePickerHandle {
  name: string;
  createWritable: () => Promise<{
    write: (data: Blob | string) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

interface SavePickerOptions {
  suggestedName: string;
  types: Array<{
    description: string;
    accept: Record<string, string[]>;
  }>;
}

declare global {
  interface Window {
    showSaveFilePicker?: (
      options?: SavePickerOptions
    ) => Promise<SaveFilePickerHandle>;
  }
}

export function supportsSaveFilePicker(): boolean {
  return typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function';
}

export async function pickSaveLocation(
  suggestedName: string,
  description: string,
  mimeType: string,
  extensions: string[]
): Promise<SaveFilePickerHandle | null> {
  if (!window.showSaveFilePicker) return null;
  return await window.showSaveFilePicker({
    suggestedName,
    types: [
      {
        description,
        accept: { [mimeType]: extensions },
      },
    ],
  });
}

export async function writeBlobToHandle(
  handle: SaveFilePickerHandle,
  data: Blob | string
): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(data);
  await writable.close();
}

export function triggerFallbackDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
