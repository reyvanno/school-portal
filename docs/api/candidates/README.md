# Kandidat kontrak API

File di folder ini adalah kandidat/historis dan bukan kontrak aktif Academy. Kontrak Academy canonical 2.4.0 berada di [`../academy/openapi.yaml`](../academy/openapi.yaml); statusnya clone-only, belum deployment staging.

- [`openapi-2.2.0-itemized-fees-source-test.yaml`](openapi-2.2.0-itemized-fees-source-test.yaml): salinan file Academy lama yang sebelumnya menempati lokasi `docs/api/academy/openapi.yaml`; dipertahankan untuk provenance.

- [`openapi-uat-combined-20261130.yaml`](openapi-uat-combined-20261130.yaml): kandidat gabungan berstatus rancangan; lihat [audit kesiapan UAT](../../uat/frontend-readiness-audit.md).
# Candidate API documents

Files in this folder are provenance copies or historical candidates. They are not active contracts and must not be selected by frontend integrations without an explicit API documentation decision.

- `openapi-2.4.0-delivery-copy.yaml` is a byte-identical delivery copy of the canonical `../academy/openapi.yaml` (SHA-256 `B306812898CD26A551EA7855183BDE3733B7774756D4C3139263EDD3C7D2B07B`). Keep it only as source provenance; use the canonical file for work.
- `openapi-2.2.0-itemized-fees-source-test.yaml` and `openapi-uat-combined-20261130.yaml` are older candidates. They are not active Academy contracts.
- `openapi-uat-combined-duplicate-archive.yaml` is hash-identical to the combined candidate and is retained only as an archived duplicate for provenance.
