---
title: Subject Vocabulary Standard changelog
description: What changed in each published version of the Subject Vocabulary Standard, and how to upgrade.
---

# Changelog

Each version is published in its own `MAJOR.MINOR/` folder and stays there
unchanged; see [Versioning](spec.md#versioning).

## 0.10 (2026-11-28)

**Upgrade from 0.9 to 0.10.** The 0.9 adopter guard fails on current
PowerShell, and before that it only passed by downloading part of its schema.

### Fixed

- **The adopter guard fails on PowerShell 7.4.21, 7.5.12, 7.6.7 and later.**
  `check/Test-SubjectVocabulary.ps1` reported every register, valid or not, as

  ```text
  schema  The register breaks the JSON Schema: The JSON schema contains a reference that
  could not be resolved. External schema references are not supported by default, use the
  'FetchExternalReference' parameter to enable it.
  ```

  **Cause.** `subject-vocabulary.schema.json` takes its shared definitions
  from `scheme.schema.json`, through references such as
  `scheme.schema.json#/$defs/text`. Test-Json resolves such a reference from
  the URL of the schema's `$id`, never from the file beside it. From the
  PowerShell servicing releases of 2026-10-13 (7.4.21, 7.5.12 and 7.6.7) it no
  longer does so by default: it needs `-FetchExternalReference`, which
  downloads the referenced schema. Earlier releases (7.4.20, 7.5.11, 7.6.6 and
  before) fetched it unasked, so the 0.9 guard was never offline: on each run
  it downloaded `scheme.schema.json` from this site.

  **Fix.** The guard now builds one compound schema in memory from the vendored
  folder, with each sibling `*.schema.json` embedded under `$defs` with its own
  `$id` (JSON Schema 2020-12, section 9.3), and passes it to `Test-Json -Schema`.
  Every reference resolves inside it, so the guard reads only the files beside
  it and makes no network request on any PowerShell version. The published
  schema files are unchanged apart from their version, so other validators use
  them as before.

### Unchanged

- The schemas, the core scheme, the JSON-LD context, the examples, the
  resolver and the suggester, apart from the version they name.
- The guard's findings, their order (`register-load-failed`, `SV006`, `schema`,
  `SV001` to `SV009`), their messages, its exit codes (0 or 2) and its
  `-AsJson` output, apart from the version they name.

### Upgrade

1. Replace your vendored copy with the `subject-vocabulary/0.10/` folder, for
   example `schemas/vendor/subject-vocabulary/0.10/`, and delete the 0.9 copy.
2. Change the register's `$schema` to
   `https://jamie-clayton.github.io/githerd-rules/subject-vocabulary/0.10/subject-vocabulary.schema.json`.
   Nothing else in the register changes.
3. Point any workflow step at `0.10/check/Test-SubjectVocabulary.ps1`. A step
   that takes the version from the `$schema` pin needs no edit.

Version 0.9 stays published, byte for byte as released, for registers that
still pin it.

## 0.9 (2026-10-10)

First pre-release, for testing before 1.0.

---

Licensed Apache-2.0, see [LICENSE.md](../LICENSE.md).
