/* SaruLingo website behaviour: language switch, screenshots, lightbox, copy button and latest release links. */
(function () {
  "use strict";

  var SITE = window.SARU_SITE;
  if (!SITE) return;

  var LANGS = SITE.languages;
  var COPY = SITE.copy;
  var THEMES = SITE.themes;
  var STORAGE_KEY = "sarulingo-site-language";
  var REPO = "SaruTeki/SaruLingo";
  var LOCALIZED_IMAGES = ["translation", "buttons", "channels", "glossary", "review", "compact", "installer"];
  var current = "fr";

  function lookup(dict, path) {
    var parts = path.split(".");
    var node = dict;
    for (var i = 0; i < parts.length; i++) {
      if (node == null) return undefined;
      node = node[parts[i]];
    }
    return node;
  }

  function frTypography(text) {
    return text
      .replace(/ ([:;!?»])/g, "\u00a0$1")
      .replace(/« /g, "«\u00a0");
  }

  function t(path) {
    var value = lookup(COPY[current], path);
    if (value === undefined) value = lookup(COPY.fr, path);
    if (typeof value !== "string") return "";
    return current === "fr" ? frTypography(value) : value;
  }

  function readStored() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function store(lang) {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* private mode */ }
  }

  function normalizeLang(value) {
    if (!value) return null;
    var low = String(value).toLowerCase();
    if (low === "pt" || low === "pt-br" || low === "pt_br") return "pt-BR";
    for (var i = 0; i < LANGS.length; i++) {
      if (LANGS[i].toLowerCase() === low) return LANGS[i];
    }
    if (low.indexOf("fr") === 0) return "fr";
    if (low.indexOf("en") === 0) return "en";
    if (low.indexOf("de") === 0) return "de";
    if (low.indexOf("es") === 0) return "es";
    if (low.indexOf("pt") === 0) return "pt-BR";
    return null;
  }

  function detectLang() {
    var fromQuery = null;
    try { fromQuery = normalizeLang(new URLSearchParams(location.search).get("lang")); } catch (e) {}
    if (fromQuery) return fromQuery;
    var stored = normalizeLang(readStored());
    if (stored) return stored;
    var prefs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i < prefs.length; i++) {
      var match = normalizeLang(prefs[i]);
      if (match) return match;
    }
    return "fr";
  }

  function setMetaById(id, value) {
    var el = document.getElementById(id);
    if (el && value) el.setAttribute("content", value);
  }

  function applyText() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var value = t(el.getAttribute("data-i18n"));
      if (value) el.textContent = value;
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var value = t(el.getAttribute("data-i18n-aria"));
      if (value) el.setAttribute("aria-label", value);
    });
    document.documentElement.lang = current;
    var title = t("meta.title");
    var description = t("meta.description");
    if (title) document.title = title;
    setMetaById("meta-description", description);
    setMetaById("og-title", title);
    setMetaById("og-description", description);
    setMetaById("twitter-title", title);
    setMetaById("twitter-description", description);
  }

  function imagePath(key) {
    if (key.indexOf("theme-") === 0) return "assets/img/" + key + ".webp";
    if (LOCALIZED_IMAGES.indexOf(key) !== -1) return "assets/img/" + key + "-" + current + ".webp";
    return null;
  }

  function captionFor(key) {
    if (key === "theme-silksong") return t("themes.silksong.title") + " — " + t("themes.silksong.body");
    if (key === "theme-hollow-knight") return t("themes.hollowknight.title") + " — " + t("themes.hollowknight.body");
    if (key === "installer") return t("shots.installer.caption");
    if (key) return t("shots." + key + ".caption");
    return "";
  }

  function applyImages() {
    document.querySelectorAll("img[data-img]").forEach(function (img) {
      var key = img.getAttribute("data-img");
      var src = imagePath(key);
      if (src) img.setAttribute("src", src);
      var alt = captionFor(key);
      if (alt) img.setAttribute("alt", alt);
    });
  }

  function buildSwatches() {
    var list = document.getElementById("theme-swatches");
    if (!list) return;
    THEMES.forEach(function (theme) {
      var li = document.createElement("li");
      li.className = "swatch" + (theme.id === "silksong" || theme.id === "hollowknight" ? " is-" + theme.id : "");
      var dot = document.createElement("span");
      dot.className = "swatch-dot";
      dot.setAttribute("aria-hidden", "true");
      var c = theme.colors;
      dot.style.background = "linear-gradient(140deg, " + c[0] + " 0%, " + c[1] + " 50%, " + c[2] + " 100%)";
      var name = document.createElement("span");
      name.className = "swatch-name";
      name.setAttribute("data-theme", theme.id);
      li.appendChild(dot);
      li.appendChild(name);
      list.appendChild(li);
    });
  }

  function applySwatches() {
    var index = LANGS.indexOf(current);
    if (index < 0) return;
    document.querySelectorAll(".swatch-name[data-theme]").forEach(function (span) {
      var id = span.getAttribute("data-theme");
      for (var i = 0; i < THEMES.length; i++) {
        if (THEMES[i].id === id) {
          span.textContent = THEMES[i].names[index];
          break;
        }
      }
    });
  }

  function setLang(lang, remember) {
    if (!COPY[lang]) return;
    current = lang;
    if (remember !== false) {
      store(lang);
      try {
        var url = new URL(location.href);
        if (lang === "fr") url.searchParams.delete("lang");
        else url.searchParams.set("lang", lang);
        history.replaceState(null, "", url.pathname + url.search + url.hash);
      } catch (e) { /* file:// or old browser */ }
    }
    applyText();
    applyImages();
    applySwatches();
    var dialog = document.getElementById("lightbox");
    if (dialog && dialog.open) {
      var key = dialog.getAttribute("data-img-key") || "";
      var caption = document.getElementById("lightbox-caption");
      var image = document.getElementById("lightbox-img");
      if (caption) caption.textContent = captionFor(key);
      if (image) image.alt = captionFor(key);
    }
    document.querySelectorAll(".lang-switch [data-lang]").forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-lang") === lang ? "true" : "false");
    });
  }

  function setupLanguageButtons() {
    document.querySelectorAll(".lang-switch [data-lang]").forEach(function (button) {
      button.addEventListener("click", function () {
        setLang(button.getAttribute("data-lang"));
      });
    });
  }

  function setupLightbox() {
    var dialog = document.getElementById("lightbox");
    var image = document.getElementById("lightbox-img");
    var caption = document.getElementById("lightbox-caption");
    var closeButton = document.getElementById("lightbox-close");
    if (!dialog || !image || !caption || !closeButton || typeof dialog.showModal !== "function") return;

    document.querySelectorAll("[data-zoom]").forEach(function (button) {
      button.addEventListener("click", function () {
        var thumb = button.querySelector("img");
        if (!thumb) return;
        image.src = thumb.currentSrc || thumb.src;
        image.alt = thumb.alt || "";
        var key = thumb.getAttribute("data-img") || "";
        dialog.setAttribute("data-img-key", key);
        caption.textContent = captionFor(key);
        dialog.showModal();
        document.body.style.overflow = "hidden";
      });
    });

    closeButton.addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", function () {
      document.body.style.overflow = "";
      image.removeAttribute("src");
    });
  }

  function fallbackCopy(text, done) {
    try {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(area);
      done(!!ok);
    } catch (e) {
      done(false);
    }
  }

  function setupCopyButtons() {
    document.querySelectorAll("[data-copy]").forEach(function (button) {
      var timer = null;
      button.addEventListener("click", function () {
        var target = document.querySelector(button.getAttribute("data-copy"));
        if (!target) return;
        var text = target.textContent.replace(/\s+$/, "");
        function finish(ok) {
          if (!ok) return;
          button.classList.add("is-copied");
          button.textContent = t("ui.copied");
          clearTimeout(timer);
          timer = setTimeout(function () {
            button.classList.remove("is-copied");
            button.textContent = t("ui.copy");
          }, 1800);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { finish(true); }, function () { fallbackCopy(text, finish); });
        } else {
          fallbackCopy(text, finish);
        }
      });
    });
  }

  function setDownload(kind, url) {
    document.querySelectorAll('[data-download="' + kind + '"]').forEach(function (link) {
      link.setAttribute("href", url);
    });
  }

  function applyRelease(release) {
    var tag = release.tag_name;
    if (!tag) return;
    document.querySelectorAll("[data-release-version]").forEach(function (el) { el.textContent = tag; });
    var assets = Array.isArray(release.assets) ? release.assets : [];
    function find(test) {
      for (var i = 0; i < assets.length; i++) {
        if (assets[i] && test(String(assets[i].name || ""))) return assets[i];
      }
      return null;
    }
    var windows = find(function (name) { return name === "SaruLingo-Installation.zip"; });
    var linux = find(function (name) { return /^SaruLingo-Linux-.*\.tar\.gz$/.test(name); });
    var guide = find(function (name) { return name === "Guide-SaruLingo.html"; });
    if (windows && windows.browser_download_url) setDownload("windows", windows.browser_download_url);
    if (linux && linux.browser_download_url) {
      setDownload("linux", linux.browser_download_url);
      document.querySelectorAll("[data-release-linux-name]").forEach(function (el) { el.textContent = linux.name; });
    }
    if (guide && guide.browser_download_url) setDownload("guide", guide.browser_download_url);
  }

  function setupReleaseLinks() {
    if (!window.fetch) return;
    fetch("https://api.github.com/repos/" + REPO + "/releases/latest", {
      headers: { Accept: "application/vnd.github+json" }
    })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (release) { if (release) applyRelease(release); })
      .catch(function () { /* keep the static fallback links */ });
  }

  function init() {
    buildSwatches();
    setupLanguageButtons();
    setupLightbox();
    setupCopyButtons();
    setLang(detectLang(), false);
    setupReleaseLinks();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
