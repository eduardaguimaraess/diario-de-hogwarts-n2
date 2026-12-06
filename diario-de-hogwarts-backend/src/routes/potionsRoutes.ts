import type { FastifyInstance } from 'fastify';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { database } from '../database/connection.js';
import { requireAuthentication } from '../modules/auth/authGuards.js';

interface PotionRow extends RowDataPacket {
  id: number;
  name: string;
  difficulty: 'Iniciante' | 'Intermediário' | 'Avançado';
  effect: string;
  ingredients: string;
  createdBy: number | null;
}

const validDifficulties = [
  'Iniciante',
  'Intermediário',
  'Avançado'
] as const;

export async function potionsRoutes(server: FastifyInstance) {
  server.get(
    '/potions',
    { preHandler: requireAuthentication },
    async (_request, reply) => {
      const [rows] = await database.query<PotionRow[]>(
        `SELECT
           id,
           name,
           difficulty,
           effect,
           ingredients,
           created_by AS createdBy
         FROM potions
         ORDER BY id`
      );

      const potions = rows.map((potion) => ({
        ...potion,
        id: String(potion.id),
        createdBy:
          potion.createdBy === null ? null : String(potion.createdBy)
      }));

      return reply.status(200).send(potions);
    }
  );

  server.post(
    '/potions',
    { preHandler: requireAuthentication },
    async (request, reply) => {
      const user = request.session.get('user');

      if (!user) {
        return reply.status(401).send({
          error: 'Sessão não autenticada.'
        });
      }

      const body = request.body as Record<string, unknown>;

      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const effect = typeof body.effect === 'string' ? body.effect.trim() : '';
      const ingredients =
        typeof body.ingredients === 'string' && body.ingredients.trim()
          ? body.ingredients.trim()
          : 'Ingredientes secretos';

      const difficulty =
        typeof body.difficulty === 'string' && body.difficulty.trim()
          ? body.difficulty.trim()
          : 'Intermediário';

      if (!name || !effect) {
        return reply.status(400).send({
          error: 'Nome e efeito são obrigatórios.'
        });
      }

      if (name.length > 120) {
        return reply.status(400).send({
          error: 'O nome da poção excede 120 caracteres.'
        });
      }

      if (
        !validDifficulties.includes(
          difficulty as (typeof validDifficulties)[number]
        )
      ) {
        return reply.status(400).send({
          error: 'A dificuldade deve ser Iniciante, Intermediário ou Avançado.'
        });
      }

      const [result] = await database.execute<ResultSetHeader>(
        `INSERT INTO potions
           (name, difficulty, effect, ingredients, created_by)
         VALUES (?, ?, ?, ?, ?)`,
        [name, difficulty, effect, ingredients, user.id]
      );

      return reply.status(201).send({
        id: String(result.insertId),
        name,
        difficulty,
        effect,
        ingredients,
        createdBy: String(user.id)
      });
    }
  );
}