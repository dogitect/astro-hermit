// Only the synthetic preview repository has no stable release in this build.
const request = globalThis.fetch;
const repo = 'https://api.github.com/repos/example/preview';
globalThis.fetch = async (url, options) => {
  if (url === repo) return Response.json({ stargazers_count: 0, forks_count: 5 });
  if (url === repo + '/releases/latest') return new Response(null, { status: 404 });
  return request(url, options);
};
