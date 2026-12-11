CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  profile_name TEXT;
  registration_number TEXT;
  department_name TEXT;
  course_name TEXT;
  year_name TEXT;
BEGIN
  IF NULLIF(NEW.email, '') IS NULL THEN
    RAISE EXCEPTION 'A valid email is required to create a TeamSync profile.';
  END IF;

  profile_name := COALESCE(
    NULLIF(BTRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(BTRIM(NEW.raw_user_meta_data->>'name'), ''),
    SPLIT_PART(NEW.email, '@', 1)
  );

  INSERT INTO public.profiles (id, email, full_name, role, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    profile_name,
    'student',
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'avatar_url', ''),
      NULLIF(NEW.raw_user_meta_data->>'picture', '')
    )
  )
  ON CONFLICT (id) DO NOTHING;

  registration_number := NULLIF(BTRIM(NEW.raw_user_meta_data->>'registration_number'), '');
  department_name := NULLIF(BTRIM(NEW.raw_user_meta_data->>'department'), '');
  course_name := NULLIF(BTRIM(NEW.raw_user_meta_data->>'course'), '');
  year_name := NULLIF(BTRIM(NEW.raw_user_meta_data->>'academic_year'), '');

  IF registration_number IS NOT NULL
     AND department_name IS NOT NULL
     AND course_name IS NOT NULL
     AND year_name IS NOT NULL THEN
    INSERT INTO public.student_profiles (
      user_id,
      registration_number,
      department,
      course,
      academic_year
    )
    VALUES (
      NEW.id,
      UPPER(registration_number),
      department_name,
      course_name,
      year_name
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
