// Vite's static files stay on the asset fast path. Only local MP4s enter this Worker.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/media/") || !url.pathname.endsWith(".mp4")) {
      return env.ASSETS.fetch(request);
    }
    const range = request.headers.get("Range");
    const match = range?.match(/^bytes=(\d*)-(\d*)$/i);
    if (request.method !== "GET" || !match || (!match[1] && !match[2])) {
      return env.ASSETS.fetch(request);
    }

    // Ask for the underlying full asset, not a range response from static assets.
    const asset = await env.ASSETS.fetch(new Request(url, { method: "GET" }));
    if (asset.status !== 200) return asset;
    const ifRange = request.headers.get("If-Range");
    if (ifRange && (ifRange.startsWith("W/") || ifRange !== asset.headers.get("ETag"))) {
      return asset;
    }
    const length = Number(asset.headers.get("Content-Length"));
    const buffer = Number.isSafeInteger(length) && length > 0 && asset.body
      ? null
      : await asset.arrayBuffer();
    const size = buffer?.byteLength ?? length;
    const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
    if (start >= size || end < start) {
      if (!buffer) await asset.body.cancel();
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${size}`, "Accept-Ranges": "bytes" },
      });
    }

    const headers = new Headers(asset.headers);
    headers.delete("Content-Encoding");
    headers.set("Content-Type", "video/mp4");
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    headers.set("Accept-Ranges", "bytes");
    let body = buffer
      ? new Uint8Array(buffer, start, end - start + 1)
      : streamRange(asset.body, start, end + 1);
    // Workerd only preserves Content-Length for fixed-length bodies.
    if (!buffer && typeof FixedLengthStream !== "undefined") {
      const fixed = new FixedLengthStream(end - start + 1);
      void body.pipeTo(fixed.writable).catch(() => {});
      body = fixed.readable;
    }
    return new Response(body, { status: 206, headers });
  },
};

function streamRange(source, start, stop) {
  const reader = source.getReader();
  let offset = 0;
  return new ReadableStream({
    async pull(controller) {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) {
          if (offset < stop) controller.error(new Error("Video asset ended before its declared length"));
          else controller.close();
          return;
        }
        const localStart = Math.max(0, start - offset);
        const localStop = Math.min(value.byteLength, stop - offset);
        offset += value.byteLength;
        if (localStop > localStart) controller.enqueue(value.subarray(localStart, localStop));
        if (offset >= stop) {
          controller.close();
          await reader.cancel();
        }
        if (localStop > localStart || offset >= stop) return;
      }
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
}
