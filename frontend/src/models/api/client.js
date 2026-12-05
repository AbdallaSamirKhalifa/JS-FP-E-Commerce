import { TIMEOUT_SEC } from "../../config.js";
const onAbort = function (url, reason) {
  console.error(`Request for ${url} was aborted, Reason: ${reason}`);
};
export const AJAX = async function (
  url,
  { data = undefined, method = "GET" } = {},
) {
  const signal = AbortSignal.timeout(TIMEOUT_SEC * 1000);
  const handleAbort = () => onAbort(url, signal.reason);

  try {
    signal.addEventListener("abort", handleAbort);
    const options = { method, signal };
    if (data) {
      options.headers = {
        "Content-Type": "application/json",
      };
      options.body = JSON.stringify(data);
    }
    const response = await fetch(url, options);
    const responseData = await response.json();

    if (!response.ok)
      throw new Error(
        `Request Error ${responseData.message} (${response.status})`,
      );
    return responseData;
  } catch (err) {
    throw err;
  } finally {
    signal.removeEventListener("abort", handleAbort);
  }
};
