import { CLIENT_NO_PATTERN } from "@/lib/constants/tailor-form"

// Shared print-window helper for the order sheets and the receipt.
//
// Each print gets its own small window (public/print.html) opened with
// `noopener`. That matters: a window that keeps a link to the form shares its
// browser process, and window.print() freezes the whole process, so the form
// would be stuck until the print dialog closed. Unlinked, the tailor can
// minimize a print window, enter the next client and print again.
//
// noopener also means window.open() returns nothing to talk to, so the document
// is handed over on a BroadcastChannel with a one-off name.
//
// The print logic is injected into the document itself: it waits for every
// <img> to load AND decode (retrying a failed one a couple of times with a
// cache-busting query), waits for fonts, and only then calls print(). A hard
// timeout still prints so a permanently broken image can't hang the flow.

// On screen only the print dialog matters; the sheet itself stays hidden behind it.
const SCREEN_STYLE = `<style>@media screen { html { background: #fff !important; } body { visibility: hidden !important; } }</style>`

const PRINT_SCRIPT = `<script>
(function () {
  var MAX_RETRIES = 3;
  var TIMEOUT_MS = 20000;
  var printed = false;

  function settle(img) {
    return new Promise(function (resolve) {
      var tries = 0;
      function check() {
        if (img.complete && img.naturalWidth > 0) {
          (img.decode ? img.decode() : Promise.resolve()).then(resolve, resolve);
        } else if (img.complete) {
          fail();
        }
      }
      function fail() {
        if (tries >= MAX_RETRIES) return resolve();
        tries++;
        var base = img.getAttribute("data-src") || img.getAttribute("src");
        img.setAttribute("data-src", base);
        img.src = base + (base.indexOf("?") === -1 ? "?" : "&") + "r=" + Date.now() + tries;
      }
      img.addEventListener("load", check);
      img.addEventListener("error", fail);
      check();
    });
  }

  function doPrint() {
    if (printed) return;
    printed = true;
    window.focus();
    window.print();
  }

  var images = Array.prototype.slice.call(document.images).map(settle);
  var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  var ready = Promise.all(images.concat([fonts])).then(function () {
    return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });
  });

  Promise.race([ready, new Promise(function (r) { setTimeout(r, TIMEOUT_MS); })]).then(doPrint);
  window.addEventListener("afterprint", function () { window.close(); });
})();
</script>`

const POPUP_BLOCKED = "Couldn't open the print window — check if your browser is blocking pop-ups for this site."
const WINDOW_CLOSED = "The print window was closed."
const OPEN_TIMEOUT_MS = 8000
const HANDOVER_TIMEOUT_MS = 3000
// Roomy enough for the browser's print preview to fit inside.
const WINDOW_FEATURES = "noopener,width=1000,height=760"

export interface PrintWindow {
  // Resolves once the window is up; rejects if the browser blocked it.
  ready: Promise<void>
  // Hands over the document, which then prints and closes itself.
  print: (html: string) => Promise<void>
  close: () => void
}

function withTimeout(promise: Promise<void>, ms: number, message: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms)
    void promise.then(() => {
      clearTimeout(timer)
      resolve()
    })
  })
}

// Call directly in the click handler - browsers block windows opened after
// waiting on the network. The document can follow later (e.g. after a save).
export function openPrintWindow(): PrintWindow {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const channel = new BroadcastChannel(`print:${id}`)
  const messageOf = (type: string) =>
    new Promise<void>((resolve) => {
      channel.addEventListener("message", (event) => {
        if (event.data.type === type) resolve()
      })
    })
  const opened = messageOf("ready")
  const received = messageOf("received")

  window.open(`/print.html#${id}`, "_blank", WINDOW_FEATURES)
  const ready = withTimeout(opened, OPEN_TIMEOUT_MS, POPUP_BLOCKED)

  return {
    ready,
    async print(html) {
      try {
        await ready
        const document = html.replace("</head>", () => `${SCREEN_STYLE}</head>`).replace("</body>", () => `${PRINT_SCRIPT}</body>`)
        channel.postMessage({ type: "print", html: document })
        await withTimeout(received, HANDOVER_TIMEOUT_MS, WINDOW_CLOSED)
      } finally {
        channel.close()
      }
    },
    close() {
      channel.postMessage({ type: "close" })
      channel.close()
    },
  }
}

export function printHtml(html: string): Promise<void> {
  return openPrintWindow().print(html)
}

// Page title of a printed order sheet. Browsers use it as the suggested file
// name for "Save as PDF", e.g. "A-7 Order Sheet.pdf".
export function orderSheetTitle(clientNo: string): string {
  const id = clientNo.trim().toUpperCase()
  return CLIENT_NO_PATTERN.test(id) ? `${id} Order Sheet` : "Order Sheet"
}
