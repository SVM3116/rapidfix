# RapidFix Server Maintenance & Operational Scripts

This directory contains the production maintenance, storage auditing, and automated verification scripts for the RapidFix backend.

---

## Script Inventory & Categorization

| Script Name | Category | Operational Risk | Description |
| :--- | :--- | :---: | :--- |
| **`execute_stage_d_phase4.js`** | Migration Engine | **CRITICAL** | Production migration engine for updating 31 MongoDB file references from `/uploads/...` to `storage://...`. Features pre-execution backup and transaction journal. |
| **`restore_pre_migration.js`** | Database Recovery | **HIGH** | Emergency rollback utility. Reverts the 10 MongoDB records (1 Mechanic, 9 Requests) back to `/uploads/...` using `server/backups/stage_d_pre_migration_backup.json`. |
| **`backup_stage_d.js`** | Database Backup | **MEDIUM** | Exports full JSON snapshots of affected MongoDB collections into `server/backups/`. |
| **`check_storage_inventory.js`** | Storage Ops | **LOW (Read-Only)** | Audits live objects in Google Cloud Storage bucket `rapidfix-efafd.firebasestorage.app`. |
| **`inspect_storage_metadata.js`** | Storage Ops | **LOW (Read-Only)** | Inspects GCP object metadata, MIME types, and calculates streaming SHA-256 hashes. |
| **`verify_unmapped_stats.js`** | Storage Ops | **LOW (Read-Only)** | Analyzes file counts and duplicate hashes across the 180 unmapped local upload files. |
| **`compare_current_db_to_backup.js`** | Verification | **LOW (Read-Only)** | Diffs current MongoDB records against pre-migration baseline to verify reference integrity. |
| **`test_phase6_frontend_remediation.js`**| Verification | **LOW (Read-Only)** | Executes 5-scenario HTTP test verifying authenticated JWT streaming for cloud and local media. |
| **`audit_stage_e.js`** | Verification | **LOW (Read-Only)** | Automated repository auditor checking file inventories, credentials, and dependency locks. |

---

## Safety & Invocation Guidelines

> [!CAUTION]
> **CRITICAL & HIGH-RISK DATABASE SCRIPTS:**  
> `execute_stage_d_phase4.js` and `restore_pre_migration.js` perform write mutations on MongoDB.  
> - **NEVER** run these scripts without first verifying `server/backups/stage_d_pre_migration_backup.json`.  
> - Both scripts require an active `MONGODB_URI` connection in `.env`.  
> - They should only be invoked during scheduled maintenance windows with explicit supervisor authorization.

### Prerequisites
- Node.js v20+
- Root `.env` configured with valid `MONGODB_URI`
- Active Firebase Admin credentials in `server/config/serviceAccountKey.json` (for storage scripts)

### Example Invocations (Read-Only)
```bash
# Check live Firebase Storage bucket contents
node server/scripts/check_storage_inventory.js

# Compare current database state to backup snapshot
node server/scripts/compare_current_db_to_backup.js

# Verify authenticated HTTP media streaming
node server/scripts/test_phase6_frontend_remediation.js
```

---

## Historical & Archived Scripts

The 10 historical prototype migration and temporary debugging scripts (`audit_stage_d_phase5.js`, `verify_stage_c_full_http.js`, `verify_stage_c_live.js`, `reconcile_stage_d_phase3.js`, `preflight_stage_d.js`, `extract_prompt.js`, etc.) have been safely archived outside the Git repository at:  
`C:\Users\oneru\Desktop\rapidfix-cleanup-archive\maintenance-scripts\`  
Accompanied by `SCRIPTS_INVENTORY.json` for long-term auditability.
