# Plaskett Plates

[Try the experiment](https://coolcode.ca/plaskettplates/) · By Jeffrey Dyer

## Explore an orbit

<!-- coolcode:guide -->
Select Published phases and inspect plate 7282. Eight calendar days later, plate 7301 shows a change from +200.8 to −182.6 km/s in the helium line. Try 14.4 days on the last plate, then 14.39625 days. A small difference in period shifts that observation noticeably after more than 400 cycles.
<!-- /coolcode:guide -->

[Open plate 7301 directly](https://coolcode.ca/plaskettplates/?view=published&plate=7301&line=he&period=14.40000). Use a point, the date selector, arrow buttons or the plate table to change the selection. The timeline preserves the long gap in this sample. Points can coincide. Switch lines on plate 7213 to compare +93.2 and +203.8 km/s from the same exposure. Open view and Copy link capture the active settings.

## Evidence and calculation

The 1.8 m telescope at the Dominion Astrophysical Observatory in Saanich, near Victoria, BC, recorded photographic spectra of the binary system HD 47129. The [CSV](web/plates.csv) joins dates from [Table 1](https://nrc-publications.canada.ca/eng/view/ft/?id=a38f0dcb-b0fd-45cd-a3f8-34470ec1a8f2#page=5) by plate number to every row in [Table A2](https://nrc-publications.canada.ca/eng/view/ft/?id=a38f0dcb-b0fd-45cd-a3f8-34470ec1a8f2#page=23). Checked on 18 December 2026. The 19 plates span 29 December 1921 to 28 February 1939. Both velocity columns describe the brighter star. The source quotes estimated uncertainties of ±10 km/s. Plate 7302 has poor signal. Published precision is retained, including 194.27 for plate 7006 and −166.59 for plate 26726.

For trial periods of 13 through 16 days, the first observation anchors the plot at its published orbital phase. Let t be the tabulated heliocentric Julian date minus 2,400,000 and P the trial period. Plot the fractional part of 0.297 + (t − 23053.838) / P. Published phases instead come straight from Davidge, who used Linder et al. (2008). The gap for each plate is the smaller of the absolute phase difference and one minus that difference. The chart shows the unweighted average as a percentage of one orbit, including the anchor. This compares timing to a published reference. Velocities are independent of this calculation. Several periods can produce similar groupings. No unique solution or mass is inferred. The coloured strip illustrates velocity relative to zero. It represents neither an original scan nor calibrated spectral intensities.

© 2024 T. J. Davidge, [Old Dogs, New Tricks: Re-examining Photographic Spectra of Plaskett’s Star](https://doi.org/10.3847/1538-3881/ad9389), The Astronomical Journal 169, 46 (2025), DOI 10.3847/1538-3881/ad9389. Tables 1 and A2 adapted under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Adaptations include the CSV, date normalization, phase computations and charts. The article appeared online on 20 December 2024 in the January 2025 issue.

## Expand or customize

- Edit `setup` in `web/model.mjs` for defaults, presets, the fine adjustment step or the trial range. For example, set `initial.plate` to `'7213'` and `initial.line` to `'h'`. Use an existing plate identifier and one of `he` or `h`. Keep the initial period and trial hints inside the bounds. Update matching examples, descriptions, period labels and tests if the range or presets change.
- The historical edition is fixed. There is no scheduled job, external lookup, API key, guard or routine refresh. To verify a correction, download the NRC PDF above, run `pdftotext -layout article.pdf article.txt` and then `python3 scripts/check_paper.py article.txt`. Compare every mismatch visually against the original. Edit `web/plates.csv` only after review. Keep the header, exact IDs, ascending times, ISO calendar dates, phase in [0,1) and both velocities in km/s. Do not substitute Table A1 velocities. Retain prior editions in Git. For a different edition, review the date and velocity bounds, campaign labels, example rows, licence and ephemeris. Update the source attribution, edition metadata, tests and review date. A build alone cannot refresh the measurements.
- Run the checks below and preview the built page. Commit the reviewed changes and push to main. The existing Browser tool workflow tests and publishes through GitHub Pages. Verify the live example, both channels and source links. Follow the [CoolCode tool lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) for catalogue, guide, audit, edition review, operations inventory, Worker registry and sitemap.

## Local checks

Use Node 24, Python 3.12+ and a browser. The static build has no network dependencies. Playwright is needed only for the browser tests.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

The page reads one same-origin CSV. Calculations stay in tab memory. Share URLs include the public plate ID, line, trial period and view. The tool stores no preferences and requests no location. CoolCode shared navigation and the public tool counter load on the hosted site. Following a source link opens that publisher.
