-- Last content both sides agreed on; the common ancestor for three-way merges.
ALTER TABLE file_sync_state ADD COLUMN base_source TEXT NOT NULL DEFAULT '';
