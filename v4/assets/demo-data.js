/* Starting content used in DEMO MODE (before Supabase is connected).
   The same two buildings are loaded into the database by supabase/schema.sql. */
window.KM_DEMO = {
  properties: [
    { slug: "project-01", title: "Project 01", kind: "rent", status: "available", town: "", quarter: "",
      unit_types: "F1 · F2", bedrooms: "1–2", price_fcfa: null, price_note: "",
      summary: "F1 and F2 flats, ready to move into.",
      description: "Each flat has a parlour, kitchen and toilet. F1 has one bedroom; F2 has two.\n\nAsk on WhatsApp for the rent, the town and a viewing.",
      features: ["Parlour", "Kitchen", "Toilet", "Glass balconies"],
      cover_url: "img/project01.jpg",
      gallery: [{ url: "img/project01.jpg", caption: "Project 01" }, { url: "img/project01-frame.jpg", caption: "During construction" }, { url: "img/project01-finished.jpg", caption: "Finished, artist's impression" }],
      image_label: "Photo", featured: true, published: true, sort_order: 10 },
    { slug: "project-02", title: "Project 02", kind: "rent", status: "available", town: "", quarter: "",
      unit_types: "F1 · F2", bedrooms: "1–2", price_fcfa: null, price_note: "",
      summary: "F1 and F2 flats in a new six-storey building.",
      description: "A new building with F1 and F2 flats.\n\nAsk on WhatsApp for the rent, the town and a viewing.",
      features: ["Parlour", "Kitchen", "Toilet", "Balconies"],
      cover_url: "img/project02-render.jpg",
      gallery: [{ url: "img/project02-render.jpg", caption: "Project 02" }, { url: "img/project02-site.jpg", caption: "During construction" }, { url: "img/project02-site2.jpg", caption: "During construction" }, { url: "img/rentals-orange.jpg", caption: "Colour study, artist's impression" }],
      image_label: "Photo", featured: true, published: true, sort_order: 20 }
  ],
  news: []
};
