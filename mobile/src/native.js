// Native glue for the packaged Lunar Pad app.
//
// The web app is not modified for the app's sake. Everything here works by
// intercepting what the web app already does, because three of its actions do
// nothing useful inside a native web view:
//
//   window.print()   a no-op in a web view; the clinician summary is sent to
//                    the system print sheet instead (AirPrint, Android
//                    printing), where "Save as PDF" is also offered
//   <a download>     saves nothing; the encrypted backup and the plaintext
//                    export go to the share sheet instead, which offers
//                    "Save to Files" on iOS and Drive, Files and other apps on
//                    Android
//   Notification     does not exist in a web view, so the reminder settings
//                    could never fire; their card is hidden
//
// Storage: the cycle data lives in IndexedDB under the web view's origin,
// capacitor://lunar.naklitechie.com on iOS and https://lunar.naklitechie.com on
// Android (capacitor.config.json server.hostname and iosScheme). Changing
// either value later would orphan every user's data, so both are fixed for
// good. The glue also asks the web view to mark that storage persistent, and
// keeps a second copy of the two encrypted vault records in the app's own
// Library folder, which the web app reads back if IndexedDB is ever emptied.
//
// This file loads right after the app's own script, so the app's top-level
// names (LOCALES, t, toast) exist, and the first screen is not drawn yet.

(function () {
  "use strict";

  const Cap = window.Capacitor;
  if (!Cap || !Cap.isNativePlatform || !Cap.isNativePlatform()) return;

  const plugins = Cap.Plugins || {};
  const { Share, StatusBar, Filesystem, LPPrint } = plugins;
  const platform = Cap.getPlatform();

  document.documentElement.classList.add("is-native", "is-native-" + platform);

  function toast(message) {
    // The app's own toast() is a global function declared by its script.
    if (typeof window.toast === "function") window.toast(message);
  }

  // ——— Wording for an app rather than a browser tab ———
  // A few English strings talk about the browser, a tab or a download. LOCALES
  // is a top-level const in the app's script: reachable by name, not on window.
  try {
    /* global LOCALES */
    const en = LOCALES.en;
    Object.assign(en.firstrun, {
      tradeoff_body:
        "Because your data is only on this device, it is your responsibility to keep it. If you delete the app, lose your phone, or forget your passphrase, the data is gone. Lunar includes encrypted export so you can back it up yourself.",
    });
    Object.assign(en.settings, {
      tabtitle: "App title",
      tabtitle_help: "Shown at the top of the app. Pick something neutral if you share this device.",
      backup_enc: "Save encrypted backup",
      print_help:
        "Generates a one-page summary of your cycle history and symptom frequency, rendered on this device and sent to the system print sheet, where you can print it or save it as a PDF.",
      quickhide_help: "Long-press the screen to blur everything instantly. Tap the overlay to restore.",
    });
    Object.assign(en.export, { plain_btn: "I understand, export" });
  } catch {
    // A future version of the web app with other strings; keep its own.
  }

  // ——— Persistent storage ———
  // Ask the engine not to evict this origin's IndexedDB under storage
  // pressure. App web views already keep their data in the app's own
  // container, so this is a second guard, not the only one.
  if (navigator.storage && typeof navigator.storage.persist === "function") {
    navigator.storage.persist().catch(() => {});
  }

  // ——— Second copy of the vault records ———
  // The web app calls lunarMirror.put / remove / clear after each IndexedDB
  // write, and lunarMirror.restore at start-up when IndexedDB is empty. The
  // records are already encrypted; the copy holds the same ciphertext.
  // Writes run one at a time, in order.
  if (Filesystem) {
    const DIR = "LIBRARY";
    const fileOf = (key) => "lunar-vault/" + key + ".json";
    let chain = Promise.resolve();
    const run = (fn) => (chain = chain.then(fn, fn).catch(() => {}));
    /* global bytesToB64, b64ToBytes */
    const encode = (rec) =>
      JSON.stringify({
        version: rec.version,
        iterations: rec.iterations,
        hasPassphrase: rec.hasPassphrase,
        salt: bytesToB64(rec.salt),
        iv: bytesToB64(rec.iv),
        ciphertext: bytesToB64(rec.ciphertext),
      });
    const decode = (text) => {
      const o = JSON.parse(text);
      return { ...o, salt: b64ToBytes(o.salt), iv: b64ToBytes(o.iv), ciphertext: b64ToBytes(o.ciphertext) };
    };
    window.lunarMirror = {
      put(key, rec) {
        run(() =>
          Filesystem.writeFile({ path: fileOf(key), data: encode(rec), directory: DIR, encoding: "utf8", recursive: true })
        );
      },
      remove(key) {
        run(() => Filesystem.deleteFile({ path: fileOf(key), directory: DIR }));
      },
      clear() {
        run(() => Filesystem.rmdir({ path: "lunar-vault", directory: DIR, recursive: true }));
      },
      async restore() {
        const out = {};
        for (const key of ["slot0", "slot1"]) {
          try {
            const { data } = await Filesystem.readFile({ path: fileOf(key), directory: DIR, encoding: "utf8" });
            out[key] = decode(data);
          } catch {
            // no copy of this slot
          }
        }
        return out;
      },
    };
  }

  // ——— No zoom ———
  // iOS zooms the page in when a text field under 16px gets focus, such as
  // the passphrase field, and leaves it zoomed, which pushes the calendar's
  // last column and the tab bar off screen. An app screen does not zoom.
  const viewport = document.querySelector('meta[name="viewport"]');
  if (viewport && !/maximum-scale/.test(viewport.content)) {
    viewport.content += ", minimum-scale=1, maximum-scale=1";
  }

  // ——— Layout: the notch and status bar ———
  // The web app pads only the bottom navigation for the home indicator, so the
  // top of the page is padded here.
  const layout = document.createElement("style");
  layout.id = "native-layout";
  layout.textContent = [
    "html.is-native body{padding-top:env(safe-area-inset-top)}",
    "html.is-native body{-webkit-touch-callout:none}",
    // A solid band behind the status bar, so scrolled content does not show
    // through the clock and battery.
    "html.is-native body::before{content:'';position:fixed;top:0;left:0;right:0;height:env(safe-area-inset-top);background:var(--bg);z-index:450}",
  ].join("\n");
  document.head.append(layout);

  // ——— Status bar follows the light or dark theme ———
  const dark = window.matchMedia("(prefers-color-scheme: dark)");
  function paintStatusBar() {
    if (!StatusBar) return;
    StatusBar.setStyle({ style: dark.matches ? "DARK" : "LIGHT" }).catch(() => {});
    if (platform === "android") {
      StatusBar.setBackgroundColor({ color: dark.matches ? "#1a1010" : "#fdf6f4" }).catch(() => {});
    }
  }
  paintStatusBar();
  if (dark.addEventListener) dark.addEventListener("change", paintStatusBar);

  // ——— Printing the clinician summary ———
  // The web app renders the summary into #printRoot, then calls print and
  // relies on its @media print rules to show only that element. A native web
  // view ignores print(), and printing the live page would print the app's
  // screen at phone width. So the glue builds a standalone document from the
  // summary and the app's own print rules, and the native print plugin lays
  // that document out at paper size and opens the system print sheet.
  function printRulesCss() {
    const rules = [];
    for (const sheet of Array.from(document.styleSheets)) {
      let sheetRules;
      try {
        sheetRules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const rule of Array.from(sheetRules || [])) {
        const media = rule.media && rule.media.mediaText;
        if (media && media.includes("print")) {
          for (const inner of Array.from(rule.cssRules || [])) rules.push(inner.cssText);
        }
      }
    }
    // The web rules place the summary absolutely over the hidden app; alone
    // on paper it should flow normally, so long histories paginate.
    rules.push("#printRoot{position:static!important;display:block!important}");
    rules.push("html,body{margin:0;background:#fff;color:#000}");
    return rules.join("\n");
  }

  function summaryDocument() {
    const root = document.getElementById("printRoot");
    const sans = getComputedStyle(document.documentElement).getPropertyValue("--sans") || "system-ui, sans-serif";
    return (
      '<!doctype html><html><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      "<style>:root{--sans:" + sans + "}\n" + printRulesCss() + "</style></head><body>" +
      (root ? root.outerHTML : "") +
      "</body></html>"
    );
  }

  window.print = function () {
    if (!LPPrint) {
      toast("Printing is not available in this version");
      return;
    }
    LPPrint.printPage({ jobName: "Lunar cycle summary", html: summaryDocument() }).catch(() =>
      toast("Printing failed")
    );
  };

  // ——— Saving a backup or export ———
  // The web app saves files by clicking a generated anchor with a download
  // attribute and a blob: URL. Catch that click, write the file into the app's
  // cache and hand it to the share sheet. The cached copy is deleted at the
  // next launch (sweepExports), not when the sheet closes: on Android the
  // receiving app may still be reading the file after the sheet returns.
  async function saveFile(href, filename) {
    if (!Filesystem || !Share) {
      toast("Saving files is not available on this device");
      return;
    }
    try {
      const blob = await (await fetch(href)).blob();
      const text = await blob.text();
      const written = await Filesystem.writeFile({
        path: filename,
        data: text,
        directory: "CACHE",
        encoding: "utf8",
      });
      await Share.share({ title: filename, files: [written.uri] });
    } catch (error) {
      // Closing the share sheet without choosing a target is not a failure.
      const message = String((error && error.message) || error);
      if (!/cancel/i.test(message)) toast("Could not save the file");
    }
  }

  document.addEventListener(
    "click",
    (event) => {
      const download = event.target.closest && event.target.closest("a[download]");
      if (download && download.href) {
        event.preventDefault();
        event.stopPropagation();
        saveFile(download.href, download.getAttribute("download") || "lunar-export");
        return;
      }
      const link = event.target.closest && event.target.closest('a[href^="http"]');
      if (link) {
        // The app has no links to other sites today; a future one must not
        // replace the app with a web page that has no way back.
        event.preventDefault();
        window.open(link.href, "_system");
      }
    },
    true
  );

  // ——— Hide the reminders card ———
  // Reminders use the web Notification API, which no app web view provides,
  // so the two switches would do nothing. The card is found by its heading.
  function hideReminders() {
    // `t` is the app's translate function, a top-level const in its script,
    // so it is reachable by name but is not a property of window.
    let title;
    try {
      title = t("settings.reminders"); // eslint-disable-line no-undef
    } catch {
      return;
    }
    for (const h3 of document.querySelectorAll(".card > h3")) {
      if (h3.textContent === title) h3.parentElement.style.display = "none";
    }
  }

  // Remove the cached copies of earlier exports, by their names.
  function sweepExports() {
    if (!Filesystem) return;
    Filesystem.readdir({ path: "", directory: "CACHE" })
      .then(({ files }) => {
        for (const file of files || []) {
          const name = typeof file === "string" ? file : file.name;
          if (/^lunar-(backup-.*\.lunar|plaintext-.*\.json)$/.test(name)) {
            Filesystem.deleteFile({ path: name, directory: "CACHE" }).catch(() => {});
          }
        }
      })
      .catch(() => {});
  }

  function start() {
    sweepExports();
    const root = document.getElementById("root");
    if (root) new MutationObserver(hideReminders).observe(root, { childList: true, subtree: true });
  }

  // #root is already in the page, because this script comes after it.
  start();
})();
