# Trendforce Studio — build tracker

Multi-vendor Etsy-style marketplace (web). Warm craft aesthetic, designed from scratch.

## Decisions
- Auth: email/password + managed Google. Roles buyer/seller/admin. arcanedig@gmail.com auto-admin.
- Seller registration fee: one-time 4.99€ via Autumn plan `seller` (feature `seller_access`). ✅ pushed.
- Buyer checkout: records paid order (no separate buyer card processor wired — noted to user).
- Social auto-posting: seller pastes their own FB Page / IG Business / X app tokens; publish uses real Graph/X APIs.
- Fonts: Fraunces (display) + Plus Jakarta Sans (body). Colors: terracotta primary, warm cream bg, olive/forest accent.
- Business info: Trendforce Studio · Sütiste tee 33, Estonia · arcanedig@gmail.com.

## Backend — DONE
- schema.ts (seller_profile, category, product, product_image, cart_item, order_row, order_item, review, favorite, social_connection, social_post) ✅ db:push
- auth.ts (managed + autumn + role hook) ✅
- routes: catalog, seller, cart, orders, engagement(reviews/favorites), social, admin, upload ✅
- index.ts composed + auth mounted ✅

## Frontend — DONE ✅
- All pages built: home, shop/browse, storefront, product detail, cart, checkout, order confirm, orders, favorites, seller (onboarding+payment gate+dashboard), admin, 404.
- Layout (header w/ search+cart+account menu, footer w/ business info), auth dialog (email/pw + Google), product cards, reviews, social panel, product form modal.
- Query hooks per feature, session hook in hooks/, image upload via presign.
- Verified: build passes (tsc+vite), konsistent passes, homepage/admin/seller/payment-gate/product all render, signup→admin auto-role, saveProfile, upload→createProduct→catalog, S3 image upload all work e2e. Test data wiped for clean start.

## Frontend — (old TODO)
- [ ] auth client lib + api bearer + main.tsx handleRedirect + AutumnProvider
- [ ] design.md + styles.css theme + fonts
- [ ] layout (header w/ search+cart+auth, footer w/ business info)
- [ ] pages: home, browse/search, category, product detail, shop page, cart, checkout, order confirm, my orders, favorites
- [ ] auth pages (sign in/up)
- [ ] seller: onboarding+payment, dashboard (products CRUD, orders, social settings, publish)
- [ ] admin dashboard
- [ ] queries files
- [ ] hero/brand images
- [ ] build + deliver

## Notes
- Social posting needs user's platform tokens (ask_secrets not needed — entered in UI per seller).
