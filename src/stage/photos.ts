// The small photos of this chapter, as they come from the server. A stage turns them into round paper medals.
/** Name of the photo, and its address with the whole picture in it */
export const photos = new Map<string, string>();
export function forgetPhotos(): void { photos.clear(); }
