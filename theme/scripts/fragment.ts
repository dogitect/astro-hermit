export function fragmentId(hash: string) {
  const fragment = hash.slice(1);
  try {
    return decodeURIComponent(fragment);
  } catch (error) {
    if (error instanceof URIError) return fragment;
    throw error;
  }
}
