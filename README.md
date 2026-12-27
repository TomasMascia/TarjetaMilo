# 🦎💥 Invitación Digital Interactiva — Milo Cumple 9 Años (Meccha Chameleon)

Invitación web mobile-first con temática del juego **Meccha Chameleon**, pensada para que los chicos encuentren **9 camaleones camuflados** por toda la tarjeta y los hagan explotar al tocarlos.

## Cómo personalizar los datos de la fiesta

Editá el bloque `EVENT_CONFIG` al comienzo de `js/app.js`:

```js
const EVENT_CONFIG = {
    childName: "Milo",
    age: 9,
    eventDateISO: "2027-01-09T17:00:00",
    eventEndISO: "2027-01-09T20:00:00",
    dateDisplay: "Sábado 9 de Enero • 2027",
    startTimeDisplay: "17:00 hs",
    endTimeDisplay: "20:00 hs",
    venueName: "Salón de Fiestas (¡A confirmar!)",
    venueAddressLine1: "Av. Ejemplo 1234",
    venueAddressLine2: "Tu Ciudad",
    googleMapsUrl: "https://maps.google.com/?q=Av.+Ejemplo+1234",
    phoneWhatsApp: "5490000000000"
};
```

## Cómo probarla o publicarla

- **Local:** Abrí `index.html` directamente en tu navegador o levantá un servidor estático (por ejemplo, `npx serve .`).
- **Vercel:** Subí la carpeta a GitHub y conectala en [Vercel](https://vercel.com) como sitio estático (sin paso de build).
