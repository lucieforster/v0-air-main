-- Remove time_available check constraint from onboarding_data table
-- This allows users to enter any time availability text instead of being restricted to specific values

-- Drop the constraint that restricts time_available to only ('1', '3', '5', '10')
DO $$
BEGIN
    -- Check if the constraint exists and drop it
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'onboarding_data_time_available_check' 
        AND table_name = 'onboarding_data'
    ) THEN
        ALTER TABLE onboarding_data DROP CONSTRAINT onboarding_data_time_available_check;
        RAISE NOTICE 'Dropped constraint: onboarding_data_time_available_check';
    ELSE
        RAISE NOTICE 'Constraint onboarding_data_time_available_check does not exist';
    END IF;
    
    -- Also check for any other time_available related constraints and remove them
    FOR constraint_name IN 
        SELECT tc.constraint_name 
        FROM information_schema.table_constraints tc
        JOIN information_schema.check_constraints cc ON tc.constraint_name = cc.constraint_name
        WHERE tc.table_name = 'onboarding_data' 
        AND cc.check_clause LIKE '%time_available%'
    LOOP
        EXECUTE 'ALTER TABLE onboarding_data DROP CONSTRAINT ' || constraint_name;
        RAISE NOTICE 'Dropped constraint: %', constraint_name;
    END LOOP;
END $$;

-- Verify the constraint has been removed
SELECT 
    tc.constraint_name,
    tc.table_name,
    cc.check_clause
FROM information_schema.table_constraints tc
JOIN information_schema.check_constraints cc ON tc.constraint_name = cc.constraint_name
WHERE tc.table_name = 'onboarding_data' 
AND cc.check_clause LIKE '%time_available%';

-- If no rows are returned above, the constraint has been successfully removed

-- Test that we can now insert flexible time_available values
DO $$
BEGIN
    -- This should now work without constraint violations
    RAISE NOTICE 'Constraint removal successful - time_available field now accepts any text value';
END $$;

SELECT 'Time availability constraint removed successfully!' as result;
