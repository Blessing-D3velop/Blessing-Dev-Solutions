-- =====================================================================
-- RESTORE your original build packages and monthly plans (exactly as in your script.js).
-- Paste this WHOLE file into Supabase > SQL Editor > New query > Run.
--
-- BUILD PACKAGES: replaces whatever is there with your original three.
-- MONTHLY PLANS: puts the original names, descriptions and features back on
--   Basic / Growth / Premium and hides the extra "Business" plan.
--   Plan PRICES are not touched.
-- =====================================================================

begin;

delete from public.packages;

insert into public.packages (name, price, unit, description, features, featured, badge, sort_order) values
  ('Landing page', '1000 to R1500', 'once-off', 'A single, polished page that tells people who you are and how to contact you.', array['One-page responsive design','Services, gallery and contact sections','WhatsApp and call buttons','Domain connection and hosting setup','Basic on-page SEO','Delivered in about a week']::text[], false, NULL, 0),
  ('Booking and payments', 'R1,500 to R2500', 'once-off', 'A multi-section website where customers can book or pay you online.', array['Everything in Landing page','PayFast payment integration','Booking fees and deposits','Service tabs and packages','Photo gallery','Google Search Console indexing','Contact form and WhatsApp booking']::text[], true, 'Most chosen', 10),
  ('Full-stack website', 'From R2,500', 'minimum', 'A complete web app with a dashboard so you can manage your site yourself.', array['Everything in Booking and payments','Admin dashboard to manage content','Database for bookings, products or clients','Secure login for you and your team','Custom features built to your needs','Training on how to use your dashboard']::text[], false, NULL, 20);

update public.plans set
  name = 'Basic',
  description = 'Essential website care to keep your business website updated, accessible and properly maintained.',
  features = array['Website hosting and domain support','Routine website maintenance and updates','Basic on-page SEO checks','SEO title and meta description setup for up to 3 pages','Basic keyword optimisation for relevant business searches','Google Search Console setup assistance','Google indexing requests for new or updated pages','Basic website performance check','Mobile responsiveness checks','Up to 3 small website revisions per month','WhatsApp customer support']::text[],
  featured = false,
  badge = NULL,
  sort_order = 0,
  published = true
where id = 'basic';

update public.plans set
  name = 'Growth',
  description = 'A stronger SEO and maintenance package designed to improve your website''s search visibility and keep your online presence growing.',
  features = array['Everything included in Basic','Advanced on-page SEO optimisation','SEO titles and unique meta descriptions for up to 7 pages','Keyword research and keyword optimisation','Relevant search keyword targeting','Google Search Console performance monitoring','Google indexing requests and indexing issue checks','Monitoring of Google search impressions, clicks and average positions','Broken link and basic technical SEO checks','Website speed and Core Web Vitals performance checks','Image optimisation recommendations','Internal linking improvements','Monthly SEO and website performance report','Up to 7 small website revisions per month','Priority WhatsApp support']::text[],
  featured = true,
  badge = 'Best value',
  sort_order = 10,
  published = true
where id = 'growth';

update public.plans set
  name = 'Premium',
  description = 'Comprehensive website management and SEO support for businesses serious about strengthening their online presence.',
  features = array['Everything included in Growth','Advanced SEO optimisation across all existing website pages','Custom SEO titles and meta descriptions for all existing pages','Detailed keyword research and targeting strategy','Long-tail and location-based keyword optimisation','Advanced Google Search Console monitoring','Ongoing Google indexing checks and indexing requests','Technical SEO audits and issue resolution','Google Core Web Vitals and website speed optimisation','Image compression and loading performance improvements','Broken links, redirects and canonical URL checks','Structured data and schema markup where applicable','Google Business Profile optimisation assistance','Monthly SEO strategy and performance report','Competitor and keyword visibility checks','Up to 12 website revisions per month','Up to 2 small content or section updates per month','Priority website maintenance and troubleshooting','Security checks and available backup support','Priority WhatsApp support']::text[],
  featured = false,
  badge = NULL,
  sort_order = 20,
  published = true
where id = 'premium';

-- The fourth plan I added is hidden, not deleted.
update public.plans set published = false where id = 'business';

commit;
