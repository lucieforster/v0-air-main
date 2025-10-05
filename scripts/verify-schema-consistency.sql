-- Fixed RLS check to use pg_class instead of non-existent information_schema column
CREATE OR REPLACE FUNCTION verify_schema_consistency()
RETURNS TABLE(
  table_name TEXT,
  primary_key_column TEXT,
  foreign_key_columns TEXT[],
  rls_enabled BOOLEAN,
  policy_count INTEGER,
  index_count INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    t.table_name::TEXT,
    COALESCE(pk.column_name::TEXT, 'N/A') as primary_key_column,
    COALESCE(
      ARRAY(
        SELECT fk.column_name::TEXT 
        FROM information_schema.key_column_usage fk
        WHERE fk.table_name = t.table_name 
        AND fk.table_schema = 'public'
        AND fk.constraint_name IN (
          SELECT constraint_name 
          FROM information_schema.table_constraints tc
          WHERE tc.table_name = fk.table_name 
          AND tc.constraint_type = 'FOREIGN KEY'
        )
      ), 
      ARRAY[]::TEXT[]
    ) as foreign_key_columns,
    -- Use pg_class to check RLS status instead of information_schema
    COALESCE(c.relrowsecurity, false) as rls_enabled,
    (SELECT COUNT(*)::INTEGER FROM pg_policies WHERE tablename = t.table_name) as policy_count,
    (SELECT COUNT(*)::INTEGER FROM pg_indexes WHERE tablename = t.table_name AND schemaname = 'public') as index_count
  FROM information_schema.tables t
  -- Join with pg_class to get RLS information
  LEFT JOIN pg_class c ON c.relname = t.table_name AND c.relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  LEFT JOIN information_schema.key_column_usage pk ON (
    pk.table_name = t.table_name 
    AND pk.table_schema = 'public'
    AND pk.constraint_name IN (
      SELECT constraint_name 
      FROM information_schema.table_constraints tc
      WHERE tc.table_name = pk.table_name 
      AND tc.constraint_type = 'PRIMARY KEY'
    )
  )
  WHERE t.table_schema = 'public' 
  AND t.table_type = 'BASE TABLE'
  AND t.table_name IN ('profiles', 'user_settings', 'user_progress', 'onboarding_data', 'saved_sessions', 'saved_audio_files', 'weekly_progress')
  ORDER BY t.table_name;
END;
$$ LANGUAGE plpgsql;

-- Execute the verification
SELECT * FROM verify_schema_consistency();
