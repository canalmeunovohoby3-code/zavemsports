import { siteConfig } from "@/config/site";
import {
  buildWhatsAppLink,
  isValidWhatsAppNumber,
  normalizeWhatsAppNumber,
} from "@/lib/format";

export type StoreSettings = {
  announcement: string;
  bannerEyebrow: string;
  bannerTitle: string;
  bannerAccent: string;
  bannerText: string;
  bannerCtaLabel: string;
  bannerCtaHref: string;
  bannerImage: string;
  bannerImageAlt: string;
  whatsappDisplay: string;
  whatsappNumber: string;
  instagramUrl: string;
  logoUrl: string;
  contactEmail: string;
  originCep: string;
  legalName: string;
  legalDocument: string;
  legalAddress: string;
  businessHours: string;
  exchangeDays: string;
  exchangeShippingRule: string;
};

export const exchangeShippingOptions = [
  { value: "to_confirm", label: "A combinar pelo atendimento" },
  { value: "customer", label: "Por conta do cliente" },
  { value: "first_free", label: "Primeira troca grátis" },
] as const;

export function getExchangeShippingLabel(value: string) {
  return (
    exchangeShippingOptions.find((option) => option.value === value)?.label ??
    ""
  );
}

export const defaultStoreSettings: StoreSettings = {
  announcement: siteConfig.defaultSettings.announcement,
  bannerEyebrow: siteConfig.defaultSettings.banner_eyebrow,
  bannerTitle: siteConfig.defaultSettings.banner_title,
  bannerAccent: siteConfig.defaultSettings.banner_accent,
  bannerText: siteConfig.defaultSettings.banner_text,
  bannerCtaLabel: siteConfig.defaultSettings.banner_cta_label,
  bannerCtaHref: siteConfig.defaultSettings.banner_cta_href,
  bannerImage: siteConfig.defaultSettings.banner_image,
  bannerImageAlt: siteConfig.defaultSettings.banner_image_alt,
  whatsappDisplay: siteConfig.defaultSettings.whatsapp_display,
  whatsappNumber: siteConfig.defaultSettings.whatsapp_number,
  instagramUrl: siteConfig.defaultSettings.instagram_url,
  logoUrl: siteConfig.defaultSettings.logo_url,
  contactEmail: siteConfig.defaultSettings.contact_email,
  originCep: siteConfig.defaultSettings.origin_cep,
  legalName: siteConfig.defaultSettings.legal_name,
  legalDocument: siteConfig.defaultSettings.legal_document,
  legalAddress: siteConfig.defaultSettings.legal_address,
  businessHours: siteConfig.defaultSettings.business_hours,
  exchangeDays: siteConfig.defaultSettings.exchange_days,
  exchangeShippingRule: siteConfig.defaultSettings.exchange_shipping_rule,
};

export function getWhatsAppHref(
  settings: StoreSettings,
  message?: string,
) {
  return buildWhatsAppLink(settings.whatsappNumber, message);
}

export function isWhatsAppPending(settings: StoreSettings) {
  return !isValidWhatsAppNumber(settings.whatsappNumber);
}

export function getNormalizedWhatsApp(settings: StoreSettings) {
  return normalizeWhatsAppNumber(settings.whatsappNumber);
}
