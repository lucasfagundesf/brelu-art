// Somente estes campos podem aparecer na vitrine. Custos e fichas ficam na peça privada.
export const availabilityLabels = {
  ready: "Pronta entrega",
  order: "Sob encomenda",
  unavailable: "Indisponível",
};
export const defaultSettings = {
  instagram: "breluart",
  whatsapp: "",
  messageIntro: "Oi, pessoal da Brelu!",
  messageEnding: "",
  headline: "Do nosso ateliê para a sua coleção.",
  description:
    "Impressão 3D, pintura à mão e cuidado em cada detalhe. Conheça as criações da Brelu Art e encontre a sua próxima peça.",
  about:
    "Somos Lucas e Brenda. A Brelu Art é o nosso espaço para transformar ideias em peças, combinando impressão 3D e pintura artesanal.",
  shipping:
    "Consulte o frete e as opções de entrega com a gente. O prazo de transporte é contado separadamente do prazo de produção.",
};
export function blankCommerce() {
  return {
    published: false,
    featured: false,
    kind: "product",
    description: "",
    material: "PLA",
    dimensions: "",
    leadTime: "",
    care: "Limpar com pincel macio. Evitar sol direto, calor e quedas.",
    availability: "order",
    price: "",
    variants: [],
    gallery: [],
    videoUrl: "",
  };
}
export function safeImage(src) {
  if (typeof src !== "string") return "";
  if (/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(src))
    return src;
  try {
    return new URL(src).protocol === "https:" ? src : "";
  } catch {
    return "";
  }
}
export function safeVideo(url) {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" &&
      [
        "www.youtube.com",
        "youtube.com",
        "youtu.be",
        "www.instagram.com",
        "instagram.com",
        "vimeo.com",
        "www.vimeo.com",
      ].includes(parsed.hostname)
      ? url
      : "";
  } catch {
    return "";
  }
}
export function normalizeCommerce(raw) {
  if (raw === undefined) return blankCommerce();
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    throw Error("Dados comerciais inválidos.");
  const c = { ...blankCommerce(), ...raw };
  if (
    typeof c.published !== "boolean" ||
    typeof c.featured !== "boolean" ||
    !["product", "portfolio"].includes(c.kind)
  )
    throw Error("Publicação inválida.");
  if (!Object.hasOwn(availabilityLabels, c.availability))
    throw Error("Disponibilidade inválida.");
  for (const key of [
    "description",
    "material",
    "dimensions",
    "leadTime",
    "care",
    "videoUrl",
  ]) {
    if (typeof c[key] !== "string" || c[key].length > 6000)
      throw Error("Texto comercial inválido.");
  }
  if (
    c.price !== "" &&
    (!Number.isFinite(Number(c.price)) || Number(c.price) < 0)
  )
    throw Error("Informe um preço válido.");
  if (c.price !== "") c.price = Number(c.price);
  if (c.videoUrl && !safeVideo(c.videoUrl))
    throw Error("Use um link HTTPS do YouTube, Instagram ou Vimeo.");
  if (
    !Array.isArray(c.variants) ||
    c.variants.length > 30 ||
    !Array.isArray(c.gallery) ||
    c.gallery.length > 8
  )
    throw Error("Limite: 30 opções e 8 fotos comerciais.");
  c.variants = c.variants.map((v) => {
    if (
      !v ||
      typeof v.id !== "string" ||
      typeof v.label !== "string" ||
      !v.label.trim() ||
      !Number.isFinite(Number(v.price)) ||
      Number(v.price) <= 0
    )
      throw Error("Cada opção precisa de nome e preço maior que zero.");
    return { id: v.id, label: v.label.trim(), price: Number(v.price) };
  });
  if (new Set(c.variants.map((v) => v.id)).size !== c.variants.length)
    throw Error("Opções duplicadas.");
  c.gallery = c.gallery.map((img) => {
    if (
      !img ||
      typeof img.id !== "string" ||
      typeof img.alt !== "string" ||
      !safeImage(img.src)
    )
      throw Error("Foto comercial inválida.");
    return { id: img.id, src: img.src, alt: img.alt };
  });
  return c;
}
export function validatePublication(piece) {
  const c = normalizeCommerce(piece.commerce);
  if (!c.published) return c;
  if (
    !piece.values.name.trim() ||
    !c.description.trim() ||
    (!safeImage(piece.photo) && !c.gallery.length)
  )
    throw Error("Para publicar, adicione nome, descrição e uma foto.");
  if (c.kind === "product") {
    if (!c.variants.length && !(Number(c.price) > 0))
      throw Error("Defina o preço de venda antes de publicar.");
    if (!c.dimensions.trim())
      throw Error("Informe as medidas antes de publicar.");
    if (c.availability === "order" && !c.leadTime.trim())
      throw Error("Informe o prazo de produção para encomendas.");
  }
  return c;
}
export function toPublicProduct(piece) {
  const c = validatePublication(piece);
  if (!c.published) return null;
  return {
    id: piece.id,
    name: piece.values.name,
    category: piece.values.category || "Outros",
    finish: piece.values.version || "",
    photo: safeImage(piece.photo),
    featured: c.featured,
    kind: c.kind,
    description: c.description,
    material: c.material,
    dimensions: c.dimensions,
    leadTime: c.leadTime,
    care: c.care,
    availability: c.availability,
    price: c.price === "" ? null : c.price,
    variants: c.variants,
    gallery: c.gallery,
    videoUrl: c.videoUrl,
  };
}
export function priceFrom(product) {
  return product.variants.length
    ? Math.min(...product.variants.map((v) => v.price))
    : Number(product.price || 0);
}
// Número brasileiro com DDD. O link do WhatsApp usa só os dígitos, incluindo o DDI.
export function phoneForWhatsApp(value) {
  if (
    typeof value !== "string" ||
    (value.trim().startsWith("+") && !value.trim().startsWith("+55")) ||
    !/^\+?[\d\s().-]+$/.test(value.trim())
  )
    throw Error("Informe o WhatsApp com DDD.");
  const digits = value.replace(/\D/g, "");
  const phone =
    digits.length <= 11 && !value.trim().startsWith("+")
      ? "55" + digits
      : digits;
  if (!/^55[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(phone))
    throw Error("Confira o DDD e o número brasileiro do WhatsApp.");
  return phone;
}
export function validateSettings(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    throw Error("Configurações inválidas.");
  const result = {};
  for (const [key, fallback] of Object.entries(defaultSettings)) {
    const value = raw[key] ?? fallback;
    const optional = ["instagram", "whatsapp", "messageEnding"].includes(key);
    if (
      typeof value !== "string" ||
      (!optional && !value.trim()) ||
      value.length > 6000
    )
      throw Error("Preencha os textos da loja.");
    result[key] = value.trim();
  }
  if (result.instagram) {
    result.instagram = result.instagram.replace(/^@/, "");
    if (!/^[a-zA-Z0-9._]{1,30}$/.test(result.instagram))
      throw Error("Informe um @ válido do Instagram.");
  }
  if (result.whatsapp) result.whatsapp = phoneForWhatsApp(result.whatsapp);
  if (result.messageIntro.length > 120 || result.messageEnding.length > 240)
    throw Error("Reduza a saudação ou a pergunta final.");
  // Atualiza apenas o texto padrão da V2 se a loja desativar o Instagram.
  if (
    !result.instagram &&
    result.shipping ===
      defaultSettings.shipping.replace("com a gente.", "pelo Instagram.")
  )
    result.shipping = defaultSettings.shipping;
  return result;
}
export function instagramLink(username) {
  return "https://ig.me/m/" + encodeURIComponent(username.replace(/^@/, ""));
}
export function whatsappLink(phone, message = "") {
  const url = new URL("https://wa.me/" + phoneForWhatsApp(phone));
  if (message) url.searchParams.set("text", message);
  return url.href;
}
// Os campos vazios representam canais desativados.
export function contactChannels(settings, message = "") {
  const channels = [];
  if (settings.instagram)
    channels.push({
      id: "instagram",
      label: "Instagram",
      href: instagramLink(settings.instagram),
    });
  if (settings.whatsapp)
    channels.push({
      id: "whatsapp",
      label: "WhatsApp",
      href: whatsappLink(settings.whatsapp, message),
    });
  return channels;
}
export function productLink(product) {
  return "#/peca/" + encodeURIComponent(product.id);
}
// O identificador não depende do nome, do preço nem da posição na vitrine.
export function productReference(id) {
  if (/^[a-f0-9]{8}-/i.test(id)) return "BR-" + id.slice(0, 8).toUpperCase();
  // Compatibilidade com IDs antigos sem UUID.
  let hash = 2166136261;
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return "BR-" + (hash >>> 0).toString(16).padStart(8, "0").toUpperCase();
}
export function optionDescription(product, variant) {
  return (
    variant?.label ||
    [product.dimensions, product.finish].filter(Boolean).join(" · ")
  );
}
export function orderMessage(
  product,
  variant,
  note = "",
  settings = defaultSettings,
) {
  const portfolio = product.kind === "portfolio";
  const option = optionDescription(product, variant);
  const price = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(variant?.price ?? priceFrom(product));
  const questions = {
    ready: "A peça ainda está disponível? Quanto fica o frete?",
    order: "Qual é o prazo de produção e quanto fica o frete?",
    unavailable: "Vocês pretendem produzir essa peça novamente?",
    portfolio: "Quanto custaria uma criação parecida e qual seria o prazo?",
  };
  const question = questions[portfolio ? "portfolio" : product.availability];
  return [
    settings.messageIntro || defaultSettings.messageIntro,
    (portfolio ? "Gostei do projeto " : "Tenho interesse na peça ") +
      product.name +
      " (" +
      productReference(product.id) +
      ").",
    [option, !portfolio && price].filter(Boolean).join(" · "),
    note.trim(),
    settings.messageEnding || question,
  ]
    .filter(Boolean)
    .join("\n");
}
