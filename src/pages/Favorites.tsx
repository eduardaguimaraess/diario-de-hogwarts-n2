import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getSpellFavorites,
  getSpellById,
  removeSpellFavorite
} from '../services/api';
import type { SpellFavorite } from '../services/api';
import { Star, Loader2, ChevronRight, BookmarkCheck } from 'lucide-react';

interface FavoriteDisplayItem {
  favoriteId: string;
  name: string;
  category: string | null;
  effect: string | null;
  incantation: string | null;
  externalSource: string | null;
  externalSpellId: string | null;
}

export function Favorites() {
  const [favoriteSpells, setFavoriteSpells] =
    useState<FavoriteDisplayItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadFavorites() {
      try {
        setLoading(true);

        const favorites = await getSpellFavorites();

        const displayItems = await Promise.all(
          favorites.map(
            async (
              favorite: SpellFavorite
            ): Promise<FavoriteDisplayItem | null> => {
              if (favorite.spellId && favorite.spell) {
                return {
                  favoriteId: favorite.id,
                  name: favorite.spell.name ?? 'Feitiço cadastrado',
                  category: favorite.spell.category,
                  effect: favorite.spell.effect,
                  incantation: null,
                  externalSource: null,
                  externalSpellId: null
                };
              }

              if (
                favorite.externalSource === 'potterdb' &&
                favorite.externalSpellId
              ) {
                try {
                  const spell = await getSpellById(
                    favorite.externalSpellId
                  );

                  return {
                    favoriteId: favorite.id,
                    name: spell.attributes.name,
                    category: spell.attributes.category,
                    effect: spell.attributes.effect,
                    incantation: spell.attributes.incantation,
                    externalSource: favorite.externalSource,
                    externalSpellId: favorite.externalSpellId
                  };
                } catch {
                  return {
                    favoriteId: favorite.id,
                    name: `Feitiço ${favorite.externalSpellId}`,
                    category: null,
                    effect: 'Os detalhes deste feitiço estão indisponíveis.',
                    incantation: null,
                    externalSource: favorite.externalSource,
                    externalSpellId: favorite.externalSpellId
                  };
                }
              }

              return null;
            }
          )
        );

        if (!cancelled) {
          setFavoriteSpells(
            displayItems.filter(
              (item): item is FavoriteDisplayItem => item !== null
            )
          );
        }
      } catch (err) {
        if (!cancelled) {
          alert(
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar os favoritos.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadFavorites();

    return () => {
      cancelled = true;
    };
  }, []);

  async function removeFavorite(favoriteId: string) {
    try {
      await removeSpellFavorite(favoriteId);

      setFavoriteSpells((current) =>
        current.filter((spell) => spell.favoriteId !== favoriteId)
      );
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : 'Não foi possível remover o favorito.'
      );
    }
  }

  if (loading) {
    return (
      <div
        style={{
          padding: '5rem',
          textAlign: 'center',
          color: 'var(--color-lavender)'
        }}
      >
        <Loader2
          className="animate-spin"
          size={36}
          style={{ marginBottom: '1rem' }}
        />
        <p style={{ fontSize: '0.95rem' }}>
          Buscando feitiços favoritados...
        </p>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1
          style={{
            color: '#fff',
            fontSize: '1.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem'
          }}
        >
          <BookmarkCheck color="var(--color-lavender)" size={24} />
          Meu Livro de Feitiços
        </h1>

        <p
          style={{
            color: 'var(--color-lavender)',
            fontSize: '0.9rem',
            marginTop: '0.25rem'
          }}
        >
          Encantamentos salvos para consulta rápida de estudos (
          {favoriteSpells.length})
        </p>
      </div>

      {favoriteSpells.length === 0 ? (
        <div
          style={{
            backgroundColor: '#0b162c',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '3rem',
            textAlign: 'center'
          }}
        >
          <Star
            color="var(--color-lavender)"
            size={40}
            style={{ marginBottom: '1rem', opacity: 0.5 }}
          />

          <h3 style={{ color: '#fff', marginBottom: '0.5rem' }}>
            Nenhum feitiço favoritado ainda
          </h3>

          <p
            style={{
              color: 'var(--color-lavender)',
              fontSize: '0.9rem',
              marginBottom: '1.5rem'
            }}
          >
            Navegue pelo Grimório para favoritar seus encantamentos principais.
          </p>

          <Link
            to="/spells"
            style={{
              backgroundColor: 'var(--color-blue)',
              color: '#fff',
              padding: '0.75rem 1.25rem',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600
            }}
          >
            Explorar Grimório
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '1.25rem'
          }}
        >
          {favoriteSpells.map((spell) => (
            <div
              key={spell.favoriteId}
              style={{
                backgroundColor: '#0b162c',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: '0.5rem'
                  }}
                >
                  <h3
                    style={{
                      color: '#fff',
                      fontSize: '1.1rem',
                      margin: 0
                    }}
                  >
                    {spell.name}
                  </h3>

                  <button
                    type="button"
                    onClick={() => removeFavorite(spell.favoriteId)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#ff6b6b'
                    }}
                    title="Remover dos favoritos"
                    aria-label={`Remover ${spell.name} dos favoritos`}
                  >
                    <Star
                      size={18}
                      fill="var(--color-lavender)"
                      color="var(--color-lavender)"
                    />
                  </button>
                </div>

                {spell.category && (
                  <p
                    style={{
                      color: 'var(--color-lavender)',
                      fontSize: '0.8rem'
                    }}
                  >
                    {spell.category}
                  </p>
                )}

                {spell.incantation && (
                  <p
                    style={{
                      color: 'var(--color-teal-light)',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      marginBottom: '0.75rem'
                    }}
                  >
                    “{spell.incantation}”
                  </p>
                )}

                <p
                  style={{
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem',
                    lineHeight: '1.5',
                    opacity: 0.85
                  }}
                >
                  {spell.effect || 'Efeito não detalhado no registro.'}
                </p>
              </div>

              {spell.externalSource === 'potterdb' &&
                spell.externalSpellId && (
                  <Link
                    to={`/spells/${spell.externalSpellId}`}
                    style={{
                      marginTop: '1.25rem',
                      color: 'var(--color-blue)',
                      fontWeight: 600,
                      fontSize: '0.85rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.2rem'
                    }}
                  >
                    Ver detalhes do feitiço <ChevronRight size={14} />
                  </Link>
                )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}