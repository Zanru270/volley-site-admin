/* The website's own settings, kept on the Settings page as the `site`
   setting: the WhatsApp contact, the Instagram handle, Google's
   description and the link-preview photo, and the switches that pause
   tour bookings and applications. The website reads them through its
   lib/site-settings.js, which has the same shape and defaults: keep the
   two in step. Anything left blank there uses the default. */

export type SiteSettings = {
  whatsappNumber: string;
  whatsappName: string;
  instagram: string;
  description: string;
  shareImage: string;
  toursPaused: boolean;
  toursMessage: string;
  applicationsPaused: boolean;
  applicationsMessage: string;
};

export const SITE_SETTINGS_KEY = "site";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  whatsappNumber: "076 609 2426",
  whatsappName: "Elaine",
  instagram: "volleystudent",
  description: "The residence your dad wished he had.",
  shareImage: "",
  toursPaused: false,
  toursMessage: "We're not taking tour bookings right now. Please check back soon.",
  applicationsPaused: false,
  applicationsMessage: "Applications are closed for now. Please check back soon.",
};

// Google cuts a description off at about this many characters.
export const DESCRIPTION_MAX = 160;

const text = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v.trim() : fallback);

export function withSiteDefaults(value: unknown): SiteSettings {
  const v = (value && typeof value === "object" ? value : {}) as Partial<SiteSettings>;
  const d = DEFAULT_SITE_SETTINGS;
  return {
    whatsappNumber: text(v.whatsappNumber, d.whatsappNumber),
    whatsappName: text(v.whatsappName, d.whatsappName),
    instagram: text(v.instagram, d.instagram).replace(/^@/, ""),
    description: text(v.description, d.description),
    shareImage: text(v.shareImage, ""),
    toursPaused: v.toursPaused === true,
    toursMessage: text(v.toursMessage, d.toursMessage),
    applicationsPaused: v.applicationsPaused === true,
    applicationsMessage: text(v.applicationsMessage, d.applicationsMessage),
  };
}
