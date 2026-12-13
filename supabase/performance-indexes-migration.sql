-- ============================================================================
-- 파일 경로: supabase/performance-indexes-migration.sql
-- 한밭중고전자(hanbat-mall) 쿼리 성능·인덱스 정렬 및 풀스캔 제거 마이그레이션
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

-- 1. increment_product_views PK uuid 캐스팅 수정 (id::text 풀스캔 -> products_pkey Index Scan)
CREATE OR REPLACE FUNCTION public.increment_product_views(target_id text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uuid uuid;
  v_new_views integer;
BEGIN
  BEGIN
    v_uuid := target_id::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    RETURN NULL;
  END;

  UPDATE public.products
  SET views = COALESCE(views, 0) + 1
  WHERE id = v_uuid
  RETURNING views INTO v_new_views;

  RETURN v_new_views;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_product_views(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_product_views(text) TO service_role;

-- 2. products 실제 쿼리 패턴 정렬 부분 인덱스
CREATE INDEX IF NOT EXISTS idx_products_active_created
  ON public.products (created_at DESC)
  WHERE category IS DISTINCT FROM '배송인증' AND status IS DISTINCT FROM '검수대기';

CREATE INDEX IF NOT EXISTS idx_products_sellable_created
  ON public.products (created_at DESC)
  WHERE category IS DISTINCT FROM '배송인증'
    AND status IS DISTINCT FROM '검수대기'
    AND status IS DISTINCT FROM '판매완료';

CREATE INDEX IF NOT EXISTS idx_products_sold_created
  ON public.products (created_at ASC)
  WHERE status = '판매완료' AND category IS DISTINCT FROM '배송인증';

CREATE INDEX IF NOT EXISTS idx_products_delivery_created
  ON public.products (created_at DESC)
  WHERE category = '배송인증';

-- 3. purchase_requests 공개 목록·최근 문의용 인덱스
CREATE INDEX IF NOT EXISTS idx_purchase_requests_created_at
  ON public.purchase_requests (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_purchase_requests_public_regular_created
  ON public.purchase_requests (created_at DESC)
  WHERE is_notice IS NULL OR is_notice = false;

-- 4. telegram_inbox_photos 채팅방·상태별 인덱스
CREATE INDEX IF NOT EXISTS idx_telegram_inbox_processing_chat
  ON public.telegram_inbox_photos (chat_id)
  WHERE status = 'processing';

CREATE INDEX IF NOT EXISTS idx_telegram_inbox_pending_chat_order
  ON public.telegram_inbox_photos (chat_id, taken_at ASC, message_id ASC, sort_order ASC)
  WHERE status = 'pending';

-- 5. 스토리지 참조 검색용 GIN 트라이그램/배열 인덱스 및 get_referenced_storage_paths 최적화
CREATE INDEX IF NOT EXISTS idx_products_image_url_trgm
  ON public.products USING gin (image_url extensions.gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_purchase_requests_image_url_trgm
  ON public.purchase_requests USING gin (image_url extensions.gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_purchase_requests_images_gin
  ON public.purchase_requests USING gin (images);

CREATE OR REPLACE FUNCTION public.get_referenced_storage_paths(
  p_paths text[],
  p_exclude_inquiry_id text DEFAULT NULL
)
RETURNS text[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_exclude_uuid uuid;
  v_result text[];
BEGIN
  IF p_exclude_inquiry_id IS NOT NULL AND p_exclude_inquiry_id <> '' THEN
    BEGIN
      v_exclude_uuid := p_exclude_inquiry_id::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
      v_exclude_uuid := NULL;
    END;
  END IF;

  SELECT COALESCE(array_agg(DISTINCT target_path), ARRAY[]::text[])
  INTO v_result
  FROM unnest(COALESCE(p_paths, ARRAY[]::text[])) AS target_path
  WHERE EXISTS (
    SELECT 1
    FROM public.products p
    WHERE p.image_url ILIKE '%' || replace(replace(replace(target_path, '\', '\\'), '%', '\%'), '_', '\_') || '%'
  )
  OR EXISTS (
    SELECT 1
    FROM public.purchase_requests pr
    WHERE (v_exclude_uuid IS NULL OR pr.id <> v_exclude_uuid)
      AND (
        pr.image_url ILIKE '%' || replace(replace(replace(target_path, '\', '\\'), '%', '\%'), '_', '\_') || '%'
        OR EXISTS (
          SELECT 1
          FROM unnest(COALESCE(pr.images, ARRAY[]::text[])) AS img
          WHERE img ILIKE '%' || replace(replace(replace(target_path, '\', '\\'), '%', '\%'), '_', '\_') || '%'
        )
      )
  );

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_referenced_storage_paths(text[], text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_referenced_storage_paths(text[], text) TO service_role;
