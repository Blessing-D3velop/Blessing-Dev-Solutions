# Switching to your custom domain later

Right now the site points to `https://blessing-dev-solutions-sxcb.vercel.app`. When `blessingdevsolution.co.za` is connected in Vercel and loads in your browser, do this:

1. In **index.html**, **sitemap.xml** and **robots.txt**, use Find and Replace (all occurrences):
   - find:    `https://blessing-dev-solutions-sxcb.vercel.app`
   - replace: `https://blessingdevsolution.co.za`
   (Leave the `muthivhi-portfolio.vercel.app` links alone. That is a different site.)
2. Redeploy.
3. In Google Search Console, add `https://blessingdevsolution.co.za` as a new property and verify it, then submit `sitemap.xml` and request indexing of the homepage.
4. In Vercel, set the custom domain as the primary domain so the vercel.app address redirects to it.
5. Test a link preview by sending your new address to yourself on WhatsApp.
