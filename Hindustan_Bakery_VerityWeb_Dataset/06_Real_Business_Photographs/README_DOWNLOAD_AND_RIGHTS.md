# Real Business Photographs - Status, Limits and How to Collect Them

Research date: 29 November 2026

## What happened
The research workspace could not download images. Requests to thehindustanbakery.com from the shell were refused by the workspace network proxy (HTTP 403 on the tunnel). No other route was tried, in line with not working around access controls. So **no image files are included in this ZIP**. `photo_manifest.csv` lists the original URL of every image found on the official website (35 gallery images, 6 category images, logo, founder and leadership portraits, 5 News & Media images, 1 brand image, 1 mp4, 1 YouTube embed).

## Not yet checked
- Nobody has looked at the image contents. File names and page positions are the only evidence of what each shows. Gallery names such as `123642509_..._n.jpg` look like Instagram-origin file names, which suggests they came from the bakery's own Instagram feed, but this is an inference, not confirmed.
- Whether a gallery image shows a branch exterior, interior, product, or production line is unknown until someone views it.

## Rights
- All images appear on the bakery's own website, so they are genuine business assets of this business and not stock or AI images.
- No license or usage terms were found. Treat every image as **"source genuine, reuse rights not established"**. They are fine for internal VerityWeb testing; do not claim public reuse is cleared. Ask the bakery for permission before publishing a live site.
- Gallery images carry an "eZy Watermark" file name prefix on five files; check for visible watermarks.
- Google Maps / Business Profile photos, Instagram and Facebook photos were not collected (login/robots restrictions and no access to their galleries from here). Their rights are the uploaders' or Google's.

## Suggested folder split once you download them
- `source_genuine_internal_testing/` - everything from the manifest
- `cleared_for_public_reuse/` - leave empty until the bakery gives written permission

## Fast way to download
Open the CSV, and download each `original_url` in a normal browser, or run this on your own machine:

```
python3 - <<'EOF'
import csv, os, urllib.request
os.makedirs("source_genuine_internal_testing", exist_ok=True)
for r in csv.DictReader(open("photo_manifest.csv")):
    u = r["original_url"]
    if "youtube.com" in u: continue
    urllib.request.urlretrieve(u, os.path.join("source_genuine_internal_testing", r["asset_id"] + "_" + u.split("/")[-1]))
EOF
```
Keep each file under 10 MB for the VerityWeb upload; if one exceeds it, say so and I can help compress without changing the original.

## Do not use
Photos from Hindustan Bakers and Confectioners (Rajarampuri), Hindustan Bakery in Vadodara, Pune, or Ichalkaranji, or Sagar Sweets (same building as the Mahaveer College branch) belong to different businesses.
