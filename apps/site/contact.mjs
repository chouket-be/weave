import http from "node:http";
import https from "node:https";

export async function deliverRequest({ name, email, message }) {
  if (!process.env.WEAVE_CONTACT_URL || !process.env.WEAVE_CONTACT_TOKEN)
    throw Object.assign(Error("Receiver unavailable."), { status: 503 });
  if (
    ![name, email, message].every(
      (value) => typeof value === "string" && value.trim(),
    )
  )
    throw Object.assign(Error("Invalid request."), { status: 400 });

  const url = new URL(process.env.WEAVE_CONTACT_URL);
  const transport = url.protocol === "https:" ? https : http;
  const status = await new Promise((resolve, reject) => {
    const outgoing = transport.request(
      url,
      {
        method: "POST",
        signal: AbortSignal.timeout(10000),
        headers: {
          authorization: "Bearer " + process.env.WEAVE_CONTACT_TOKEN,
          "content-type": "application/json",
        },
      },
      (response) => {
        response.resume();
        resolve(response.statusCode);
      },
    );
    outgoing.on("error", reject);
    outgoing.end(JSON.stringify({ name, email, message }));
  });
  if (status !== 201)
    throw Object.assign(Error("The receiver refused the request."), { status: 502 });
}
