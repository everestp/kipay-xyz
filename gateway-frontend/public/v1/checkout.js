(function (window, document) {
  "use strict";

  // ============================================================
  // KIPAY CHECKOUT SDK
  // ============================================================

  var VERSION = "1.0.0";
  var CHECKOUT_ORIGIN = "https://checkout.kipay.xyz";

  var state = {
    isOpen: false,
    iframe: null,
    overlay: null,
    container: null,
    options: null,
    messageHandler: null,
    previousBodyOverflow: null,
  };

  // ============================================================
  // DEFAULT OPTIONS
  // ============================================================

  var DEFAULTS = {
    key: "",
    invoiceId: "",
    color: "#6366f1",
    title: "Secure Checkout",
    subtitle: "Complete your payment securely",
    logo: null,
    allowClose: true,
    closeOnBackdrop: true,
    width: 440,
    height: 720,

    onSuccess: function () {},
    onDismiss: function () {},
    onError: function () {},
  };

  // ============================================================
  // UTILITY
  // ============================================================

  function merge(target, source) {
    var result = {};

    Object.keys(target).forEach(function (key) {
      result[key] = target[key];
    });

    if (source) {
      Object.keys(source).forEach(function (key) {
        result[key] = source[key];
      });
    }

    return result;
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) {
      return "";
    }

    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function isValidString(value) {
    return typeof value === "string" && value.trim().length > 0;
  }

  function generateId() {
    return (
      "kipay-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).substring(2, 10)
    );
  }

  // ============================================================
  // CSS
  // ============================================================

  function injectStyles() {
    if (document.getElementById("kipay-checkout-styles")) {
      return;
    }

    var style = document.createElement("style");

    style.id = "kipay-checkout-styles";

    style.textContent = `
      #kipay-checkout-root {
        --kipay-brand: #6366f1;
        --kipay-bg: #08090d;
        --kipay-card: #111318;
        --kipay-border: rgba(255,255,255,.10);
        --kipay-text: #ffffff;
        --kipay-muted: rgba(255,255,255,.58);

        position: fixed;
        inset: 0;
        z-index: 2147483647;
        font-family:
          Inter,
          ui-sans-serif,
          system-ui,
          -apple-system,
          BlinkMacSystemFont,
          "Segoe UI",
          sans-serif;

        visibility: hidden;
        opacity: 0;
        pointer-events: none;

        transition:
          opacity .25s ease,
          visibility .25s ease;
      }

      #kipay-checkout-root.kipay-visible {
        visibility: visible;
        opacity: 1;
        pointer-events: auto;
      }

      #kipay-checkout-root *,
      #kipay-checkout-root *::before,
      #kipay-checkout-root *::after {
        box-sizing: border-box;
      }

      .kipay-backdrop {
        position: absolute;
        inset: 0;

        background:
          radial-gradient(
            circle at 50% 30%,
            color-mix(in srgb, var(--kipay-brand) 10%, transparent),
            transparent 35%
          ),
          rgba(0,0,0,.72);

        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
      }

      .kipay-modal-wrapper {
        position: relative;
        z-index: 2;

        width: 100%;
        height: 100%;

        display: flex;
        align-items: center;
        justify-content: center;

        padding: 20px;

        overflow-y: auto;
      }

      .kipay-modal {
        position: relative;

        width: min(100%, var(--kipay-width));
        height: min(
          var(--kipay-height),
          calc(100vh - 40px)
        );

        min-height: 420px;

        background:
          linear-gradient(
            145deg,
            rgba(255,255,255,.055),
            rgba(255,255,255,.015)
          ),
          var(--kipay-card);

        border: 1px solid var(--kipay-border);

        border-radius: 26px;

        overflow: hidden;

        box-shadow:
          0 50px 120px rgba(0,0,0,.65),
          0 0 0 1px rgba(255,255,255,.025),
          0 0 100px color-mix(
            in srgb,
            var(--kipay-brand) 12%,
            transparent
          );

        transform:
          translateY(25px)
          scale(.96);

        opacity: 0;

        transition:
          transform .38s cubic-bezier(.16,1,.3,1),
          opacity .28s ease;

        display: flex;
        flex-direction: column;
      }

      .kipay-visible .kipay-modal {
        transform:
          translateY(0)
          scale(1);

        opacity: 1;
      }

      .kipay-glow {
        position: absolute;

        width: 300px;
        height: 300px;

        top: -170px;
        left: 50%;

        transform: translateX(-50%);

        background: var(--kipay-brand);

        opacity: .16;

        filter: blur(80px);

        pointer-events: none;
      }

      .kipay-header {
        position: relative;

        height: 74px;

        flex-shrink: 0;

        display: flex;
        align-items: center;
        justify-content: space-between;

        padding: 0 18px;

        border-bottom: 1px solid var(--kipay-border);

        background:
          linear-gradient(
            180deg,
            rgba(255,255,255,.035),
            rgba(255,255,255,.005)
          );
      }

      .kipay-brand {
        display: flex;
        align-items: center;
        gap: 11px;

        min-width: 0;
      }

      .kipay-logo {
        width: 40px;
        height: 40px;

        flex-shrink: 0;

        display: flex;
        align-items: center;
        justify-content: center;

        border-radius: 12px;

        background:
          linear-gradient(
            135deg,
            var(--kipay-brand),
            color-mix(
              in srgb,
              var(--kipay-brand) 55%,
              #000
            )
          );

        box-shadow:
          0 8px 25px
          color-mix(
            in srgb,
            var(--kipay-brand) 30%,
            transparent
          );

        overflow: hidden;
      }

      .kipay-logo img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .kipay-logo-mark {
        color: white;
        font-size: 18px;
        font-weight: 900;
        letter-spacing: -1px;
      }

      .kipay-brand-text {
        min-width: 0;
      }

      .kipay-brand-title {
        color: var(--kipay-text);

        font-size: 14px;
        font-weight: 800;

        line-height: 1.2;

        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .kipay-brand-subtitle {
        color: var(--kipay-muted);

        font-size: 10px;

        margin-top: 3px;

        white-space: nowrap;
      }

      .kipay-close {
        width: 38px;
        height: 38px;

        border: 1px solid var(--kipay-border);

        border-radius: 11px;

        background: rgba(255,255,255,.035);

        color: rgba(255,255,255,.65);

        display: flex;
        align-items: center;
        justify-content: center;

        cursor: pointer;

        transition:
          background .2s ease,
          color .2s ease,
          transform .2s ease;

        flex-shrink: 0;
      }

      .kipay-close:hover {
        background: rgba(255,255,255,.08);
        color: white;
        transform: scale(1.04);
      }

      .kipay-close svg {
        width: 17px;
        height: 17px;
      }

      .kipay-content {
        position: relative;

        flex: 1;

        min-height: 0;

        background: var(--kipay-bg);
      }

      .kipay-loader {
        position: absolute;
        inset: 0;

        z-index: 5;

        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;

        gap: 22px;

        background:
          radial-gradient(
            circle at 50% 40%,
            color-mix(
              in srgb,
              var(--kipay-brand) 8%,
              transparent
            ),
            transparent 38%
          ),
          var(--kipay-bg);

        transition:
          opacity .35s ease,
          visibility .35s ease;
      }

      .kipay-loader.kipay-loader-hidden {
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
      }

      .kipay-loader-orbit {
        position: relative;

        width: 82px;
        height: 82px;

        display: flex;
        align-items: center;
        justify-content: center;
      }

      .kipay-loader-ring {
        position: absolute;
        inset: 0;

        border-radius: 50%;

        border:
          2px solid
          color-mix(
            in srgb,
            var(--kipay-brand) 15%,
            transparent
          );

        border-top-color: var(--kipay-brand);

        animation:
          kipay-spin 1s linear infinite;
      }

      .kipay-loader-ring-2 {
        position: absolute;

        inset: 9px;

        border-radius: 50%;

        border:
          1px solid
          rgba(255,255,255,.06);

        border-bottom-color:
          color-mix(
            in srgb,
            var(--kipay-brand) 75%,
            transparent
          );

        animation:
          kipay-spin-reverse 1.6s linear infinite;
      }

      .kipay-loader-logo {
        width: 38px;
        height: 38px;

        border-radius: 11px;

        background: var(--kipay-brand);

        display: flex;
        align-items: center;
        justify-content: center;

        color: white;

        font-size: 15px;
        font-weight: 900;

        box-shadow:
          0 0 30px
          color-mix(
            in srgb,
            var(--kipay-brand) 35%,
            transparent
          );
      }

      .kipay-loader-title {
        color: white;

        font-size: 15px;
        font-weight: 800;

        letter-spacing: -.2px;
      }

      .kipay-loader-description {
        color: rgba(255,255,255,.45);

        font-size: 11px;

        margin-top: -15px;
      }

      .kipay-security {
        display: flex;
        align-items: center;
        justify-content: center;

        gap: 6px;

        color: rgba(255,255,255,.35);

        font-size: 10px;
      }

      .kipay-security-dot {
        width: 6px;
        height: 6px;

        border-radius: 50%;

        background: #22c55e;

        box-shadow:
          0 0 10px rgba(34,197,94,.6);
      }

      .kipay-iframe {
        position: absolute;

        inset: 0;

        width: 100%;
        height: 100%;

        border: 0;

        display: block;

        background: var(--kipay-bg);

        opacity: 0;

        transition: opacity .35s ease;
      }

      .kipay-iframe.kipay-iframe-visible {
        opacity: 1;
      }

      .kipay-footer {
        position: relative;

        height: 38px;

        flex-shrink: 0;

        display: flex;
        align-items: center;
        justify-content: center;

        border-top: 1px solid var(--kipay-border);

        color: rgba(255,255,255,.30);

        font-size: 9px;

        background: rgba(255,255,255,.015);
      }

      .kipay-footer strong {
        color: rgba(255,255,255,.55);
      }

      @keyframes kipay-spin {
        to {
          transform: rotate(360deg);
        }
      }

      @keyframes kipay-spin-reverse {
        to {
          transform: rotate(-360deg);
        }
      }

      @keyframes kipay-pulse {
        0%, 100% {
          opacity: .5;
          transform: scale(.95);
        }

        50% {
          opacity: 1;
          transform: scale(1);
        }
      }

      @media (max-width: 640px) {
        .kipay-modal-wrapper {
          padding: 0;
          align-items: flex-end;
        }

        .kipay-modal {
          width: 100%;

          height: min(
            var(--kipay-height),
            94vh
          );

          max-height: 94vh;

          min-height: 500px;

          border-radius:
            24px
            24px
            0
            0;

          border-bottom: 0;

          transform:
            translateY(100%);

          transition:
            transform .4s cubic-bezier(.16,1,.3,1),
            opacity .25s ease;
        }

        .kipay-visible .kipay-modal {
          transform: translateY(0);
        }

        .kipay-header {
          height: 68px;
        }

        .kipay-footer {
          height: 34px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        #kipay-checkout-root *,
        #kipay-checkout-root *::before,
        #kipay-checkout-root *::after {
          animation-duration: .01ms !important;
          transition-duration: .01ms !important;
        }
      }
    `;

    document.head.appendChild(style);
  }

  // ============================================================
  // ICONS
  // ============================================================

  function closeIcon() {
    return `
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
      >
        <path d="M18 6 6 18"></path>
        <path d="m6 6 12 12"></path>
      </svg>
    `;
  }

  // ============================================================
  // CREATE ROOT
  // ============================================================

  function createRoot(options) {
    var root = document.createElement("div");

    root.id = "kipay-checkout-root";

    root.style.setProperty(
      "--kipay-brand",
      options.color
    );

    root.style.setProperty(
      "--kipay-width",
      options.width + "px"
    );

    root.style.setProperty(
      "--kipay-height",
      options.height + "px"
    );

    var logoHtml = options.logo
      ? `
        <img
          src="${escapeHtml(options.logo)}"
          alt="Merchant"
        />
      `
      : `
        <span class="kipay-logo-mark">K</span>
      `;

    root.innerHTML = `
      <div class="kipay-backdrop"></div>

      <div class="kipay-modal-wrapper">

        <div
          class="kipay-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Kipay Checkout"
        >

          <div class="kipay-glow"></div>

          <div class="kipay-header">

            <div class="kipay-brand">

              <div class="kipay-logo">
                ${logoHtml}
              </div>

              <div class="kipay-brand-text">

                <div class="kipay-brand-title">
                  ${escapeHtml(options.title)}
                </div>

                <div class="kipay-brand-subtitle">
                  ${escapeHtml(options.subtitle)}
                </div>

              </div>

            </div>

            ${
              options.allowClose
                ? `
                  <button
                    type="button"
                    class="kipay-close"
                    aria-label="Close checkout"
                  >
                    ${closeIcon()}
                  </button>
                `
                : ""
            }

          </div>

          <div class="kipay-content">

            <div class="kipay-loader">

              <div class="kipay-loader-orbit">

                <div class="kipay-loader-ring"></div>

                <div class="kipay-loader-ring-2"></div>

                <div class="kipay-loader-logo">
                  K
                </div>

              </div>

              <div class="kipay-loader-title">
                Securing your checkout
              </div>

              <div class="kipay-loader-description">
                Connecting to Kipay securely...
              </div>

              <div class="kipay-security">
                <span class="kipay-security-dot"></span>
                Encrypted connection
              </div>

            </div>

            <iframe
              class="kipay-iframe"
              title="Kipay Secure Checkout"
              allow="
                clipboard-write;
                payment;
                publickey-credentials-get;
              "
              referrerpolicy="strict-origin-when-cross-origin"
            ></iframe>

          </div>

          <div class="kipay-footer">
            Secured by&nbsp;
            <strong>Kipay.xyz</strong>
            &nbsp;•&nbsp; Non-custodial checkout
          </div>

        </div>

      </div>
    `;

    document.body.appendChild(root);

    return root;
  }

  // ============================================================
  // BUILD CHECKOUT URL
  // ============================================================

  function buildCheckoutUrl(options) {
    var params = new URLSearchParams();

    params.set("invoice", options.invoiceId);

    /*
     * key is sent to the hosted checkout.
     *
     * IMPORTANT:
     * Do not put a secret API key here.
     * This must be your publishable checkout key.
     */

    params.set("key", options.key);

    return (
      CHECKOUT_ORIGIN +
      "/pay/" +
      encodeURIComponent(options.invoiceId) +
      "?" +
      params.toString()
    );
  }

  // ============================================================
  // OPEN
  // ============================================================

  function open(userOptions) {
    if (state.isOpen) {
      return;
    }

    var options = merge(DEFAULTS, userOptions || {});

    // ----------------------------------------------------------
    // Validation
    // ----------------------------------------------------------

    if (!isValidString(options.key)) {
      throw new Error(
        "Kipay Checkout: publishable key is required."
      );
    }

    if (!isValidString(options.invoiceId)) {
      throw new Error(
        "Kipay Checkout: invoiceId is required."
      );
    }

    injectStyles();

    state.options = options;
    state.isOpen = true;

    // ----------------------------------------------------------
    // Remove stale root
    // ----------------------------------------------------------

    var existing = document.getElementById(
      "kipay-checkout-root"
    );

    if (existing) {
      existing.remove();
    }

    // ----------------------------------------------------------
    // Create modal
    // ----------------------------------------------------------

    var root = createRoot(options);

    state.overlay = root;

    state.container =
      root.querySelector(".kipay-modal");

    state.iframe =
      root.querySelector(".kipay-iframe");

    var backdrop =
      root.querySelector(".kipay-backdrop");

    var closeButton =
      root.querySelector(".kipay-close");

    var loader =
      root.querySelector(".kipay-loader");

    // ----------------------------------------------------------
    // Lock body
    // ----------------------------------------------------------

    state.previousBodyOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    // ----------------------------------------------------------
    // Close button
    // ----------------------------------------------------------

    if (closeButton) {
      closeButton.addEventListener(
        "click",
        function () {
          close("user");
        }
      );
    }

    // ----------------------------------------------------------
    // Backdrop
    // ----------------------------------------------------------

    if (options.closeOnBackdrop) {
      backdrop.addEventListener(
        "click",
        function () {
          close("backdrop");
        }
      );
    }

    // ----------------------------------------------------------
    // Iframe load
    // ----------------------------------------------------------

    state.iframe.addEventListener(
      "load",
      function () {
        setTimeout(function () {
          loader.classList.add(
            "kipay-loader-hidden"
          );

          state.iframe.classList.add(
            "kipay-iframe-visible"
          );
        }, 250);
      }
    );

    // ----------------------------------------------------------
    // Message listener
    // ----------------------------------------------------------

    state.messageHandler = function (event) {
      handleMessage(event);
    };

    window.addEventListener(
      "message",
      state.messageHandler
    );

    // ----------------------------------------------------------
    // Load checkout
    // ----------------------------------------------------------

    state.iframe.src =
      buildCheckoutUrl(options);

    // ----------------------------------------------------------
    // Animate
    // ----------------------------------------------------------

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        root.classList.add("kipay-visible");
      });
    });

    // ----------------------------------------------------------
    // ESC
    // ----------------------------------------------------------

    document.addEventListener(
      "keydown",
      handleKeyDown
    );
  }

  // ============================================================
  // MESSAGE HANDLER
  // ============================================================

  function handleMessage(event) {
    /*
     * SECURITY:
     *
     * Only accept messages from your checkout origin.
     */

    if (event.origin !== CHECKOUT_ORIGIN) {
      return;
    }

    var data = event.data;

    if (!data || data.source !== "kipay-checkout") {
      return;
    }

    switch (data.type) {
      case "READY":
        handleCheckoutReady(data);
        break;

      case "SUCCESS":
        handleCheckoutSuccess(data);
        break;

      case "ERROR":
        handleCheckoutError(data);
        break;

      case "DISMISS":
        close("checkout");
        break;

      case "RESIZE":
        handleResize(data);
        break;

      default:
        break;
    }
  }

  // ============================================================
  // CHECKOUT READY
  // ============================================================

  function handleCheckoutReady(data) {
    if (!state.iframe) {
      return;
    }

    /*
     * Send merchant configuration
     * to the hosted checkout.
     */

    state.iframe.contentWindow.postMessage(
      {
        source: "kipay-sdk",

        type: "INIT",

        key: state.options.key,

        invoiceId:
          state.options.invoiceId,

        color:
          state.options.color,

        merchantTitle:
          state.options.title,

        merchantLogo:
          state.options.logo || null,
      },
      CHECKOUT_ORIGIN
    );
  }

  // ============================================================
  // SUCCESS
  // ============================================================

  function handleCheckoutSuccess(data) {
    var response =
      data.response || data.data || {};

    var callback =
      state.options &&
      state.options.onSuccess;

    if (typeof callback === "function") {
      callback({
        invoiceId:
          response.invoiceId ||
          response.invoice_id ||
          state.options.invoiceId,

        txHash:
          response.txHash ||
          response.tx_hash ||
          "",

        amountPaid:
          response.amountPaid ??
          response.amount_paid ??
          0,

        currency:
          response.currency ||
          "",

        status:
          "CONFIRMED",
      });
    }

    /*
     * Do not automatically close here.
     *
     * Your hosted checkout can show
     * its own success state.
     */
  }

  // ============================================================
  // ERROR
  // ============================================================

  function handleCheckoutError(data) {
    var error =
      data.error || data.data || {};

    var callback =
      state.options &&
      state.options.onError;

    if (typeof callback === "function") {
      callback({
        code:
          error.code ||
          "CHECKOUT_ERROR",

        message:
          error.message ||
          "Payment failed.",
      });
    }
  }

  // ============================================================
  // RESIZE
  // ============================================================

  function handleResize(data) {
    if (!state.container) {
      return;
    }

    var width =
      Number(data.width) ||
      state.options.width;

    var height =
      Number(data.height) ||
      state.options.height;

    width = Math.min(
      Math.max(width, 320),
      600
    );

    height = Math.min(
      Math.max(height, 420),
      900
    );

    state.container.style.setProperty(
      "--kipay-width",
      width + "px"
    );

    state.container.style.setProperty(
      "--kipay-height",
      height + "px"
    );
  }

  // ============================================================
  // ESCAPE KEY
  // ============================================================

  function handleKeyDown(event) {
    if (
      event.key === "Escape" &&
      state.isOpen &&
      state.options &&
      state.options.allowClose
    ) {
      close("escape");
    }
  }

  // ============================================================
  // CLOSE
  // ============================================================

  function close(reason) {
    if (!state.isOpen) {
      return;
    }

    var root = state.overlay;

    /*
     * Notify hosted checkout first.
     */

    if (
      state.iframe &&
      state.iframe.contentWindow
    ) {
      try {
        state.iframe.contentWindow.postMessage(
          {
            source: "kipay-sdk",
            type: "CLOSE",
          },
          CHECKOUT_ORIGIN
        );
      } catch (error) {
        // Ignore iframe communication errors
      }
    }

    if (state.messageHandler) {
      window.removeEventListener(
        "message",
        state.messageHandler
      );
    }

    document.removeEventListener(
      "keydown",
      handleKeyDown
    );

    document.body.style.overflow =
      state.previousBodyOverflow || "";

    if (root) {
      root.classList.remove(
        "kipay-visible"
      );

      setTimeout(function () {
        if (root && root.parentNode) {
          root.parentNode.removeChild(root);
        }
      }, 400);
    }

    var callback =
      state.options &&
      state.options.onDismiss;

    if (typeof callback === "function") {
      callback({
        reason: reason || "unknown",
      });
    }

    state.isOpen = false;
    state.iframe = null;
    state.overlay = null;
    state.container = null;
    state.messageHandler = null;
    state.options = null;
  }

  // ============================================================
  // PUBLIC API
  // ============================================================

  var KipayCheckout = {
    version: VERSION,

    open: open,

    close: function () {
      close("api");
    },

    isOpen: function () {
      return state.isOpen;
    },
  };

  // ============================================================
  // GLOBAL
  // ============================================================

  window.KipayCheckout = KipayCheckout;

  // ============================================================
  // AUTO INITIALIZATION
  // ============================================================

  /*
   * Optional:
   *
   * <button
   *   data-kipay-checkout
   *   data-kipay-key="pk_live_xxx"
   *   data-kipay-invoice="inv_xxx"
   * >
   *   Pay Now
   * </button>
   */

  document.addEventListener(
    "click",
    function (event) {
      var target =
        event.target.closest(
          "[data-kipay-checkout]"
        );

      if (!target) {
        return;
      }

      event.preventDefault();

      try {
        KipayCheckout.open({
          key:
            target.getAttribute(
              "data-kipay-key"
            ) || "",

          invoiceId:
            target.getAttribute(
              "data-kipay-invoice"
            ) || "",

          color:
            target.getAttribute(
              "data-kipay-color"
            ) || "#6366f1",

          title:
            target.getAttribute(
              "data-kipay-title"
            ) || "Secure Checkout",

          logo:
            target.getAttribute(
              "data-kipay-logo"
            ) || null,
        });
      } catch (error) {
        console.error(
          "[Kipay Checkout]",
          error
        );
      }
    }
  );

  // ============================================================
  // DEBUG
  // ============================================================

  if (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
  ) {
    console.log(
      "%cKipay Checkout SDK v" + VERSION,
      "font-weight:bold"
    );
  }
})(window, document);
