
// Utility to interface with global diff_match_patch library

export const createPatch = (original: string, modified: string): string => {
  if (typeof (window as any).diff_match_patch === 'undefined') {
    console.warn('diff_match_patch not loaded, falling back to full text');
    return modified;
  }
  const dmp = new (window as any).diff_match_patch();
  const patches = dmp.patch_make(original, modified);
  return dmp.patch_toText(patches);
};

export const applyPatch = (original: string, patchText: string): string => {
  if (typeof (window as any).diff_match_patch === 'undefined') {
    return patchText; // Assume it's full text if lib missing
  }
  const dmp = new (window as any).diff_match_patch();
  try {
    const patches = dmp.patch_fromText(patchText);
    const [result] = dmp.patch_apply(patches, original);
    return result;
  } catch (e) {
    console.error('Failed to apply patch', e);
    return original;
  }
};
