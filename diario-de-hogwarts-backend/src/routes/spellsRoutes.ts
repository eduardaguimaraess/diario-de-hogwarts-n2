import type { FastifyInstance } from 'fastify';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { database } from '../database/connection.js';
import { requireAuthentication } from '../modules/auth/authGuards.js';

interface SpellRow extends RowDataPacket {
  id: number;
  name: string;
  category: string;
  effect: string;
  createdBy: number | null;
}

export async function spellsRoutes(server: FastifyInstance) {
  server.get(
    '/spells',
    { preHandler: requireAuthentication },
    async (_request, reply) => {
      const [rows] = await database.query<SpellRow[]>(
        `SELECT id, name, category, effect, created_by AS createdBy
         FROM spells
         ORDER BY id`
      );

      const spells = rows.map((spell) => ({
        ...spell,
        id: String(spell.id),
        createdBy:
          spell.createdBy === null ? null : String(spell.createdBy)
      }));

      return reply.status(200).send(spells);
    }
  );

  server.post(
    '/spells',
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
      const category =
        typeof body.category === 'string' ? body.category.trim() : '';
      const effect = typeof body.effect === 'string' ? body.effect.trim() : '';

      if (!name || !category || !effect) {
        return reply.status(400).send({
          error: 'Nome, categoria e efeito são obrigatórios.'
        });
      }

      if (name.length > 120 || category.length > 80) {
        return reply.status(400).send({
          error: 'Nome ou categoria excedem o tamanho permitido.'
        });
      }

      const [result] = await database.execute<ResultSetHeader>(
        `INSERT INTO spells (name, category, effect, created_by)
         VALUES (?, ?, ?, ?)`,
        [name, category, effect, user.id]
      );

      return reply.status(201).send({
        id: String(result.insertId),
        name,
        category,
        effect,
        createdBy: String(user.id)
      });
    }
  );
}