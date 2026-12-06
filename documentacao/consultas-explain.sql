USE diario_hogwarts;

-- =========================================================
-- 1. Consulta de professores: plano ANTES do índice
-- A captura desse resultado serve como linha de base.
-- =========================================================

EXPLAIN
SELECT id, name
FROM users
WHERE role = 'teacher'
ORDER BY name;


-- =========================================================
-- 2. Busca paginada da grade por "Poções"
-- O plano mostra como o MySQL percorre schedule e users,
-- aplica o filtro e ordena os resultados.
-- =========================================================

EXPLAIN
SELECT
  s.id,
  s.subject,
  s.teacher_id AS teacherId,
  COALESCE(u.name, s.professor) AS professor,
  s.classroom,
  s.time,
  s.dayOfWeek
FROM schedule s
LEFT JOIN users u ON u.id = s.teacher_id
WHERE (
  'Poções' = ''
  OR s.subject LIKE '%Poções%'
  OR COALESCE(u.name, s.professor) LIKE '%Poções%'
)
ORDER BY s.id
LIMIT 10 OFFSET 0;


-- =========================================================
-- 3. Melhoria aplicada: índice para filtrar professores
-- Este comando já foi executado no banco.
-- Está comentado para evitar erro se o arquivo for executado
-- novamente: o índice já existe.
-- =========================================================

-- ALTER TABLE users
-- ADD INDEX idx_users_role_name (role, name);


-- =========================================================
-- 4. Consulta de professores: plano DEPOIS do índice
-- Compare este resultado com a primeira captura.
-- =========================================================

EXPLAIN
SELECT id, name
FROM users
WHERE role = 'teacher'
ORDER BY name;