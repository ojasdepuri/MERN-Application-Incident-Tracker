function errorResponse(status, message) {
  return Response.json(
    { success: false, message },
    { status, headers: { "cache-control": "no-store" } }
  );
}

export default {
  async fetch(request) {
    const configuredOrigin = process.env.API_ORIGIN;
    if (!configuredOrigin) {
      return errorResponse(500, "The API origin is not configured for this deployment.");
    }

    const incomingUrl = new URL(request.url);
    const rewrittenPath = incomingUrl.searchParams.get("__api_path");
    const originalPath = incomingUrl.pathname.startsWith("/api/")
      && incomingUrl.pathname !== "/api/proxy"
      ? incomingUrl.pathname.slice("/api/".length)
      : null;
    const routePath = rewrittenPath || originalPath;
    if (
      !routePath
      || routePath.startsWith("/")
      || routePath.split("/").some((segment) => !segment || segment === "." || segment === "..")
    ) {
      return errorResponse(404, "API route not found.");
    }

    let apiOrigin;
    try {
      apiOrigin = new URL(configuredOrigin);
    } catch {
      return errorResponse(500, "The configured API origin is invalid.");
    }

    if (
      apiOrigin.protocol !== "https:"
      || apiOrigin.pathname !== "/"
      || apiOrigin.search
      || apiOrigin.hash
      || apiOrigin.username
      || apiOrigin.password
    ) {
      return errorResponse(500, "The configured API origin must be an HTTPS origin without credentials or a path.");
    }

    const encodedRoutePath = routePath.split("/").map(encodeURIComponent).join("/");
    const upstreamUrl = new URL(`/api/${encodedRoutePath}`, apiOrigin.origin);
    for (const [key, value] of incomingUrl.searchParams) {
      if (key !== "__api_path" && key !== "path") {
        upstreamUrl.searchParams.append(key, value);
      }
    }

    const headers = new Headers();
    for (const name of ["accept", "content-type", "cookie", "authorization"]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }

    try {
      const upstream = await fetch(upstreamUrl, {
        method: request.method,
        headers,
        body: ["GET", "HEAD"].includes(request.method)
          ? undefined
          : await request.arrayBuffer(),
        redirect: "manual",
        cache: "no-store",
      });
      const responseHeaders = new Headers({ "cache-control": "no-store" });
      const contentType = upstream.headers.get("content-type");
      if (contentType) responseHeaders.set("content-type", contentType);

      const setCookies = upstream.headers.getSetCookie?.() ?? [
        upstream.headers.get("set-cookie"),
      ].filter(Boolean);
      for (const cookie of setCookies) responseHeaders.append("set-cookie", cookie);

      const responseBody = [204, 304].includes(upstream.status) || request.method === "HEAD"
        ? null
        : await upstream.arrayBuffer();
      return new Response(responseBody, {
        status: upstream.status,
        headers: responseHeaders,
      });
    } catch (error) {
      console.error("Incident Tracker API proxy request failed:", error);
      return errorResponse(502, "The API is temporarily unavailable. Please try again.");
    }
  },
};
