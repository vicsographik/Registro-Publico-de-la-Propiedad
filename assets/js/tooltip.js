(() => {
  const containers = Array.from(document.querySelectorAll(".snd-tooltip"));
  const announcer = document.getElementById("tooltip-announcer");

  const MARGEN = 8;

  const POS = {
    arriba: {
      left0: "snd-tooltip__burbuja--arriba-derecha",
      right0: "snd-tooltip__burbuja--arriba-izquierda",
    },
    abajo: {
      left0: "snd-tooltip__burbuja--abajo-derecha",
      right0: "snd-tooltip__burbuja--abajo-izquierda",
    },
  };

  const ALL_POS_CLASSES = [
    POS.arriba.left0,
    POS.arriba.right0,
    POS.abajo.left0,
    POS.abajo.right0,
    "snd-tooltip__burbuja--arriba-centro",
    "snd-tooltip__burbuja--abajo-centro",
  ];

  function getBoundaryRect(cont) {
    const boundary = cont.closest("[data-tooltip-boundary]");
    if (boundary) return boundary.getBoundingClientRect();

    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    return { left: 0, top: 0, right: vw, bottom: vh };
  }

  function detectarVertical(tip) {
    if (!tip) return "abajo";

    if (
      tip.classList.contains(POS.arriba.left0) ||
      tip.classList.contains(POS.arriba.right0) ||
      tip.classList.contains("snd-tooltip__burbuja--arriba-centro") ||
      tip.className.includes("snd-tooltip__burbuja--arriba")
    ) {
      return "arriba";
    }

    return "abajo";
  }

  function getParts(cont) {
    const trigger =
      cont.querySelector("[data-tooltip-trigger]") ||
      cont.querySelector(".snd-tooltip__boton");

    if (!trigger) return {};

    const tipId = trigger.getAttribute("aria-controls");
    const tip = tipId
      ? document.getElementById(tipId)
      : cont.querySelector(".snd-tooltip__burbuja");

    const srId = trigger.getAttribute("aria-describedby");
    const sr = srId ? document.getElementById(srId) : null;

    return { trigger, tip, sr };
  }

  function isOpen(cont) {
    const { trigger } = getParts(cont);

    return (
      cont.classList.contains("snd-tooltip--mostrar") ||
      (trigger && trigger.getAttribute("aria-expanded") === "true") ||
      cont.matches(":hover") ||
      cont.matches(":focus-within")
    );
  }

  function medirAnchoReal(tip) {
    if (!tip) return 0;

    const rectWidth = tip.getBoundingClientRect().width || 0;
    const offsetWidth = tip.offsetWidth || 0;
    const scrollWidth = tip.scrollWidth || 0;

    return Math.max(rectWidth, offsetWidth, scrollWidth);
  }

  function ajustarPosicion(cont) {
    const { tip } = getParts(cont);
    if (!tip) return;

    const boundary = getBoundaryRect(cont);
    const anchorRect = cont.getBoundingClientRect();
    const w = medirAnchoReal(tip);

    if (!w) return;

    const vertical = detectarVertical(tip);

    const xLeft0 = anchorRect.left;
    const xRight0 = anchorRect.right - w;

    const overflowRight_ifLeft0 = (xLeft0 + w) - (boundary.right - MARGEN);
    const overflowLeft_ifRight0 = (boundary.left + MARGEN) - xRight0;

    let usar = POS[vertical].left0;

    const left0Bad = overflowRight_ifLeft0 > 0;
    const right0Bad = overflowLeft_ifRight0 > 0;

    if (left0Bad && !right0Bad) {
      usar = POS[vertical].right0;
    } else if (right0Bad && !left0Bad) {
      usar = POS[vertical].left0;
    } else if (left0Bad && right0Bad) {
      usar =
        overflowRight_ifLeft0 <= overflowLeft_ifRight0
          ? POS[vertical].left0
          : POS[vertical].right0;
    } else {
      const actual = ALL_POS_CLASSES.find((cls) => tip.classList.contains(cls));
      if (actual) usar = actual;
    }

    tip.classList.remove(...ALL_POS_CLASSES);
    tip.classList.add(usar);
  }

  function reposicionarDespuesDeMostrar(cont) {
    let intentos = 0;
    const maxIntentos = 6;

    const tick = () => {
      if (!isOpen(cont)) return;

      ajustarPosicion(cont);
      intentos += 1;

      if (intentos < maxIntentos) {
        requestAnimationFrame(tick);
      }
    };

    requestAnimationFrame(tick);

    setTimeout(() => {
      if (isOpen(cont)) ajustarPosicion(cont);
    }, 0);

    setTimeout(() => {
      if (isOpen(cont)) ajustarPosicion(cont);
    }, 50);
  }

  function close(cont, { lock = false } = {}) {
    const { trigger, tip } = getParts(cont);

    cont.classList.remove("snd-tooltip--mostrar");

    if (trigger) trigger.setAttribute("aria-expanded", "false");
    if (tip) tip.setAttribute("aria-hidden", "true");

    if (lock) cont.dataset.ttClosed = "true";
    else delete cont.dataset.ttClosed;

    if (announcer) announcer.textContent = "";
  }

  function open(cont, { announce = false } = {}) {
    const { trigger, sr, tip } = getParts(cont);

    delete cont.dataset.ttClosed;

    containers.forEach((c) => {
      if (c !== cont) close(c);
    });

    cont.classList.add("snd-tooltip--mostrar");

    if (trigger) trigger.setAttribute("aria-expanded", "true");
    if (tip) tip.setAttribute("aria-hidden", "false");

    reposicionarDespuesDeMostrar(cont);

    if (announce && announcer) {
      const text =
        (sr && sr.textContent.trim()) ||
        (tip && tip.textContent.trim()) ||
        "";
      announcer.textContent = text;
    }
  }

  containers.forEach((cont) => {
    cont.addEventListener("mouseenter", () => {
      delete cont.dataset.ttClosed;
      reposicionarDespuesDeMostrar(cont);
    });

    cont.addEventListener("focusin", () => {
      reposicionarDespuesDeMostrar(cont);
    });
  });

  containers.forEach((cont) => {
    const { trigger } = getParts(cont);
    if (!trigger) return;

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();

      if (cont.dataset.ttClosed === "true") {
        open(cont, { announce: true });
        return;
      }

      const abierto = trigger.getAttribute("aria-expanded") === "true";
      abierto ? close(cont) : open(cont, { announce: true });
    });

    trigger.addEventListener("keydown", (e) => {
      const abierto = trigger.getAttribute("aria-expanded") === "true";

      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        abierto ? close(cont) : open(cont, { announce: true });
      }

      if (e.key === "Escape") {
        e.preventDefault();
        close(cont, { lock: true });
        trigger.focus();
      }
    });

    cont.addEventListener("focusout", () => {
      setTimeout(() => {
        if (!cont.contains(document.activeElement)) close(cont);
      }, 0);
    });
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".snd-tooltip")) {
      containers.forEach((c) => close(c));
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;

    const activeCont = document.documentElement?.activeElement?.closest?.(".snd-tooltip");
    if (!activeCont) return;

    const { trigger } = getParts(activeCont);
    close(activeCont, { lock: true });
    trigger?.focus?.();
  });

  const resizeObserver =
    "ResizeObserver" in window
      ? new ResizeObserver((entries) => {
          entries.forEach((entry) => {
            const tip = entry.target;
            const cont = tip.closest(".snd-tooltip");
            if (cont && isOpen(cont)) {
              ajustarPosicion(cont);
            }
          });
        })
      : null;

  const init = () => {
    containers.forEach((cont) => {
      const { trigger, tip } = getParts(cont);
      const abierto =
        cont.classList.contains("snd-tooltip--mostrar") ||
        (trigger && trigger.getAttribute("aria-expanded") === "true");

      if (tip) {
        tip.setAttribute("aria-hidden", abierto ? "false" : "true");

        if (resizeObserver) {
          resizeObserver.observe(tip);
        }
      }

      if (abierto) {
        reposicionarDespuesDeMostrar(cont);
      }
    });
  };

  const reposicionarActivos = () => {
    containers.forEach((cont) => {
      if (isOpen(cont)) {
        ajustarPosicion(cont);
      }
    });
  };

  window.addEventListener("DOMContentLoaded", init);
  window.addEventListener("load", init);
  window.addEventListener("resize", reposicionarActivos, { passive: true });
  window.addEventListener("scroll", reposicionarActivos, {
    passive: true,
    capture: true,
  });
  window.addEventListener("orientationchange", reposicionarActivos, {
    passive: true,
  });
})();