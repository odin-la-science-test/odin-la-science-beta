/** BullMQ identifiers for the metadata-vacuum job (#110, AgDR-LOCAL-0008 / AgDR-0094). */
export const METADATA_VACUUM_QUEUE = 'metadata-vacuum';
export const METADATA_VACUUM_JOB = 'vacuum';
/** Stable scheduler id so `upsertJobScheduler` keeps exactly one nightly trigger. */
export const METADATA_VACUUM_SCHEDULER_ID = 'metadata-vacuum-nightly';
/** Nightly at 03:17 (off the round hour to avoid colliding with backup/cron peaks). */
export const METADATA_VACUUM_CRON = '17 3 * * *';
