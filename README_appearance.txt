
Amjad Coffee - Ultimate Appearance Panel

Files added/updated:
- appearance.html : advanced theme editor with logo & slider upload, full color/font/layout controls
- style.css : updated with CSS variables for dynamic theming and admin styles
- script.js : now loads appearance settings on initMenu
- admin.html : link to appearance page added

Supabase requirements:
- Create a 'settings' table in public schema (single row id=1)
- Create a bucket 'product-images' in Supabase Storage (for logo/slider uploads)

Suggested SQL (run in Supabase SQL editor):
create table if not exists settings (
  id int primary key,
  show_slider boolean,
  logo_height int,
  logo_scale int,
  logo_position text,
  thumb_height int,
  title_size int,
  price_size int,
  bg_color text,
  accent_color text,
  text_color text,
  card_color text,
  font_family text,
  layout_mode text,
  logo_url text,
  slider_urls text[]
);
