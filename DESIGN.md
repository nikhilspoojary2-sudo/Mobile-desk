# DESIGN.md

# Premium Technology E-commerce Store --- Design System & UX Blueprint

> **Document purpose:** Primary design blueprint for an original premium
> electronics e-commerce storefront inspired by the supplied NOVATEK
> reference screenshot. This document describes visual and interaction
> requirements, not implementation code.
>
> **Brand adaptation note:** NOVATEK is the name visible in the
> reference. Treat it as a reference brand only. Replace it with the
> project's own brand name, logo, product names, copy, photography and
> brand assets. Preserve the design principles, not the reference's
> exact identity or assets.

------------------------------------------------------------------------

## 0. Reference audit and evidence levels

### Source characteristics

-   Uploaded reference dimensions: **736 × 1307 px**.
-   The image depicts a tall, vertically composed storefront screenshot.
-   The visible brand reads **NOVATEK**.
-   The product category is consumer technology/electronics.
-   The page uses a dark, premium, product-led visual language.
-   No alternate viewport, interaction recording, source design file or
    live website was supplied.

### Evidence labels used throughout this document

-   **\[VISIBLE\]** Directly observable in the supplied screenshot.
-   **\[ESTIMATE\]** Approximate value inferred from the screenshot
    pixels; not an exact source design token.
-   **\[RECOMMENDATION\]** A proposed design decision for the new store.
-   **\[INFERRED\]** A likely behavior or intent that cannot be
    confirmed from a static screenshot.

Do not treat estimated values as source facts. Validate the
recommendations against actual content, brand assets, accessibility
needs and target devices.

### Visible page inventory

1.  Header: logo, Shop, Categories, New Arrivals, Deals, Support,
    search, account and bag icons.
2.  Hero: small uppercase eyebrow, large two-line headline, supporting
    copy, primary and secondary actions, large headphones image on an
    illuminated platform.
3.  Trust strip: Free Shipping, Secure Checkout, Easy Returns and Expert
    Support.
4.  Shop by Category: six category cards and a View All link.
5.  Featured Products: four product cards, badges, product names, prices
    and quick cart/bag affordances.
6.  NOVATEK Care+ promotional banner: protection headline, supporting
    copy, CTA and device/shield artwork.
7.  Four service/value cards: Trade-In & Save, Flexible Payments, Gift
    Cards and Student Discounts.
8.  The supplied image ends after the service/value cards; a full footer
    is not visible.

------------------------------------------------------------------------

## 1. Design philosophy and visual direction

### Design concept

**Premium technology, made approachable.**

The store should feel like a refined technology showroom: confident,
precise, immersive and easy to shop. The interface should allow
high-quality product photography to carry the emotional impact while the
UI remains quiet, structured and legible.

### Design pillars

1.  **Product-first storytelling:** Give hero and product imagery enough
    space to communicate form, finish and quality.
2.  **Dark premium atmosphere:** Use near-black and midnight navy as the
    foundation, with blue reserved for emphasis and active states.
3.  **Clarity over decoration:** Make product names, prices,
    availability and purchase actions easy to scan.
4.  **Consistent geometry:** Use a repeatable spacing scale, card
    radius, border treatment and icon style.
5.  **Trust at decision points:** Present delivery, payment, returns,
    warranty and support information near relevant shopping actions.
6.  **Responsive by design:** Preserve the premium visual hierarchy on
    small screens without shrinking a desktop composition.
7.  **Original brand expression:** Develop a distinct logo, voice,
    photography direction and product naming system. Do not reuse
    NOVATEK's logo, product names or exact creative assets.

### Desired emotional qualities

-   Premium, not intimidating.
-   Modern, not overly futuristic.
-   Minimal, not empty.
-   High-tech, not visually noisy.
-   Confident, not aggressively promotional.
-   Helpful, not cluttered.

### Recommended direction

Use the reference's dark technology showroom aesthetic as the
foundation. Improve it with stronger typography consistency, clearer
keyboard/focus states, more explicit product information, responsive
behavior, and accessible contrast.

------------------------------------------------------------------------

## 2. Complete color palette

All values below are **\[ESTIMATE\] or \[RECOMMENDATION\]** based on
visual sampling by eye from the screenshot. They are proposed design
tokens, not exact extracted source values.

### Core palette

  ------------------------------------------------------------------------
  Token                    HEX                     Intended use
  ------------------------ ----------------------- -----------------------
  `color-bg`               `#070B12`               Main page background

  `color-bg-elevated`      `#0D131E`               Elevated sections and
                                                   header surfaces

  `color-surface`          `#111823`               Product cards and
                                                   category cards

  `color-surface-raised`   `#171F2B`               Hovered/raised cards
                                                   and panels

  `color-surface-soft`     `#1C2634`               Secondary surfaces

  `color-border`           `#273243`               Subtle card and section
                                                   borders

  `color-border-strong`    `#3A4A61`               Stronger separators and
                                                   focused outlines

  `color-text-primary`     `#F5F7FB`               Main headings and key
                                                   content

  `color-text-secondary`   `#B5BFCD`               Body copy and
                                                   supporting labels

  `color-text-muted`       `#7F8B9D`               Metadata and tertiary
                                                   copy

  `color-accent`           `#2864F0`               Primary CTA and
                                                   selected states

  `color-accent-hover`     `#3978FF`               Primary CTA hover

  `color-accent-pressed`   `#1E4FC5`               Pressed CTA

  `color-accent-soft`      `#10264E`               Subtle blue-tinted
                                                   surfaces

  `color-success`          `#27B56A`               Sale/success indicators

  `color-warning`          `#F2A34A`               Best-seller or
                                                   attention label

  `color-info`             `#4B8DFF`               New labels and
                                                   informational states

  `color-danger`           `#F06A63`               Errors and destructive
                                                   actions
  ------------------------------------------------------------------------

### Suggested usage ratio

-   65--75% dark background and surface colors.
-   15--20% product imagery and promotional art.
-   5--10% typography and neutral contrast.
-   3--5% accent and status colors.

These are **\[RECOMMENDATION\]** proportions, not measured screenshot
ratios.

### Gradient direction

Use gradients sparingly, primarily behind hero and campaign imagery:

-   **Hero glow:** radial midnight-blue to transparent, centered behind
    the product.
-   **Blue spotlight:** `#0B1C3A` to `#102D63` to transparent.
-   **CTA:** solid accent blue by default; a subtle blue gradient is
    acceptable for a high-emphasis campaign CTA.
-   **Care banner:** deep navy base with a soft radial blue glow behind
    the shield/device composition.

Avoid applying gradients to every card. The reference's premium quality
comes partly from the contrast between restrained dark surfaces and a
few luminous product moments.

### Contrast and state rules

-   Primary text must remain highly legible against the darkest surface.
-   Do not communicate sale, error or success using color alone; include
    text or an icon.
-   Check text contrast against the actual rendered gradient, not only
    its base color.
-   Disabled controls must remain identifiable and should not be
    confused with active controls.

------------------------------------------------------------------------

## 3. Typography system

The screenshot uses a clean geometric-looking sans-serif. Exact font
family cannot be identified reliably from the image.

### Recommended font direction

Choose one of these pairings after reviewing the brand identity:

  -----------------------------------------------------------------------
  Role                    Recommended family      Character
  ----------------------- ----------------------- -----------------------
  Primary UI and body     Inter                   Neutral, readable,
                                                  versatile

  Alternative UI and body Manrope                 Slightly softer,
                                                  contemporary

  Alternative headings    Space Grotesk           Distinctive technology
                                                  character

  Optional editorial      Sora                    Geometric and modern
  accent                                          
  -----------------------------------------------------------------------

**Preferred starting combination:** Manrope for headings and interface
text, or Inter as a single-family system for maximum consistency. Use
one family with multiple weights unless the brand has a strong reason to
add a second.

### Type scale

The values below are **\[RECOMMENDATION\]** for a responsive
desktop-first system.

  Style              Desktop size   Mobile size     Weight   Line height
  ---------------- -------------- ------------- ---------- -------------
  Display / hero        52--64 px     38--46 px   700--750    0.98--1.08
  H1                    40--48 px     32--38 px        700    1.05--1.15
  H2                    28--34 px     24--28 px   650--700          1.15
  H3                    20--24 px     19--22 px   600--650           1.2
  Body large            17--18 px     16--17 px   400--450     1.45--1.6
  Body                  14--16 px     14--16 px        400     1.45--1.6
  Label / nav           12--14 px     12--14 px   500--600           1.3
  Eyebrow               10--12 px     10--11 px   600--700           1.4
  Product price         14--16 px     14--16 px        600           1.2

### Typography behavior

-   Hero headline: bold, compact line height, maximum two or three lines
    depending on width.
-   Section headings: medium-bold, left aligned.
-   Eyebrows: uppercase, blue, letter-spaced; use sparingly.
-   Body copy: muted neutral, short line lengths and comfortable line
    height.
-   Product name: medium weight, high contrast.
-   Price: stronger emphasis than supporting product metadata.
-   Compare-at price: muted and struck through; do not make it more
    prominent than the current price.

Avoid excessive all-caps text. Use uppercase for short labels only.

------------------------------------------------------------------------

## 4. Spacing and layout system

### Grid and page container

The screenshot appears to use a centered content area with consistent
left and right gutters. Exact dimensions are not recoverable from the
supplied screenshot.

**\[RECOMMENDATION\]**

-   Maximum content width: 1280--1360 px.
-   Wide desktop page gutter: 40--56 px.
-   Standard desktop gutter: 32--40 px.
-   Tablet gutter: 24--32 px.
-   Mobile gutter: 16--20 px.
-   Section spacing desktop: 40--64 px.
-   Section spacing mobile: 28--40 px.
-   Header height desktop: approximately 64--76 px.
-   Header height mobile: approximately 60--68 px.

### Spacing scale

Use a consistent 4 px base unit:

  Token          Value
  ------------ -------
  `space-1`       4 px
  `space-2`       8 px
  `space-3`      12 px
  `space-4`      16 px
  `space-5`      20 px
  `space-6`      24 px
  `space-8`      32 px
  `space-10`     40 px
  `space-12`     48 px
  `space-16`     64 px
  `space-20`     80 px
  `space-24`     96 px

### Alignment principles

-   Align logo, hero text, section headings and product grids to a
    shared content edge.
-   Keep section headings and View All actions on the same horizontal
    line.
-   Maintain consistent gutters between cards.
-   Align product names and prices consistently across a row.
-   Avoid arbitrary one-off spacing values when a spacing token works.

------------------------------------------------------------------------

## 5. Page structure and section layouts

### Recommended homepage sequence

The screenshot's section order is a strong starting point. Retain the
broad rhythm while ensuring every section has a clear purpose.

#### 5.1 Header

-   Brand mark at left.
-   Primary navigation centered or slightly left of center.
-   Search, account and cart actions at right.
-   Transparent or dark surface that visually merges with the page
    background.
-   Optional thin bottom border only if needed for separation.

#### 5.2 Hero: product-led campaign

**Visible reference:** "TECHNOLOGY FOR LIFE" eyebrow, "Upgrade Your
World" headline, supporting sentence, Shop Now primary CTA, Explore
Deals secondary CTA, large headphones render and glowing product
platform.

**Recommended composition:** - Two-column desktop hero: copy on the
left, product visual on the right. - Keep the product image large and
visually dominant. - Use a soft radial blue glow behind the product, not
behind all text. - Keep headline concise and benefit-oriented. - Primary
CTA should lead to the most relevant collection or campaign. - Secondary
CTA should lead to a deals or discovery page. - Add a small
campaign/eyebrow label above the headline.

**\[ESTIMATE\]** The screenshot's hero occupies roughly the upper
quarter to third of the visible page. Treat this as visual guidance, not
a fixed height.

#### 5.3 Trust and service strip

Four visible benefits: - Free Shipping --- threshold condition shown. -
Secure Checkout --- secure payment reassurance. - Easy Returns ---
return window. - Expert Support --- support availability.

Design: - Four equal desktop columns. - Icon above or beside short title
and supporting line. - Vertical separators on wide screens. - Use a
subtle elevated dark panel with border and rounded corners. - On mobile,
convert to a 2 × 2 grid or horizontally scrollable strip with clear
affordance.

Trust copy must reflect actual store policies. Do not promise free
shipping, a 30-day return policy or 24/7 support unless those services
are genuinely offered.

#### 5.4 Shop by Category

**Visible reference:** six category cards with imagery, labels and a
View All action.

Design: - Section heading left; View All right. - Desktop: six equal
cards when space allows. - Tablet: three columns or a horizontal
carousel. - Mobile: two columns or a swipeable row. - Image occupies the
majority of each card. - Label anchored consistently at the bottom. -
Use a consistent image ratio and neutral dark card surface.

Recommended categories should reflect the actual catalogue. The
reference shows Smartphones, Laptops, Audio, Wearables, Accessories and
Smart Home.

#### 5.5 Featured Products

**Visible reference:** four product cards with badges, product imagery,
names, prices and circular quick-action controls.

Design: - Desktop: four columns at wide widths; three columns at
intermediate widths. - Tablet: two columns. - Mobile: two columns if
product imagery and text remain legible; otherwise one column or
horizontal carousel. - Product image region should have a consistent
height and fit. - Product name, price and optional comparison price
should align. - Badges sit at the upper-left of the image region. -
Quick add/cart control should be clearly labelled for assistive
technology and have a sufficiently large touch target. - Product cards
should link to the product detail page; quick add should be a separate
action.

#### 5.6 Brand service / protection campaign

**Visible reference:** NOVATEK Care+ banner with headline, explanatory
copy, CTA and shield/device artwork.

Design: - Wide horizontal campaign panel. - Copy on one side,
illustration/product montage on the other. - Deep navy surface with
controlled blue radial lighting. - Clear headline, short copy and one
CTA. - On mobile, stack copy above visual or use a compact visual crop
without hiding the message.

Adapt the service name to the new brand and only advertise real
warranty, protection or support plans.

#### 5.7 Secondary benefit cards

**Visible reference:** Trade-In & Save, Flexible Payments, Gift Cards
and Student Discounts.

Design: - Four cards on desktop. - Two columns on tablet and mobile, or
a horizontal list if content is compact. - Simple line icon, short
heading and one explanatory sentence. - Each card should lead to a
relevant information page if it represents a real service.

#### 5.8 Footer (not visible in screenshot)

The screenshot does not show the footer. Add a complete, practical
footer as a **\[RECOMMENDATION\]**: - Brand summary and social links. -
Shop/category links. - Customer support and order help. - About/company
links. - Shipping, returns, privacy and terms. - Newsletter only if it
has a clear value proposition. - Payment and accepted method indicators
where accurate. - Copyright and regional/legal details.

------------------------------------------------------------------------

## 6. Navigation and header design

### Desktop header

**Visible:** logo at left; Shop, Categories, New Arrivals, Deals and
Support links; search, account and bag icons at right.

**Recommended behavior:** - Keep the header compact and persistent if it
improves browsing. - Use clear active and hover states. - Search opens a
search panel or dedicated search page. - Account opens sign-in/account
entry. - Bag opens a cart drawer or cart page. - Categories may open a
structured mega menu on desktop if the catalogue is broad. - Do not hide
essential category discovery behind an unfamiliar interaction.

### Mobile header

-   Brand mark on left.
-   Search and cart icons visible where space allows.
-   Menu button opens a full-height drawer or clear navigation panel.
-   Account can live inside the menu if header space is limited.
-   Keep cart quantity visible when useful.
-   Ensure close controls and menu items are touch-friendly.

### Navigation labels

Use short, familiar labels. "Shop" and "Categories" may overlap; define
their destinations clearly. Avoid a menu that contains multiple links to
the same catalogue experience without meaningful distinction.

### Search experience

**\[RECOMMENDATION\]** - Prominent input with visible search icon and
clear label. - Search suggestions grouped by products, categories and
popular searches where data supports it. - Show an empty state and
no-results state. - Support keyboard navigation and Escape to close
overlays. - Preserve the entered query when navigating back from a
result.

------------------------------------------------------------------------

## 7. Product cards and product display system

### Card anatomy

1.  Image/media region.
2.  Optional status badge: New, Best Seller, Sale or Limited.
3.  Product name.
4.  Current price.
5.  Optional compare-at price or price range.
6.  Optional rating/review count if genuine.
7.  Quick add or cart action.
8.  Optional color/variant indicators when meaningful.

### Visual specification

These dimensions are **\[RECOMMENDATION\]**: - Card radius: 12--16 px. -
Card border: 1 px subtle dark-neutral border. - Card surface:
`#111823`. - Image region: approximately 1:1 or 4:5 depending on product
type. - Internal padding: 12--16 px. - Grid gap: 12--20 px. - Badge
radius: pill or 6--8 px rounded rectangle. - Quick action: 36--44 px
visual control, with a 44 × 44 px minimum interactive target.

### Image treatment

-   Use clean, high-resolution product images.
-   Prefer consistent camera angle and lighting within a category.
-   Use `object-fit: contain` for isolated electronics product renders.
-   Use `object-fit: cover` for lifestyle or campaign imagery.
-   Keep the media background consistent across product cards.
-   Do not crop essential product edges, ports, straps or accessories.
-   Provide a second image on hover only when a useful alternate angle
    exists.

### Price hierarchy

-   Current price: primary and high contrast.
-   Compare-at price: muted and struck through.
-   Discount: optional, concise and truthful.
-   Currency and tax/shipping details must be clear for the target
    market.

### Card interactions

**\[INFERRED / RECOMMENDATION\]** - Hover: slight surface lift or border
brightening. - Product image: subtle scale (approximately 1.02--1.04). -
Quick action: appear or strengthen on hover for pointer devices, but
remain available to keyboard and touch users. - Click card: opens
product details. - Quick add: updates cart feedback without accidentally
navigating away. - Provide loading, success, out-of-stock and error
states.

------------------------------------------------------------------------

## 8. Buttons, badges, icons and UI components

### Buttons

#### Primary

-   Blue fill.
-   White label.
-   Rounded pill or rounded rectangle.
-   Medium/semi-bold label.
-   Optional trailing arrow for campaign actions.
-   Visible hover, pressed, disabled and focus states.

#### Secondary

-   Transparent or dark surface.
-   White or high-contrast label.
-   Subtle border or no border depending on placement.
-   Should remain visually secondary to the primary action.

#### Tertiary / text action

-   Text with optional arrow or underline.
-   Used for View All, Learn More and low-emphasis navigation.

**\[ESTIMATE\]** The reference primary CTA looks pill-shaped,
approximately 40--48 px tall in the displayed screenshot. Use responsive
sizing rather than matching the screenshot pixel-for-pixel.

### Badges

Visible examples: - New: blue. - Best Seller: warm orange. - Sale:
green.

Recommended: - Use compact text labels. - Keep badge placement
consistent. - Never rely on color alone. - Avoid placing multiple badges
on one card unless genuinely necessary.

### Icons

-   Use one consistent line-icon family.
-   Preferred style: thin-to-medium stroke, rounded joins, simple
    silhouettes.
-   Use blue for selected or emphasized icons; neutral light grey for
    ordinary utility icons.
-   Maintain consistent visual size and optical alignment.
-   Provide accessible names for icon-only controls.
-   Do not mix filled, outlined and multicolor icon styles without a
    system.

### Component states

Every interactive component should define: - Default. - Hover (pointer
only). - Focus-visible. - Active/pressed. - Disabled. - Loading. -
Success or error where relevant.

------------------------------------------------------------------------

## 9. Backgrounds, gradients, shadows, glass effects and depth

### Background layers

1.  Base page: near-black navy.
2.  Section surface: slightly lighter navy.
3.  Cards: charcoal/navy surface with thin border.
4.  Raised panels: slightly lighter surface and stronger border.
5.  Hero/campaign artwork: radial blue light behind product photography.

### Shadows and glow

The screenshot suggests controlled depth rather than heavy drop shadows.

**\[RECOMMENDATION\]** - Use soft, low-opacity shadows for elevated
panels. - Use a subtle blue glow only around hero/campaign product
art. - Keep product cards mostly flat; rely on border and surface
contrast. - Avoid bright neon outlines on every card. - Use glow as a
visual focal point, not as a substitute for hierarchy.

### Glassmorphism

No strong glassmorphism is clearly visible in the screenshot. The trust
strip and cards appear as opaque or near-opaque dark surfaces.

Recommendation: - Do not make glassmorphism a core visual language. - If
used, reserve translucent blur for a sticky header, dropdown or cart
overlay. - Ensure text remains legible and the effect does not reduce
contrast. - Avoid blur-heavy panels behind dense content.

### Corner radius system

Suggested tokens: - Small controls: 8 px. - Inputs and compact cards:
10--12 px. - Product/category cards: 12--16 px. - Large campaign panels:
16--20 px. - Pill buttons/badges: 999 px.

These are recommendations, not measured source values.

------------------------------------------------------------------------

## 10. Animation and interaction specifications

The screenshot is static; no animation can be confirmed. The following
are **\[RECOMMENDATION\]** behaviors designed to complement its
restrained premium aesthetic.

### Motion principles

-   Motion should explain state, add feedback or guide attention.
-   Keep transitions quick and smooth.
-   Avoid long entrance animations that delay shopping.
-   Respect reduced-motion preferences.
-   Do not animate every element as it enters the viewport.

### Suggested motion tokens

  Token           Duration Easing               Use
  ---------- ------------- -------------------- -----------------------------
  Micro        120--160 ms ease-out             Icon/button feedback
  Fast         160--220 ms ease-out             Hover and focus transitions
  Standard     220--320 ms ease-in-out          Drawers, dropdowns
  Emphasis     350--500 ms custom smooth ease   Hero/campaign reveal

### Recommended interactions

1.  **Header:** subtle background/border change on scroll if sticky.
2.  **Navigation:** underline, color or surface transition on
    hover/focus.
3.  **Mega menu:** short fade/slide with clear focus management.
4.  **Hero:** gentle staggered entrance on first load; do not block CTA
    interaction.
5.  **Product cards:** slight image scale and border/surface change on
    hover.
6.  **Quick add:** button loading state followed by cart confirmation.
7.  **Cart drawer:** slide in from the right on desktop and mobile, with
    overlay and focus management.
8.  **Category cards:** subtle image scale or accent border.
9.  **Search:** suggestion panel opens with a short fade/slide.
10. **Scroll reveals:** optional low-distance fade for selected sections
    only.

### Motion restrictions

-   No autoplaying distracting carousels.
-   No forced scroll hijacking.
-   No essential content revealed only on hover.
-   No motion that causes layout shifts.
-   Keep product images and text stable while loading.
-   Provide a reduced-motion mode that removes nonessential movement.

------------------------------------------------------------------------

## 11. Responsive design rules and breakpoints

The screenshot does not provide enough evidence to identify its actual
responsive breakpoints. The following are **\[RECOMMENDATION\]**
breakpoints to validate in real browser/device testing.

  ------------------------------------------------------------------------
  Name                                      Viewport Layout guidance
  --------------------- ---------------------------- ---------------------
  Small mobile                           320--374 px Compact
                                                     single/two-column
                                                     layouts; prioritize
                                                     readability

  Mobile                                 375--767 px Mobile navigation;
                                                     stacked hero; compact
                                                     grids

  Tablet                                768--1023 px Condensed navigation;
                                                     two/three-column
                                                     grids

  Desktop                              1024--1439 px Full navigation;
                                                     two-column hero; 3--4
                                                     product columns

  Wide desktop                              1440 px+ Max-width container;
                                                     generous gutters;
                                                     avoid excessive
                                                     stretching
  ------------------------------------------------------------------------

### Responsive behavior

-   Use a fluid container with a maximum width.
-   Avoid fixed page widths.
-   Scale hero typography with viewport width within defined limits.
-   Reposition hero product artwork below or beside the text depending
    on available width.
-   Allow category and product grids to change column count.
-   Prevent horizontal overflow.
-   Ensure buttons and controls remain usable at narrow widths.
-   Test long product names, large prices, missing imagery and
    translated content.

------------------------------------------------------------------------

## 12. Mobile-specific UI/UX behavior

Mobile should feel like a deliberately designed shopping experience, not
a compressed desktop.

### Header and navigation

-   Compact header with clear menu, search and cart actions.
-   Use a drawer or full-screen navigation sheet.
-   Keep cart access easy.
-   Use clear section labels and adequate spacing.

### Hero

-   Stack headline, description and CTAs in a clear reading order.
-   Show the hero product visual prominently without pushing the CTA too
    far down.
-   Avoid placing text over busy product imagery unless a reliable
    overlay guarantees contrast.

### Product/category browsing

-   Two-column product grid when card content remains readable.
-   One-column layout for dense comparison or list views.
-   Horizontal category chips or a swipeable category row are acceptable
    if discoverability is clear.
-   Filters should open in a bottom sheet or full-screen panel.
-   Display active filter count and provide a clear reset action.

### Cart and checkout

-   Use a clear cart summary.
-   Keep the primary checkout action visible without obscuring item
    details.
-   Use appropriately labelled form fields and mobile-friendly input
    types.
-   Show delivery cost, taxes and total before final confirmation.
-   Avoid requiring account creation before checkout unless business
    requirements demand it.

### Touch and gesture

-   Aim for at least 44 × 44 CSS px touch targets.
-   Do not make hover the only way to reveal an action.
-   Ensure horizontal carousels show a partial next card or another
    visual cue.
-   Avoid gesture-only controls without visible alternatives.

------------------------------------------------------------------------

## 13. Image and asset guidelines

### Product imagery

-   Use original or properly licensed product images.
-   Prefer transparent-background renders or clean studio images for
    isolated electronics.
-   Use consistent lighting, perspective and scale within a product
    category.
-   Supply multiple angles for products where detail affects purchase
    decisions.
-   Include lifestyle/context images on product detail pages.
-   Avoid mixing low-resolution thumbnails with crisp campaign artwork.

### Aspect ratio guidance

These are **\[RECOMMENDATION\]** values: - Category cards: 1:1 or 4:5. -
Product card media: 1:1 or 4:5, consistently per catalogue. - Product
detail gallery: 1:1 or 4:5 with alternate views. - Hero campaign: wide
composition, approximately 16:9 or a flexible 55/45 two-column layout. -
Service campaign banner: approximately 2.2:1 to 2.8:1 on desktop; stack
on mobile.

### Image treatment

-   Product renders: contain, centered, with breathing room.
-   Lifestyle imagery: cover, carefully art-directed.
-   Hero imagery: use a focal subject and controlled blue lighting.
-   Avoid excessive sharpening, artificial glow or overlays that obscure
    product details.
-   Use responsive image sizes and modern formats where supported.
-   Provide descriptive alt text for meaningful images; decorative
    images should not add redundant screen-reader noise.

### Brand assets

Create original: - Logo and symbol. - Wordmark. - Product photography
style. - Campaign art direction. - Iconography system. - Promotional
graphic templates.

Do not copy the NOVATEK logo, its exact product naming or proprietary
imagery.

------------------------------------------------------------------------

## 14. Component design specifications

The following component inventory defines the intended visual system and
responsibilities.

  -----------------------------------------------------------------------
  Component               Design requirements     Key states / behavior
  ----------------------- ----------------------- -----------------------
  SiteHeader              Dark surface, brand     Default, sticky, mobile
                          mark, nav and utility   drawer
                          actions                 

  BrandLogo               Original symbol and     Light/dark variants
                          wordmark                

  MainNavigation          Compact links with      Hover, focus, active
                          clear active state      

  SearchControl           Icon/input with         Empty, typing, results,
                          suggestion panel        no results

  AccountControl          Accessible account      Signed out/in
                          entry                   

  CartControl             Bag icon and optional   Empty, populated
                          quantity count          

  HeroSection             Large copy block and    Responsive stack,
                          product artwork         optional reveal

  PrimaryButton           Blue high-emphasis CTA  Hover, focus, pressed,
                                                  disabled, loading

  SecondaryButton         Neutral/outlined CTA    Hover, focus, pressed

  TrustStrip              Four benefits with      Desktop columns, mobile
                          icons and concise copy  grid

  SectionHeading          Title plus optional     Responsive alignment
                          action link             

  CategoryCard            Image, label and clear  Hover/focus/active
                          click target            

  ProductGrid             Responsive consistent   Loading, populated,
                          grid                    empty

  ProductCard             Media, badge, title,    Hover, focus, out of
                          price and action        stock

  ProductBadge            Compact status label    New, best seller, sale

  PriceDisplay            Current and optional    Regular, discounted,
                          compare-at price        range

  QuickAddButton          Separate action from    Idle, loading, added,
                          card navigation         error

  CampaignBanner          Copy and visual montage Responsive stack

  BenefitCard             Icon, title and short   Hover/focus if linked
                          supporting text         

  FilterPanel             Accessible filter       Closed, open, applied
                          groups                  

  SortControl             Clear sort selection    Default, selected

  CartDrawer              Cart lines, totals and  Empty, populated,
                          checkout action         loading

  NewsletterForm          Optional, concise       Idle, invalid, success
                          opt-in                  

  SiteFooter              Organized support,      Responsive columns
                          company and legal links 
  -----------------------------------------------------------------------

### Component consistency

-   Reuse the same button heights and radii across contexts.
-   Keep card borders and surface colors consistent.
-   Align icons optically with text.
-   Maintain consistent product image treatment.
-   Ensure each component works with keyboard and touch input.
-   Define empty, loading, error and success states before visual
    sign-off.

------------------------------------------------------------------------

## 15. Accessibility and usability guidelines

Accessibility is a core design requirement, not a finishing step.

### Visual accessibility

-   Verify text contrast against every surface and gradient.
-   Do not use low-contrast muted text for essential instructions.
-   Make keyboard focus visible.
-   Do not communicate status by color alone.
-   Avoid text embedded in images when it can be real text.
-   Support browser zoom and text resizing.

### Interaction accessibility

-   All navigation and controls must be keyboard accessible.
-   Icon-only buttons need accessible names.
-   Menus and drawers need correct focus handling.
-   Escape should close modal-like overlays where appropriate.
-   Focus should return to the triggering control after a drawer/dialog
    closes.
-   Form errors should be clearly identified and associated with fields.
-   Avoid hover-only functionality.

### Content and structure

-   Use a logical heading hierarchy.
-   Use descriptive link labels.
-   Give meaningful images useful alternative text.
-   Label form controls visibly.
-   Ensure product status, price and availability are available to
    assistive technology.
-   Use semantic controls for buttons, links, inputs and selection.

### Motion

-   Respect `prefers-reduced-motion`.
-   Avoid flashing or rapid repetitive motion.
-   Do not make animated movement essential to understanding content.

### Usability

-   Keep product price, key specifications, delivery and return
    information easy to find.
-   Make filters and sort controls understandable.
-   Clearly distinguish product navigation from quick add.
-   Show cart feedback after an item is added.
-   Make checkout costs transparent before order submission.
-   Avoid unnecessary steps and surprise fees.

------------------------------------------------------------------------

## 16. Frontend implementation recommendations

This section gives design-system and architecture guidance only; it
intentionally contains no website code.

### Design tokens

Create a single source of truth for: - Color tokens. - Typography
scale. - Spacing scale. - Radius scale. - Border colors and widths. -
Elevation/shadow levels. - Motion duration and easing. - Breakpoints and
container widths.

Avoid scattered one-off values. Document any intentional exceptions.

### Component architecture

Organize the interface into reusable groups: - Global shell: header,
navigation, footer and overlays. - Marketing sections: hero, trust
strip, campaign banners and benefits. - Catalogue: category cards,
product grid, product card, filters and sorting. - Commerce actions:
quick add, cart drawer, checkout actions. - Feedback: badges, alerts,
skeletons, empty states and toasts.

### State and interaction planning

Define expected states for: - Search. - Navigation menus. - Cart. -
Product variants. - Product availability. - Filters and sorting. - Form
validation. - Loading and network errors.

Visual behavior should remain consistent regardless of the eventual
technology stack.

### Performance-oriented design

-   Prioritize the hero image and above-the-fold content.
-   Avoid loading every below-the-fold image at full resolution
    immediately.
-   Reserve image dimensions to prevent layout shifts.
-   Avoid unnecessary animation libraries or oversized media.
-   Use optimized assets and responsive image delivery.
-   Keep interactions responsive on mid-range mobile devices.

### Commerce clarity

-   Product availability and pricing should be accurate.
-   Sale pricing should be transparent.
-   Delivery and returns messaging must match actual policies.
-   Checkout should clearly present totals and payment steps.
-   Security claims must be truthful and specific.

------------------------------------------------------------------------

## 17. Design quality checklist

Use this checklist during design review and before approving the visual
direction.

### Brand and visual identity

-   [ ] The brand has its own recognizable logo and identity.
-   [ ] The dark technology aesthetic feels premium rather than generic.
-   [ ] Blue is used as a deliberate accent, not everywhere.
-   [ ] Product imagery is consistent and high quality.
-   [ ] Typography hierarchy is clear.
-   [ ] The page has enough breathing room.

### Layout and hierarchy

-   [ ] Header navigation is understandable.
-   [ ] Hero headline and primary CTA are immediately visible.
-   [ ] Product and category sections have consistent alignment.
-   [ ] Product cards use consistent media dimensions.
-   [ ] Campaign banners have one clear message and action.
-   [ ] Footer includes useful customer and legal links.

### Components

-   [ ] Buttons have default, hover, focus, pressed and disabled states.
-   [ ] Badges are readable and truthful.
-   [ ] Icon style is consistent.
-   [ ] Product cards distinguish navigation from quick add.
-   [ ] Loading, empty and error states are designed.
-   [ ] Drawers and overlays have clear close controls.

### Responsive

-   [ ] Small mobile layout is intentionally designed.
-   [ ] Tablet layout is not simply stretched mobile.
-   [ ] Desktop content has a controlled maximum width.
-   [ ] No horizontal overflow occurs.
-   [ ] Text and controls remain legible at narrow widths.
-   [ ] Images crop or contain appropriately at each breakpoint.

### Accessibility and usability

-   [ ] Text and controls meet contrast requirements.
-   [ ] Keyboard focus is visible.
-   [ ] Icon-only controls have accessible names.
-   [ ] Touch targets are sufficiently large.
-   [ ] Reduced motion is respected.
-   [ ] Essential actions do not depend on hover.
-   [ ] Checkout costs and policies are transparent.

### Final visual polish

-   [ ] Spacing follows the documented scale.
-   [ ] Border and radius treatments are consistent.
-   [ ] Blue glow is restrained.
-   [ ] Animations feel smooth and purposeful.
-   [ ] No decorative effect reduces readability.
-   [ ] The design feels coherent across all pages.

------------------------------------------------------------------------

## 18. Implementation priorities

Prioritize the design work in this order. This is a design sequencing
recommendation, not a request to begin development.

### Priority 1 --- Establish the foundation

-   Confirm brand name, logo and product category.
-   Approve core palette and typography.
-   Define page container, spacing and responsive grid.
-   Define button, card, border and radius tokens.

### Priority 2 --- Approve the shopping experience

-   Header and navigation.
-   Hero and primary campaign.
-   Category discovery.
-   Product card and product grid.
-   Product detail information hierarchy.
-   Cart and checkout visual flow.

### Priority 3 --- Add brand differentiation

-   Product photography art direction.
-   Care/protection campaign.
-   Trade-in, payment or loyalty benefits where applicable.
-   Original iconography and branded illustrations.

### Priority 4 --- Refine interaction and responsiveness

-   Hover and focus states.
-   Search and navigation overlays.
-   Quick add and cart feedback.
-   Mobile menu, filters and cart behavior.
-   Motion and reduced-motion alternatives.

### Priority 5 --- Quality review

-   Accessibility and contrast review.
-   Responsive review across target viewport sizes.
-   Content and policy accuracy.
-   Image quality and performance review.
-   Complete the design checklist.

------------------------------------------------------------------------

## Final design direction

### Recommended summary

Build an **original premium dark-mode electronics storefront** with:

-   Near-black and midnight-navy foundations.
-   Electric-blue accent actions and restrained blue light effects.
-   Bold, clean sans-serif typography.
-   A spacious two-column product-led hero.
-   Four-item trust strip.
-   Six-category visual discovery section.
-   Four-column featured product grid on wide desktop.
-   A wide protection/service campaign.
-   Compact service-benefit cards.
-   A complete, transparent and accessible shopping flow.

### What to preserve from the reference

-   Dark premium atmosphere.
-   Blue-lit product storytelling.
-   Strong hero hierarchy.
-   Minimal navigation.
-   Image-led category cards.
-   Structured product cards.
-   Compact trust and service benefits.

### What to improve

-   Define a complete footer and all shopping states.
-   Make mobile behavior explicit rather than assuming the screenshot is
    responsive.
-   Improve keyboard, focus and screen-reader behavior.
-   Ensure quick-add and card navigation are separate.
-   Use truthful delivery, returns, warranty and support claims.
-   Add clear product specifications and availability.
-   Keep glow, gradients and animation restrained.
-   Create original branding and product imagery.

### Design approval gate

The design direction should be considered approved only when: 1. The
brand identity and product category are confirmed. 2. The color and
typography system is selected. 3. Homepage, listing, product detail,
cart and checkout layouts are reviewed. 4. Desktop and mobile behavior
are documented. 5. Core component states and accessibility requirements
are agreed. 6. The final moodboard and reference collection are
organized.

**This document is the design blueprint. It is not a claim that the
screenshot contains all of these behaviors, nor is it a copy of the
reference site. The final store should retain the reference's visual
character while expressing its own brand and delivering a complete,
usable shopping experience.**
