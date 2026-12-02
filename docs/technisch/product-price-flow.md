---
title: Product Price Flow
---
# Product Price Flow

De productdatabase blijft leidend voor alle bestaande productinformatie, zoals titel, beschrijving, voorraad en afbeelding.

Voor de prijs op de productdetailpagina gebruikt de backend een aparte `PriceService`. Deze service roept de externe Product Price Service aan via `GET /api/productprices/{productId}`.

De backend mapped de response naar een intern prijsmodel en voegt die prijs toe aan het productresultaat van `GET /products/:id`.

Als de externe prijsservice niet bereikbaar is, time-out geeft of ongeldige data terugstuurt, valt de backend altijd terug op de lokale databaseprijs. De frontend hoeft daardoor nooit direct met de third-party service te communiceren en ontvangt altijd een bruikbare prijswaarde.
