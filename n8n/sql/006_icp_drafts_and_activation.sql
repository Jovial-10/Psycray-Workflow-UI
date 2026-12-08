-- Phase 2.2 · ICP lifecycle: saved drafts, safe deletion of unused versions
-- Run once against the Neon database used by the n8n workflows. Safe to re-run.
-- Additive except for the version trigger (replaced, stricter on references)
-- and the archive foreign key (now cascades when an unused version is deleted).

-- Editable drafts. Unlike published versions they can be updated in place.
-- config_key is a fingerprint of the settings: two drafts can never hold the
-- same settings, so repeated clicks, refreshes or reopening can't duplicate one.
CREATE TABLE IF NOT EXISTS icp_drafts (
  id                   serial      PRIMARY KEY,
  profile_id           integer     NOT NULL REFERENCES icp_profiles (id),
  name                 text        NOT NULL,
  config               jsonb       NOT NULL,
  config_key           text        NOT NULL,
  based_on_version_id  integer     REFERENCES icp_config_versions (id) ON DELETE SET NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, config_key)
);

-- Published versions: never updated. Deleted only when nothing depends on
-- them: not version 1, not active, and not referenced by any saved or
-- historical score (those keep the settings needed to reproduce them).
CREATE OR REPLACE FUNCTION icp_config_versions_immutable() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'Published ICP versions are immutable; publish a new version instead';
  END IF;
  IF OLD.version = 1 THEN
    RAISE EXCEPTION 'The original ICP version (version 1) cannot be deleted';
  END IF;
  IF EXISTS (SELECT 1 FROM icp_profiles WHERE active_version_id = OLD.id) THEN
    RAISE EXCEPTION 'The active ICP version cannot be deleted';
  END IF;
  IF EXISTS (SELECT 1 FROM icp_score_history WHERE config_version_id = OLD.id OR config_version = OLD.label)
     OR EXISTS (SELECT 1 FROM company_research WHERE icp_breakdown->>'config_version' = OLD.label) THEN
    RAISE EXCEPTION 'ICP version % is used by saved scores; archive it instead', OLD.label;
  END IF;
  RETURN OLD;
END $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS icp_config_versions_no_change ON icp_config_versions;
CREATE TRIGGER icp_config_versions_no_change
  BEFORE UPDATE OR DELETE ON icp_config_versions
  FOR EACH ROW EXECUTE FUNCTION icp_config_versions_immutable();

-- Deleting an unused (possibly archived) version also removes its archive record
ALTER TABLE icp_version_archive DROP CONSTRAINT IF EXISTS icp_version_archive_version_id_fkey;
ALTER TABLE icp_version_archive
  ADD CONSTRAINT icp_version_archive_version_id_fkey
  FOREIGN KEY (version_id) REFERENCES icp_config_versions (id) ON DELETE CASCADE;
