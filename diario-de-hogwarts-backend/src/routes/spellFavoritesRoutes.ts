import type { FastifyInstance } from 'fastify';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { database } from '../database/connection.js';
import { requireAuthentication } from '../modules/auth/authGuards.js';

interface FavoriteRow extends RowDataPacket {
  id: number;
  spellId: number | null;
  externalSource: string | null;
  externalSpellId: string | null;
  name: string | null;
  category: string | null;
  effect: string | null;
  createdAt: Date;
}

function isDuplicateEntryError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'ER_DUP_ENTRY'
  );
}

export async function spellFavoritesRoutes(server: FastifyInstance) {
  server.get(
    '/spells/favorites',
    { preHandler: requireAuthentication },
    async (request, reply) => {
      const user = request.session.get('user');

      if (!user) {
        return reply.status(401).send({ error: 'Sessão não autenticada.' });
      }

      const [rows] = await database.execute<FavoriteRow[]>(
        `SELECT
           f.id,
           f.spell_id AS spellId,
           f.external_source AS externalSource,
           f.external_spell_id AS externalSpellId,
           s.name,
           s.category,
           s.effect,
           f.created_at AS createdAt
         FROM spell_favorites f
         LEFT JOIN spells s ON s.id = f.spell_id
         WHERE f.user_id = ?
         ORDER BY f.created_at DESC`,
        [user.id]
      );

      return reply.status(200).send(
        rows.map((favorite) => ({
          id: String(favorite.id),
          spellId:
            favorite.spellId === null ? null : String(favorite.spellId),
          externalSource: favorite.externalSource,
          externalSpellId: favorite.externalSpellId,
          spell:
            favorite.spellId === null
              ? null
              : {
                  name: favorite.name,
                  category: favorite.category,
                  effect: favorite.effect
                },
          createdAt: favorite.createdAt
        }))
      );
    }
  );

  server.post(
    '/spells/favorites',
    { preHandler: requireAuthentication },
    async (request, reply) => {
      const user = request.session.get('user');

      if (!user) {
        return reply.status(401).send({ error: 'Sessão não autenticada.' });
      }

      const body = request.body as Record<string, unknown>;
      const hasSpellId =
        body.spellId !== undefined &&
        body.spellId !== null &&
        body.spellId !== '';

      let spellId: number | null = null;
      let externalSource: string | null = null;
      let externalSpellId: string | null = null;

      if (hasSpellId) {
        if (
          typeof body.spellId !== 'string' ||
          !/^[1-9]\d*$/.test(body.spellId) ||
          !Number.isSafeInteger(Number(body.spellId))
        ) {
          return reply.status(400).send({
            error: 'O ID do feitiço cadastrado é inválido.'
          });
        }

        if (body.externalSource || body.externalSpellId) {
          return reply.status(400).send({
            error: 'Envie o ID local ou os dados da API externa, não ambos.'
          });
        }

        spellId = Number(body.spellId);
      } else {
        externalSource =
          typeof body.externalSource === 'string'
            ? body.externalSource.trim()
            : null;
        externalSpellId =
          typeof body.externalSpellId === 'string'
            ? body.externalSpellId.trim()
            : null;

        if (!externalSource || !externalSpellId) {
          return reply.status(400).send({
            error: 'Informe o feitiço cadastrado ou sua origem e ID externo.'
          });
        }
      }

      try {
        const [result] = await database.execute<ResultSetHeader>(
          `INSERT INTO spell_favorites
             (user_id, spell_id, external_source, external_spell_id)
           VALUES (?, ?, ?, ?)`,
          [user.id, spellId, externalSource, externalSpellId]
        );

        return reply.status(201).send({
          id: String(result.insertId),
          spellId: spellId === null ? null : String(spellId),
          externalSource,
          externalSpellId
        });
      } catch (error) {
        if (isDuplicateEntryError(error)) {
          return reply.status(409).send({
            error: 'Esse feitiço já está nos favoritos.'
          });
        }

        throw error;
      }
    }
  );

  server.delete<{ Params: { id: string } }>(
    '/spells/favorites/:id',
    { preHandler: requireAuthentication },
    async (request, reply) => {
      const user = request.session.get('user');

      if (!user) {
        return reply.status(401).send({ error: 'Sessão não autenticada.' });
      }

      if (!/^[1-9]\d*$/.test(request.params.id)) {
        return reply.status(400).send({ error: 'ID de favorito inválido.' });
      }

      const [result] = await database.execute<ResultSetHeader>(
        `DELETE FROM spell_favorites
         WHERE id = ? AND user_id = ?`,
        [request.params.id, user.id]
      );

      if (result.affectedRows === 0) {
        return reply.status(404).send({
          error: 'Favorito não encontrado.'
        });
      }

      return reply.status(204).send();
    }
  );
}