interface Env {
  API_ORIGIN: string;
}

interface PagesFunctionContext {
  request: Request;
  env: Env;
}

export async function onRequest({ request, env }: PagesFunctionContext) {
  if (!env.API_ORIGIN) {
    return new Response("API_ORIGIN is not configured.", { status: 503 });
  }

  const incoming = new URL(request.url);
  const upstreamUrl = new URL(
    `${incoming.pathname}${incoming.search}`,
    env.API_ORIGIN,
  );
  const headers = new Headers(request.headers);
  headers.delete("host");

  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: "manual",
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }

  return fetch(new Request(upstreamUrl.toString(), init));
}
