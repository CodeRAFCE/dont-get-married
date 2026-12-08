import "server-only";
import { GOOGLE_POPUP_CHANNEL } from "../constants";

export type GooglePopupMessage =
  | { status: "success"; nextPath: string }
  | { status: "cancelled" | "failed" | "account-exists" };

/** JSON safe to place inside a `<script>` element. */
function scriptJson(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * The popup's last page: tells the page that opened it how sign-in went,
 * then closes. If nothing is listening, it carries on in this window.
 */
export function googlePopupPage(
  message: GooglePopupMessage,
  fallbackUrl: string,
) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>Make My Marriage</title>
</head>
<body style="font-family:system-ui,sans-serif;color:#3d2a31;padding:2rem;text-align:center">
<p>Finishing sign-in… <a href="${fallbackUrl.replace(/"/g, "&quot;")}">Continue</a></p>
<script>
(function () {
  var message = ${scriptJson(message)};
  var fallback = ${scriptJson(fallbackUrl)};
  try {
    var channel = new BroadcastChannel(${scriptJson(GOOGLE_POPUP_CHANNEL)});
    channel.postMessage(message);
    channel.close();
  } catch (e) {}
  window.close();
  setTimeout(function () { window.location.replace(fallback); }, 600);
})();
</script>
</body>
</html>`;
}
