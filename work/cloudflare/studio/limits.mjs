// Keep the complete snapshot in the existing row, with headroom for its
// metadata. Both the browser and CI send the same multipart document.
export const previewBytes=1900000;
export const partBytes=850000;
export const bundleBudget=previewBytes-2000;
