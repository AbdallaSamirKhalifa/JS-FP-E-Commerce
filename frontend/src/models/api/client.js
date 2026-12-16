import { TIMEOUT_SEC } from "../../config.js";
import { ApiError } from "../../errors/api-error.js";
const onAbort = function (url, reason) {
  console.error(`Request for ${url} was aborted, Reason: ${reason}`);
};
export const AJAX = async function (
  url,
  { data = undefined, method = "GET", headers, includeHeaders = false } = {},
) {
  const signal = AbortSignal.timeout(TIMEOUT_SEC * 1000);
  const handleAbort = () => onAbort(url, signal.reason);
  signal.addEventListener("abort", handleAbort);
  const options = { method, signal };

  if (data !== undefined) {
    if (headers)
      options.headers = {
        ["Content-Type"]: "application/json",
        ...headers,
      };
    else
      options.headers = {
        ["Content-Type"]: "application/json",
      };
    options.body = JSON.stringify(data);
  }
  let response;
  try {
    response = await fetch(url, options);
  } catch (err) {
    if (err.name === "TimeoutError" || err.name === "AbortError")
      throw new ApiError(`Request time out after ${TIMEOUT_SEC}s.`, 408);
    throw new ApiError(err.message || "Network error.", 0);
  } finally {
    signal.removeEventListener("abort", handleAbort);
  }

  if (response.status >= 400 && response.status < 500)
    throw new ApiError(
      `You have done something wrong\n${response.status} ${response.statusText}`,
      response.status,
    );

  if (!response.ok)
    throw new ApiError(
      `Request error: (${response.status}) ${response.statusText}`,
      response.status,
    );

  if (response.status === 204) return null;

  const body = await response.json();

  if (includeHeaders) {
    return { data: body, headers: response.headers };
  }

  return body;
};
