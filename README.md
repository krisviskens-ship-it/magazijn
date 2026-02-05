# Fluxys ICM Magazijn Shop 🛠️

Dit is de interne webshop voor het Inline Inspection Team. 
**Deze versie werkt zonder dat je extra software (zoals Node.js) hoeft te installeren.**

## Hoe te starten?
1. Kopieer alle bestanden naar een map op je computer (bijv. `C:\Users\Naam\Documenten\MagazijnShop`).
2. Dubbelklik op het bestand **`start-shop.bat`**.
3. Er opent een zwart venster. De webshop opent nu automatisch in je browser op `http://localhost:3000`.
4. **Belangrijk:** Laat het zwarte venster openstaan zolang je de shop gebruikt. Als je het sluit, stopt de shop.

## Automatische Excel Import 📊
De shop kan automatisch gegevens laden als je Excel-bestanden met de volgende namen in de hoofdmap plaatst:
- `stations.xlsx` -> Voor stations en locaties.
- `projecten.xlsx` -> Voor projectnummers.
- `collegas.xlsx` -> Voor namen van collega's/aanvragers.

Zodra je de shop opent of vernieuwt, worden deze bestanden ingelezen en toegevoegd aan je database.

## Database Delen met collega's
Omdat de shop op je eigen computer draait, zien collega's jouw wijzigingen niet automatisch.
1. Ga naar het **Beheer Panel** (Paswoord: `ICM2024`).
2. Je wijzigingen worden automatisch opgeslagen in je browser.
3. Om een back-up te maken of te delen, kun je de Excel-bestanden in de map bijwerken.

## Tips voor IT/Intranet
Wil je dat de shop voor iedereen altijd bereikbaar is zonder opstartbestand? Vraag dan aan IT of ze deze map op een **interne webserver (IIS)** van Fluxys willen plaatsen. Dan krijgt de shop een vaste link (bijv. `http://icm-magazijn.fluxys.local`) en hoeft niemand meer iets lokaal te doen.