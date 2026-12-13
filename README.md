<!-- GEN-CATALOG-OVERVIEW -->
## О проекте / About

**RU.** Адаптивный каталог одежды с фильтрами, избранным и демонстрационным оформлением заказа. Документация: [русская](README_RU.md) и английская ниже.

**EN.** Responsive clothing catalogue with filters, favourites and demo checkout. Documentation: [Russian](README_RU.md) and English below.

[Каталог / Portfolio](https://genocide12.github.io/) · [GitHub](https://github.com/Genocide12/EDELNERA) · [Открыть / Open](https://edelnera.vercel.app/)

<!-- /GEN-CATALOG-OVERVIEW -->

# EDELNERA

[Store on Vercel](https://edelnera.vercel.app/) · [GitHub Pages](https://genocide12.github.io/EDELNERA/) · [Owner sign-in](https://edelnera.vercel.app/#/admin) · [Инструкция на русском](README_RU.md)

EDELNERA is a responsive clothing catalogue with separate women’s and men’s collections. Search by brand or SKU, combine filters, save favourites and try demo checkout without payment or delivery. The initial collection has 1,406 entries. The eight original editorial items appear in All products.

The Vercel deployment serves catalogue updates and a private owner workspace for inventory, average cost, purchases, cash sales, returns, write-offs, operating expenses, capital flows and double-entry management reports in RUB. GitHub Pages serves the static catalogue. Demo orders remain browser-local and never post to the ledger.

## Install or try the demo

Use **Установить приложение** in the footer. On iOS, choose Share → Add to Home Screen in Safari. Supporting browsers open the installed site in a standalone window. After the first online visit the bundled catalogue works offline. Live stock and owner access require a connection.

[Try the admin demo without a key](https://edelnera.vercel.app/?demo=1#/admin). It uses sample data in page memory. Closing, reloading or leaving the demo discards changes. The demo never reads or writes the owner database.

## Setup

Use Node.js 22 or later. Run `npm ci`. Connect a private Vercel Blob store to the production project and set `EDELNERA_OWNER_KEY` to a cryptographically random secret of at least 32 characters. Keep credentials out of Git. The owner session expires after an hour.

## Checks

Run `node tests/install.test.cjs` to validate app icons, offline assets and subdirectory paths. Run `npm install --no-save jsdom@26 playwright@1.56.1` and `npx playwright install chromium`. Then run `node tests/books.test.cjs`, `node tests/smoke.test.mjs` and `node tests/visual.test.mjs`. The browser test launches an isolated loopback fixture with in-memory storage and a random test key. It never uses live data.
