# EDELNERA — Changelog

## v0.6.0 · 2026-12-13

### Приложение и демо-панель

[Открыть EDELNERA](https://edelnera.vercel.app/) · [Демо без кода](https://edelnera.vercel.app/?demo=1#/admin) · [Инструкция](https://github.com/Genocide12/EDELNERA/blob/main/README_RU.md)

- Внизу страницы появилась кнопка «Установить приложение». Для экрана телефона, рабочего стола и вкладки браузера подготовлены иконки EDELNERA.
- После первой загрузки доступен исходный каталог без сети. Обновление цен и остатков, вход владельца и сохранение рабочих операций требуют подключения.
- Кнопка «Войти в админ-панель» открывает учебный каталог и журнал с примерами. Изменения хранятся в памяти страницы и сбрасываются после перезагрузки, закрытия или выхода из демо.
- Закрытая панель владельца поддерживает поступления, продажи, возвраты, списания и управленческие отчёты в рублях. Профиль, мерки и примерочная удалены.
- Витрина разделена на женскую и мужскую коллекции. В исходном каталоге сохранено 1 406 позиций. Демо-заказы не принимают оплату.

## v0.5.1 · 2026-11-13 — Russian Documentation & Data Storage Guide

Added a full Russian README alongside the English guide and linked both from the repository front page. Documented the static catalogue source, repository-hosted placeholder images, browser-local Admin Studio data, uploaded photo storage, JSON backup, and the backend services required for shared production data.

## v0.5.0 · 2026-11-13 — Editorial Storefront & Product Media

**Storefront redesign:** Reworked the storefront colors and surfaces into a dark luxury editorial direction based on the supplied EDELNERA mockups. Atelier, Noir and Malachite now keep distinct dark palettes while preserving the catalogue and administration.

**Product photo management:** Admin Studio can mark a main photo and reorder the gallery by dragging. Up/down controls also work on touch screens. Product cards show all saved product photos in a thumbnail strip and allow shoppers to switch the lead photo without opening the gallery.

**Inventory workbook:** Rebuilt the formatted assortment workbook with actual per-size stock counts for all 386 women's and 1,012 men's positions. Products whose source tables did not name a size retain those counts in a separate “Размер не указан” column; no size counts were inferred from a check mark.

**Quality:** Added browser coverage for choosing a main photo, drag ordering, card gallery thumbnails and photo switching. Visual and smoke suites passed on desktop and mobile.

## v0.4.0 · 2026-11-13 — Assortment & Product Galleries

**Imported inventory:** 386 women's and 1,012 men's positions from the supplied Word tables, preserving articles, brands, prices, available-size labels and source-table references. Added the formatted workbook to `docs/` and shared temporary product imagery pending real photos.

**Admin editor:** Added preset size checkboxes, with existing source sizes preserved as selectable options.

**Product photos:** Admin Studio accepts multiple JPG/PNG/WebP files (up to six photos per product), compresses and previews them, supports removing photos, and keeps images in the local browser. Catalogue cards and product pages now open an enlarged image viewer with next/previous navigation.

**Scale & quality:** Added 24-item catalogue paging and 50-row admin paging for the imported inventory. Extended smoke and browser tests for the inventory, multi-photo admin workflow and enlarged gallery.

## v0.3.0 · 2026-11-13 — The Atelier 2027 Experience

**A complete new interactive storefront:** redesigned responsive layout and three live themes (Atelier, Noir, Malachite), navigation, catalogue search, filtering and sorting, animated hover/tap editorial photography, optional hosted video support, product details and size selection, favourites, quantity-aware cart and promo codes.

**Customer journey:** local demo checkout, order history, private measurements, session-only face portrait, draggable and adjustable outfit composition in Style Studio.

**Local Admin Studio:** dashboard with real local demo data, CRUD product inventory (including image uploads and video URLs), order status editing, promo management, home page CMS, JSON import/export and demo reset.

**Quality:** expanded browser DOM smoke tests and desktop/iPhone Playwright screenshot checks.

**Not yet implemented:** payments, server orders, secure admin login, synchronized inventory, AI face substitution and real garment-fit/video generation. Demo-only data is stored locally.

## v0.2.0 · 2026-11-13 — Kinetic Catalogue
Product motion on hover/tap; three themes; profile prototype; illustrated README, release automation.

## v0.1.0 · 2026-11-13 — Foundation
Initial standalone fashion-store prototype with catalogue, product cards, local cart and concept editor.
