"use strict";

document.addEventListener("DOMContentLoaded", () => {
  /*
   * Вставь сюда URL проекта Supabase и его публичный ключ.
   * Не вставляй сюда secret/service_role key.
   */
  const SUPABASE_URL = "ВСТАВЬ_URL_ПРОЕКТА";
  const SUPABASE_PUBLIC_KEY = "ВСТАВЬ_ПУБЛИЧНЫЙ_КЛЮЧ";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) =>
    Array.from(root.querySelectorAll(selector));

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* ---------------------------------------------
     Supabase: настоящее создание аккаунта и вход
  --------------------------------------------- */

  let authClient = null;

  const supabaseConfigured =
    window.supabase &&
    SUPABASE_URL.startsWith("https://") &&
    SUPABASE_PUBLIC_KEY.length > 20 &&
    !SUPABASE_URL.includes("ВСТАВЬ_") &&
    !SUPABASE_PUBLIC_KEY.includes("ВСТАВЬ_");

  if (supabaseConfigured) {
    try {
      authClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLIC_KEY
      );
    } catch (error) {
      console.error("Supabase konnte nicht gestartet werden:", error);
    }
  }

  /* ---------------------------------------------
     Обратное появление блоков при прокрутке
  --------------------------------------------- */

  const revealElements = $$("[data-reveal]");

  if ("IntersectionObserver" in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle(
            "is-in-view",
            entry.isIntersecting
          );
        });
      },
      {
        threshold: 0.14,
        rootMargin: "0px 0px -5% 0px"
      }
    );

    revealElements.forEach((element) => revealObserver.observe(element));
  } else {
    revealElements.forEach((element) => {
      element.classList.add("is-in-view");
    });
  }

  /* ---------------------------------------------
     Сообщения, статус форм и небольшие уведомления
  --------------------------------------------- */

  function setFeedback(element, message, status = "success") {
    if (!element) return;

    element.textContent = message;
    element.dataset.status = status;
    element.classList.add("is-visible");
  }

  function clearFeedback(element) {
    if (!element) return;

    element.textContent = "";
    element.classList.remove("is-visible");
    delete element.dataset.status;
  }

  let toastTimeout;

  function showToast(message) {
    const region = $("#toast-region");
    if (!region) return;

    region.replaceChildren();

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    region.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("is-visible"));

    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => {
      toast.classList.remove("is-visible");

      window.setTimeout(() => {
        toast.remove();
      }, reducedMotion ? 0 : 350);
    }, 2600);
  }

  /* ---------------------------------------------
     Шапка и мобильное меню
  --------------------------------------------- */

  const header = $("#site-header");
  const menuToggle = $("#menu-toggle");
  const navigation = $("#main-navigation");

  function updateHeader() {
    header?.classList.toggle("is-scrolled", window.scrollY > 24);
  }

  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  function closeMenu() {
    if (!menuToggle || !navigation) return;

    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Menü öffnen");
    navigation.classList.remove("is-open");
    document.body.classList.remove("menu-is-open");
  }

  menuToggle?.addEventListener("click", () => {
    const opening =
      menuToggle.getAttribute("aria-expanded") !== "true";

    menuToggle.setAttribute("aria-expanded", String(opening));
    menuToggle.setAttribute(
      "aria-label",
      opening ? "Menü schließen" : "Menü öffnen"
    );

    navigation?.classList.toggle("is-open", opening);
    document.body.classList.toggle("menu-is-open", opening);
  });

  $$("#main-navigation a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  /* ---------------------------------------------
     Поиск по товарам
  --------------------------------------------- */

  const searchToggle = $("#search-toggle");
  const searchPanel = $("#search-panel");
  const searchForm = $("#search-form");
  const searchInput = $("#search-input");
  const searchFeedback = $("#search-feedback");
  const productGrid = $("#product-grid");
  const productCards = productGrid
    ? $$(".product-card", productGrid)
    : [];

  let selectedCategory = "all";
  let searchQuery = "";

  function matchesCollection(card) {
    const name = (card.dataset.name || "").toLocaleLowerCase();
    const category = (card.dataset.category || "").toLocaleLowerCase();
    const text = (card.textContent || "").toLocaleLowerCase();

    const categoryMatch =
      selectedCategory === "all" ||
      category === selectedCategory ||
      category.split(/\s+/).includes(selectedCategory);

    const queryMatch =
      !searchQuery ||
      name.includes(searchQuery) ||
      category.includes(searchQuery) ||
      text.includes(searchQuery);

    return categoryMatch && queryMatch;
  }

  function updateCollection() {
    let visible = 0;

    productCards.forEach((card) => {
      const shouldShow = matchesCollection(card);
      card.hidden = !shouldShow;

      if (shouldShow) visible += 1;
    });

    const feedback = $("#collection-feedback");

    if (feedback) {
      if (visible === 0) {
        feedback.textContent = "Keine passenden Produkte gefunden.";
      } else if (searchQuery || selectedCategory !== "all") {
        feedback.textContent = `Angezeigt: ${visible}`;
      } else {
        feedback.textContent = "";
      }
    }
  }

  searchToggle?.addEventListener("click", () => {
    if (!searchPanel) return;

    const opening = !searchPanel.classList.contains("is-open");
    searchPanel.classList.toggle("is-open", opening);
    searchToggle.setAttribute("aria-expanded", String(opening));

    if (opening) {
      window.setTimeout(() => searchInput?.focus(), 180);
    }
  });

  searchForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    searchQuery = (searchInput?.value || "")
      .trim()
      .toLocaleLowerCase();

    updateCollection();

    if (searchFeedback) {
      searchFeedback.textContent = searchQuery
        ? productCards.some(matchesCollection)
          ? "Die Auswahl wurde aktualisiert."
          : "Nichts gefunden. Versuch ein anderes Wort."
        : "";
    }

    $("#kollektion")?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start"
    });
  });

  searchInput?.addEventListener("input", () => {
    if (!searchInput.value.trim()) {
      searchQuery = "";
      clearFeedback(searchFeedback);
      updateCollection();
    }
  });

  /* ---------------------------------------------
     Kategorien und Sortierung
  --------------------------------------------- */

  const categoryTabs = $$(".category-tab");
  const sortSelect = $("#product-sort");

  categoryTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      categoryTabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });

      selectedCategory = (
        tab.dataset.category || "all"
      ).toLocaleLowerCase();

      updateCollection();
    });
  });

  function sortVisibleProducts() {
    if (!productGrid || !sortSelect) return;

    const visibleCards = productCards.filter((card) => !card.hidden);
    const sortMode = sortSelect.value;

    visibleCards.sort((first, second) => {
      const firstPrice = Number(first.dataset.price || 0);
      const secondPrice = Number(second.dataset.price || 0);
      const firstName = (first.dataset.name || "").toLocaleLowerCase();
      const secondName = (second.dataset.name || "").toLocaleLowerCase();

      if (sortMode === "price-ascending") {
        return firstPrice - secondPrice;
      }

      if (sortMode === "price-descending") {
        return secondPrice - firstPrice;
      }

      if (sortMode === "name") {
        return firstName.localeCompare(secondName, "de");
      }

      return 0;
    });

    visibleCards.forEach((card) => productGrid.appendChild(card));
  }

  sortSelect?.addEventListener("change", sortVisibleProducts);

  /* ---------------------------------------------
     Товары и корзина
  --------------------------------------------- */

  const cartPanel = $("#cart-panel");
  const cartBackdrop = $("#cart-backdrop");
  const cartOpenButton = $("#cart-open");
  const cartCloseButton = $("#cart-close");
  const cartItemsElement = $("#cart-items");
  const cartCountElement = $("#cart-count");
  const cartTotalElement = $("#cart-total");

  function readCart() {
    try {
      const saved = JSON.parse(
        localStorage.getItem("fadenhaus-demo-cart") || "[]"
      );

      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  let cart = readCart();

  function saveCart() {
    try {
      localStorage.setItem(
        "fadenhaus-demo-cart",
        JSON.stringify(cart)
      );
    } catch {
      // Корзина продолжит работать до перезагрузки страницы.
    }
  }

  function formatPrice(value) {
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0
    }).format(Number(value) || 0);
  }

  function productFromCard(card) {
    const image = $("img", card);

    return {
      id: card.dataset.productId || card.dataset.name || "produkt",
      name: card.dataset.name || "Fadenhaus Produkt",
      category: card.dataset.category || "",
      price: Number(card.dataset.price || 0),
      image: image?.currentSrc || image?.src || "",
      description:
        card.dataset.description ||
        $(".product-description", card)?.textContent?.trim() ||
        "Ein sorgfältig ausgewähltes Stück aus der Fadenhaus Kollektion."
    };
  }

  function renderCart() {
    const quantity = cart.reduce(
      (sum, item) => sum + Number(item.quantity || 0),
      0
    );

    const total = cart.reduce(
      (sum, item) =>
        sum + Number(item.price || 0) * Number(item.quantity || 0),
      0
    );

    if (cartCountElement) {
      cartCountElement.textContent = String(quantity);
    }

    if (cartTotalElement) {
      cartTotalElement.textContent = formatPrice(total);
    }

    if (!cartItemsElement) {
      saveCart();
      return;
    }

    cartItemsElement.replaceChildren();

    if (cart.length === 0) {
      const empty = document.createElement("p");
      empty.className = "cart-empty";
      empty.textContent = "Dein Warenkorb ist noch leer.";
      cartItemsElement.appendChild(empty);
      saveCart();
      return;
    }

    cart.forEach((item) => {
      const row = document.createElement("article");
      row.className = "cart-row";

      if (item.image) {
        const image = document.createElement("img");
        image.src = item.image;
        image.alt = "";
        image.loading = "lazy";
        row.appendChild(image);
      }

      const details = document.createElement("div");
      details.className = "cart-row-details";

      const name = document.createElement("strong");
      name.textContent = item.name;

      const price = document.createElement("span");
      price.textContent = formatPrice(item.price);

      const controls = document.createElement("div");
      controls.className = "cart-quantity-controls";

      const decrease = document.createElement("button");
      decrease.type = "button";
      decrease.textContent = "−";
      decrease.setAttribute("aria-label", `${item.name} reduzieren`);
      decrease.dataset.cartAction = "decrease";
      decrease.dataset.productId = item.id;

      const count = document.createElement("span");
      count.textContent = String(item.quantity);

      const increase = document.createElement("button");
      increase.type = "button";
      increase.textContent = "+";
      increase.setAttribute("aria-label", `${item.name} erhöhen`);
      increase.dataset.cartAction = "increase";
      increase.dataset.productId = item.id;

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "cart-remove";
      remove.textContent = "Entfernen";
      remove.dataset.cartAction = "remove";
      remove.dataset.productId = item.id;

      controls.append(decrease, count, increase);
      details.append(name, price, controls, remove);
      row.appendChild(details);
      cartItemsElement.appendChild(row);
    });

    saveCart();
  }

  function addProduct(product) {
    const existing = cart.find((item) => item.id === product.id);

    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        quantity: 1
      });
    }

    renderCart();
    showToast(`${product.name} liegt jetzt im Warenkorb.`);
  }

  function openCart() {
    if (!cartPanel) return;

    cartPanel.classList.add("is-open");
    cartPanel.setAttribute("aria-hidden", "false");
    cartBackdrop?.classList.add("is-visible");
    document.body.classList.add("overlay-is-open");
    cartCloseButton?.focus();
  }

  function closeCart() {
    if (!cartPanel) return;

    cartPanel.classList.remove("is-open");
    cartPanel.setAttribute("aria-hidden", "true");
    cartBackdrop?.classList.remove("is-visible");
    document.body.classList.remove("overlay-is-open");
  }

  cartOpenButton?.addEventListener("click", openCart);
  $("#cart-open-footer")?.addEventListener("click", openCart);
  cartCloseButton?.addEventListener("click", closeCart);
  cartBackdrop?.addEventListener("click", closeCart);

  document.addEventListener("click", (event) => {
    const addButton = event.target.closest("[data-add]");

    if (addButton) {
      const card = addButton.closest(".product-card");
      if (card) addProduct(productFromCard(card));
    }

    const actionButton = event.target.closest("[data-cart-action]");

    if (actionButton) {
      const id = actionButton.dataset.productId;
      const item = cart.find((cartItem) => cartItem.id === id);

      if (!item) return;

      if (actionButton.dataset.cartAction === "increase") {
        item.quantity += 1;
      }

      if (actionButton.dataset.cartAction === "decrease") {
        item.quantity -= 1;

        if (item.quantity <= 0) {
          cart = cart.filter((cartItem) => cartItem.id !== id);
        }
      }

      if (actionButton.dataset.cartAction === "remove") {
        cart = cart.filter((cartItem) => cartItem.id !== id);
      }

      renderCart();
    }
  });

  /* ---------------------------------------------
     Окно подробностей товара
  --------------------------------------------- */

  const productDialog = $("#product-dialog");
  const productDialogClose = $("#dialog-close");
  const dialogImage = $("#dialog-image");
  const dialogCategory = $("#dialog-category");
  const dialogTitle = $("#dialog-title");
  const dialogDescription = $("#dialog-description");
  const dialogPrice = $("#dialog-price");
  const dialogAddButton = $("#dialog-add");

  let selectedProduct = null;
  let lastProductTrigger = null;

  function showProduct(button) {
    const card = button.closest(".product-card");
    if (!card || !productDialog) return;

    selectedProduct = productFromCard(card);
    lastProductTrigger = button;

    if (dialogImage) {
      dialogImage.src = selectedProduct.image;
      dialogImage.alt = selectedProduct.name;
    }

    if (dialogCategory) {
      dialogCategory.textContent =
        $(".product-category", card)?.textContent?.trim() ||
        selectedProduct.category;
    }

    if (dialogTitle) {
      dialogTitle.textContent = selectedProduct.name;
    }

    if (dialogDescription) {
      dialogDescription.textContent = selectedProduct.description;
    }

    if (dialogPrice) {
      dialogPrice.textContent = formatPrice(selectedProduct.price);
    }

    if (typeof productDialog.showModal === "function") {
      productDialog.showModal();
    } else {
      productDialog.setAttribute("open", "");
    }
  }

  document.addEventListener("click", (event) => {
    const detailsButton = event.target.closest("[data-open-product]");
    if (detailsButton) showProduct(detailsButton);
  });

  function closeProductDialog() {
    if (!productDialog) return;

    if (typeof productDialog.close === "function") {
      productDialog.close();
    } else {
      productDialog.removeAttribute("open");
    }

    lastProductTrigger?.focus();
  }

  productDialogClose?.addEventListener("click", closeProductDialog);

  productDialog?.addEventListener("click", (event) => {
    if (event.target === productDialog) closeProductDialog();
  });

  dialogAddButton?.addEventListener("click", () => {
    if (!selectedProduct) return;

    addProduct(selectedProduct);
    closeProductDialog();
  });

  /* ---------------------------------------------
     Окно аккаунта и переключение входа / регистрации
  --------------------------------------------- */

  const accountDialog = $("#account-dialog");
  const accountClose = $("#account-close");
  const accountLabel = $("#account-label");
  const loginPanel = $("#login-panel");
  const signupPanel = $("#signup-panel");
  const userPanel = $("#account-user-panel");
  const accountTitle = $("#account-title");

  const loginForm = $("#login-form");
  const signupForm = $("#signup-form");
  const loginFeedback = $("#login-feedback");
  const signupFeedback = $("#signup-feedback");
  const accountFeedback = $("#account-feedback");

  let currentSession = null;

  function openAccount() {
    if (!accountDialog) return;

    if (typeof accountDialog.showModal === "function") {
      accountDialog.showModal();
    } else {
      accountDialog.setAttribute("open", "");
    }

    if (!authClient) {
      setFeedback(
        loginFeedback,
        "Für echte Konten trage zuerst die Supabase-Projektdaten oben in script.js ein.",
        "error"
      );
    }
  }

  function closeAccount() {
    if (!accountDialog) return;

    if (typeof accountDialog.close === "function") {
      accountDialog.close();
    } else {
      accountDialog.removeAttribute("open");
    }
  }

  [
    $("#account-open"),
    $("#account-open-service"),
    $("#account-open-footer")
  ].forEach((button) => {
    button?.addEventListener("click", openAccount);
  });

  accountClose?.addEventListener("click", closeAccount);

  accountDialog?.addEventListener("click", (event) => {
    if (event.target === accountDialog) closeAccount();
  });

  function selectAccountTab(tabName) {
    const loginTab = $("#login-tab");
    const signupTab = $("#signup-tab");
    const showLogin = tabName === "login";

    loginTab?.classList.toggle("is-active", showLogin);
    signupTab?.classList.toggle("is-active", !showLogin);

    loginTab?.setAttribute("aria-selected", String(showLogin));
    signupTab?.setAttribute("aria-selected", String(!showLogin));

    if (loginPanel) loginPanel.hidden = !showLogin;
    if (signupPanel) signupPanel.hidden = showLogin;

    clearFeedback(loginFeedback);
    clearFeedback(signupFeedback);
  }

  $$("[data-account-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      selectAccountTab(tab.dataset.accountTab);
    });
  });

  function updateAccountView(session) {
    currentSession = session || null;

    const user = currentSession?.user || null;
    const loggedIn = Boolean(user);

    if (accountLabel) {
      accountLabel.textContent = loggedIn
        ? "Mein Konto"
        : "Mein Konto";
    }

    if (accountTitle) {
      accountTitle.textContent = loggedIn
        ? "Schön, dass du da bist."
        : "Willkommen zurück.";
    }

    if (loginPanel) loginPanel.hidden = loggedIn;
    if (signupPanel) signupPanel.hidden = true;
    if (userPanel) userPanel.hidden = !loggedIn;

    $("#account-user-email").textContent = user?.email || "";

    if (loggedIn) {
      showToast("Du bist angemeldet.");
    }
  }

  async function refreshSession() {
    if (!authClient) return;

    const { data, error } = await authClient.auth.getSession();

    if (error) {
      console.error("Sitzung konnte nicht geladen werden:", error);
      return;
    }

    updateAccountView(data.session);
  }

  if (authClient) {
    refreshSession();

    authClient.auth.onAuthStateChange((_event, session) => {
      updateAccountView(session);
    });
  }

  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFeedback(loginFeedback);

    if (!loginForm.reportValidity()) return;

    if (!authClient) {
      setFeedback(
        loginFeedback,
        "Supabase ist noch nicht eingerichtet. Trage zuerst URL und öffentlichen Schlüssel oben in script.js ein.",
        "error"
      );
      return;
    }

    const formData = new FormData(loginForm);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    const submitButton = $('button[type="submit"]', loginForm);
    if (submitButton) submitButton.disabled = true;

    try {
      const { data, error } = await authClient.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      updateAccountView(data.session);
      setFeedback(loginFeedback, "Du bist angemeldet.");
      loginForm.reset();

      window.setTimeout(closeAccount, 650);
    } catch (error) {
      setFeedback(
        loginFeedback,
        error.message || "Anmeldung fehlgeschlagen. Bitte prüfe deine Angaben.",
        "error"
      );
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });

  signupForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFeedback(signupFeedback);

    if (!signupForm.reportValidity()) return;

    if (!authClient) {
      setFeedback(
        signupFeedback,
        "Supabase ist noch nicht eingerichtet. Trage zuerst URL und öffentlichen Schlüssel oben in script.js ein.",
        "error"
      );
      return;
    }

    const formData = new FormData(signupForm);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    const termsAccepted = $("#signup-terms")?.checked;

    if (!termsAccepted) {
      setFeedback(
        signupFeedback,
        "Bitte bestätige zuerst die Demo-Nutzungsbedingungen.",
        "error"
      );
      return;
    }

    if (password.length < 8) {
      setFeedback(
        signupFeedback,
        "Das Passwort muss mindestens 8 Zeichen lang sein.",
        "error"
      );
      return;
    }

    const submitButton = $('button[type="submit"]', signupForm);
    if (submitButton) submitButton.disabled = true;

    try {
      const { data, error } = await authClient.auth.signUp({
        email,
        password,
        options: {
          data: {
            name
          },
          emailRedirectTo: window.location.href.split("#")[0]
        }
      });

      if (error) throw error;

      signupForm.reset();

      if (data.session) {
        updateAccountView(data.session);
        setFeedback(signupFeedback, "Dein Konto wurde erstellt.");
        window.setTimeout(closeAccount, 800);
      } else {
        setFeedback(
          signupFeedback,
          "Fast geschafft: Öffne die Bestätigungs-E-Mail von Supabase und bestätige deine Adresse."
        );
      }
    } catch (error) {
      setFeedback(
        signupFeedback,
        error.message || "Konto konnte nicht erstellt werden.",
        "error"
      );
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });

  $("#logout-button")?.addEventListener("click", async () => {
    clearFeedback(accountFeedback);

    if (!authClient) {
      setFeedback(
        accountFeedback,
        "Supabase ist noch nicht eingerichtet.",
        "error"
      );
      return;
    }

    const { error } = await authClient.auth.signOut();

    if (error) {
      setFeedback(accountFeedback, error.message, "error");
      return;
    }

    updateAccountView(null);
    selectAccountTab("login");
    showToast("Du bist abgemeldet.");
  });

  /* ---------------------------------------------
     Поддержка и рассылка
  --------------------------------------------- */

  const supportForm = $("#support-form");
  const supportFeedback = $("#support-feedback");

  supportForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearFeedback(supportFeedback);

    if (!supportForm.reportValidity()) return;

    setFeedback(
      supportFeedback,
      "Das Formular ist noch nicht mit einem Support-Dienst verbunden. Deine Nachricht wurde nicht gesendet.",
      "error"
    );
  });

  const newsletterForm = $("#newsletter-form");
  const newsletterFeedback = $("#newsletter-feedback");

  newsletterForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearFeedback(newsletterFeedback);

    if (!newsletterForm.reportValidity()) return;

    setFeedback(
      newsletterFeedback,
      "Die Anmeldung ist im Demo noch nicht mit einem Newsletter-Dienst verbunden.",
      "error"
    );
  });

  /* ---------------------------------------------
     Escape schließt offene Fenster
  --------------------------------------------- */

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;

    closeMenu();
    closeCart();

    if (productDialog?.open) closeProductDialog();
    if (accountDialog?.open) closeAccount();
  });

  /* ---------------------------------------------
     Jahr und Startzustand
  --------------------------------------------- */

  const currentYear = $("#current-year");

  if (currentYear) {
    currentYear.textContent = String(new Date().getFullYear());
  }

  updateCollection();
  renderCart();
});