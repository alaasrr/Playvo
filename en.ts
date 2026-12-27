import type { Dict } from "./ar";

const en: Dict = {
  dir: "ltr",
  nav: { home: "Home", services: "Services", gallery: "Gallery", about: "About us", contact: "Contact", menu: "Menu", close: "Close", main: "Main navigation", skip: "Skip to content" },
  cta: { book: "Book now", whatsapp: "Contact us on WhatsApp", whatsappShort: "WhatsApp", all: "All services", more: "Learn more", viewGallery: "View all photos", back: "Back to home" },
  home: { years: "years of experience", gallery: "Moments from our events", hint: "Pull the paint, pop the balloons, tap the letters", letters: "3D Playvo letters" },
  about: { vision: "Our vision", mission: "Our mission", values: "Our values", experience: "Our experience" },
  services: { inCategory: "Services in this category", other: "Other categories", photos: "Photos", related: "More from this category" },
  gallery: { open: "Enlarge photo", next: "Next photo", prev: "Previous photo", empty: "No photos yet." },
  contact: { title: "Let’s plan your event", text: "Tell us your idea, the date and the number of participants, and we’ll follow up on the details.", phone: "Phone", email: "Email" },
  whatsapp: { general: "Hello Playvo, I would like to ask about your services.", service: "Hello Playvo, I would like to ask about this service: {service}" },
  booking: {
    title: "Book your event", text: "Tell us about your event and we’ll contact you to confirm the booking.",
    fullName: "Full name", phone: "Phone number", phoneHint: "With country code, e.g. +961 71 000 000", email: "Email address",
    category: "Service category", service: "Service", choose: "Choose", chooseCategory: "Choose a category first", date: "Event date", location: "Event location",
    participants: "Number of children or participants", method: "How should we contact you?", methods: { whatsapp: "WhatsApp", phone: "Phone call", email: "Email" },
    notes: "Additional information", optional: "optional", submit: "Send booking request", sending: "Sending...",
    preview: "Fill in the details, then send us a ready-made WhatsApp message in one tap.", submitWa: "Send request on WhatsApp", waTitle: "Booking request from the Playvo website",
    done: "We received your request", doneText: "Keep your booking reference. We’ll contact you to confirm the details.", reference: "Booking reference", another: "Make another request",
    errors: {
      required: "This field is required.", too_long: "This text is too long.", phone: "Include the country code, e.g. +96171000000", email: "Enter a valid email address.",
      choose: "Choose from the list.", date: "Choose today or a later date.", participants: "Enter a number of 1 or more.",
      invalid: "Check the fields marked in red.", too_many: "We received several requests from you. Try later or message us on WhatsApp.",
      server: "Your booking was not saved. Try again or message us on WhatsApp.", not_configured: "Your booking was not saved because online booking is not active yet. Message us on WhatsApp.",
    },
  },
  notFound: { title: "This page doesn’t exist", text: "The link may have changed, or the page was removed." },
  error: { title: "The page could not load", retry: "Try again" },
  footer: { rights: "All rights reserved" },
};
export default en;
