# DDInter 2.0 data

The raw category CSVs in `raw/` are downloaded from the official [DDInter 2.0 download page](https://ddinter2.scbdd.com/download/). DDInter data is licensed CC BY-NC-SA 4.0; this local project use is for non-commercial academic work. Keep the attribution and share-alike/non-commercial terms with any derived dataset. Do not redistribute the data or use it commercially without checking the applicable terms.

## Source and coverage

- Attribution: DDInter 2.0, maintained by the Computational Biology & Drug Design group and collaborators. Research citation: Yi J. et al., “DDInter 2.0: an enhanced drug interaction resource with expanded data coverage, new interaction types, and improved user interface,” *Nucleic Acids Research* 53(D1), D1356–D1362 (2025), [doi:10.1093/nar/gkae726](https://doi.org/10.1093/nar/gkae726).
- Data release shown by the DDInter site: 2024-05-14.
- Retrieved: 2026-11-11.
- License: [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
- The official download page currently provides categories A, B, D, H, L, P, R and V. These files are a partial export. DDInter's current statistics page lists 302,516 DDI associations across the site; do not present this eight-file import as complete.
- The official site warns that its data can be incomplete or contain errors, and that no listed interaction is not proof of safety.

The downloaded CSVs contain only `DDInterID_A`, `Drug_A`, `DDInterID_B`, `Drug_B`, and `Level`. They do not provide profiles, interaction mechanisms, management recommendations, or source citations. Those fields stay empty unless a verified source supplies them; the importer does not synthesize clinical details.

## Download and import

Re-download the eight files from the official download page into `raw/` when refreshing the data. The raw CSVs are ignored by source control. From `backend/`, run `python scripts/import_ddinter.py --data-dir ../data/ddinter/raw` to validate and preview counts. Add `--apply` to import the files into the linked PostgreSQL database. Imports are idempotent and do not delete rows or overwrite any enriched evidence fields.
