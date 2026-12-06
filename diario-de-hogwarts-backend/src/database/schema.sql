/* DROP DATABASE IF EXISTS diario_hogwarts; */

CREATE DATABASE IF NOT EXISTS diario_hogwarts
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE diario_hogwarts;

-- Casas e pontuação atual.
CREATE TABLE IF NOT EXISTS houses (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  points INT NOT NULL DEFAULT 0,

  PRIMARY KEY (id),
  UNIQUE KEY uq_houses_name (name)
) ENGINE=InnoDB;

-- Contas de alunos e professores.
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student', 'teacher') NOT NULL,
  house VARCHAR(50) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_house (house),
  KEY idx_users_role_name (role, name),

  CONSTRAINT fk_users_house
    FOREIGN KEY (house) REFERENCES houses(name)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Grade de aulas; o vínculo com o professor é opcional
-- para preservar aulas sem uma conta associada.
CREATE TABLE IF NOT EXISTS schedule (
  id VARCHAR(30) NOT NULL,
  subject VARCHAR(100) NOT NULL,
  professor VARCHAR(100) NOT NULL,
  teacher_id BIGINT UNSIGNED NULL,
  classroom VARCHAR(100) NOT NULL,
  `time` VARCHAR(30) NOT NULL,
  dayOfWeek VARCHAR(30) NOT NULL,

  PRIMARY KEY (id),
  KEY idx_schedule_teacher_id (teacher_id),

  CONSTRAINT fk_schedule_teacher
    FOREIGN KEY (teacher_id) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Feitiços cadastrados na aplicação.
-- created_by identifica o usuário que fez o cadastro.
CREATE TABLE IF NOT EXISTS spells (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(80) NOT NULL,
  effect TEXT NOT NULL,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_spells_name (name),
  KEY idx_spells_category (category),
  KEY idx_spells_created_by (created_by),

  CONSTRAINT fk_spells_created_by
    FOREIGN KEY (created_by) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;

-- Poções cadastradas na aplicação.
-- created_by identifica o usuário que fez o cadastro.
CREATE TABLE IF NOT EXISTS potions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  difficulty ENUM('Iniciante', 'Intermediário', 'Avançado')
    NOT NULL DEFAULT 'Intermediário',
  effect TEXT NOT NULL,
  ingredients TEXT NOT NULL,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_potions_name (name),
  KEY idx_potions_difficulty (difficulty),
  KEY idx_potions_created_by (created_by),

  CONSTRAINT fk_potions_created_by
    FOREIGN KEY (created_by) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;

-- Favoritos de feitiços cadastrados localmente
-- ou encontrados em uma API externa.
CREATE TABLE IF NOT EXISTS spell_favorites (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  spell_id BIGINT UNSIGNED NULL,
  external_source VARCHAR(50) NULL,
  external_spell_id VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_favorite_custom_spell (user_id, spell_id),
  UNIQUE KEY uq_favorite_external_spell
    (user_id, external_source, external_spell_id),

  CONSTRAINT fk_favorites_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,

  CONSTRAINT fk_favorites_spell
    FOREIGN KEY (spell_id) REFERENCES spells(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Histórico de alterações na pontuação das casas.
CREATE TABLE IF NOT EXISTS house_point_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  house_id BIGINT UNSIGNED NOT NULL,
  awarded_by BIGINT UNSIGNED NOT NULL,
  points_delta INT NOT NULL,
  reason VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_point_events_house_date (house_id, created_at),
  KEY idx_point_events_awarded_by (awarded_by),

  CONSTRAINT fk_point_events_house
    FOREIGN KEY (house_id) REFERENCES houses(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,

  CONSTRAINT fk_point_events_user
    FOREIGN KEY (awarded_by) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;