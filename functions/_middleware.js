const backendPrefixes = ["/api/", "/hubs/"];

export async function onRequest({ request, env, next }) {
  const incoming = new URL(request.url);

  if (!backendPrefixes.some((prefix) => incoming.pathname.startsWith(prefix))) {
    return next();
  }

  const backend = URL.parse(env.BACKEND_ORIGIN ?? "");
  if (
    !backend ||
    backend.protocol !== "https:" ||
    backend.username ||
    backend.password
  ) {
    return new Response("The backend URL is not configured.", { status: 503 });
  }

  const upstream = new URL(backend.origin);
  upstream.pathname = incoming.pathname;
  upstream.search = incoming.search;

  const headers = new Headers(request.headers);
  headers.delete("Host");

  return fetch(new Request(upstream, request), {
    headers,
    redirect: "manual",
    cache: "no-store",
  });
}
