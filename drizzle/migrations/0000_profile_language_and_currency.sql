ALTER TABLE public.profiles ADD COLUMN language text;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_language_check CHECK (language IS NULL OR language IN ('en','fr','es'));
ALTER TABLE public.profiles ADD CONSTRAINT profiles_currency_check CHECK (currency IN ('USD','EUR'));

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  user_count INT;
  assigned_role app_role;
  meta_lang text;
BEGIN
  meta_lang := NEW.raw_user_meta_data->>'language';
  IF meta_lang IS NULL OR meta_lang NOT IN ('en','fr','es') THEN
    meta_lang := NULL;
  END IF;

  INSERT INTO public.profiles (id, email, display_name, language)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)), meta_lang);

  SELECT COUNT(*) INTO user_count FROM public.user_roles WHERE role = 'admin';
  IF user_count = 0 THEN
    assigned_role := 'admin';
    -- Also set notification_email to the first admin's email if not already set.
    UPDATE public.app_settings SET notification_email = NEW.email WHERE id = 1 AND notification_email IS NULL;
  ELSE
    assigned_role := 'user';
  END IF;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, assigned_role);
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_my_language(_lang text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF _lang NOT IN ('en','fr','es') THEN
    RAISE EXCEPTION 'Unsupported language';
  END IF;
  UPDATE public.profiles SET language = _lang WHERE id = auth.uid();
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.set_my_language(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_my_language(text) TO authenticated, service_role;