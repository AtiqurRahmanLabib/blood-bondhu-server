# Bangladesh Geocode Data

- **Source:** [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode) (recommended in Assignment 10 §16)
- **Files:**
  - `districts.json` — 64 Bangladesh districts (`id`, `division_id`, `name`, `bn_name`)
  - `upazilas.json` — 497 Bangladesh upazilas (`id`, `district_id`, `name`, `bn_name`)
- **Normalization:** Extracted from the upstream phpMyAdmin JSON export (`districts/districts.json`, `upazilas/upazilas.json`) into flat arrays for zero-latency runtime lookup and validation.
