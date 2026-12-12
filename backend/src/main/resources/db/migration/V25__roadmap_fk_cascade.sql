-- Align node-referencing foreign keys with V24.
--
-- V24 creates the roadmap tables with ON DELETE CASCADE, but this database
-- already had them: Hibernate (ddl-auto: update) created them first, without
-- cascade rules. CREATE TABLE IF NOT EXISTS therefore left the older FKs in
-- place, and deleting a roadmap (or re-importing a generated graph) failed with
-- "update or delete on table roadmap_nodes violates foreign key constraint".
--
-- This migration rewrites any remaining non-cascading FK that points at
-- roadmap_nodes or roadmap_phases, so fresh installs (already cascading) are
-- left untouched and existing installs match the schema V24 documents.

DO $$
DECLARE
    rec record;
BEGIN
    FOR rec IN
        SELECT c.conname,
               c.conrelid::regclass AS relation,
               a.attname AS column_name,
               c.confrelid::regclass AS referenced
        FROM pg_constraint c
        JOIN pg_attribute a
          ON a.attrelid = c.conrelid
         AND a.attnum = ANY (c.conkey)
        WHERE c.contype = 'f'
          AND c.confrelid IN ('roadmap_nodes'::regclass, 'roadmap_phases'::regclass)
          AND c.confdeltype <> 'c'
    LOOP
        EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', rec.relation, rec.conname);
        EXECUTE format(
            'ALTER TABLE %s ADD CONSTRAINT %I FOREIGN KEY (%I) REFERENCES %s (id) ON DELETE CASCADE',
            rec.relation, rec.conname, rec.column_name, rec.referenced);
    END LOOP;
END $$;
