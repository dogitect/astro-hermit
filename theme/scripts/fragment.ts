export function fragmentId(hash: string) {
  const fragment = hash.slice(1);
  try {
    return decodeURIComponent(fragment);
  } catch (error) {
    if (error instanceof URIError) return fragment;
    throw error;
  }
}

// Only check this on initial render. Later hash changes are explicit jumps,
// even if this document was originally loaded by refreshing a bookmark.
export function restoringPosition() {
  const [navigation] = performance.getEntriesByType('navigation');
  return (
    history.scrollRestoration === 'auto' &&
    navigation !== undefined &&
    'type' in navigation &&
    (navigation.type === 'reload' || navigation.type === 'back_forward')
  );
}
