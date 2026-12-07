import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import { AppIcon } from '../../../shared/ui/AppIcon';
import { WorkoutShell } from '../../../shared/ui/WorkoutShell';

import {
  articles,
  articleCategories,
} from '../model/articlesData';

import type {
  ArticleCategory,
  ArticleFilter,
} from '../model/articlesData';

const categoryIcons = {
  'Техника': 'actions',
  'Прогресс': 'chart-no-axes-combined',
  'Восстановление': 'calendar-days',
} as const;

function ArticleIcon({
  category,
}: {
  category: ArticleCategory;
}) {
  return (
    <Box
      sx={{
        width: 48,
        height: 48,
        borderRadius: '14px',
        bgcolor: '#314D36',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      <AppIcon
        name={categoryIcons[category]}
        size={25}
      />
    </Box>
  );
}

export function ActionsPage() {
  const navigate = useNavigate();

  const [category, setCategory] =
    useState<ArticleFilter>('Все');

  const featuredArticle = articles.find(
    article => article.featured,
  );

  const showFeatured =
    featuredArticle && category === 'Все';

  const filteredArticles = articles.filter(article => {
    if (category === 'Все') {
      return !article.featured;
    }

    return article.category === category;
  });

  function openArticle(id: string) {
    navigate(`/actions/${id}`);
  }

  return (
    <WorkoutShell>
      <Typography
        component="h1"
        sx={{
          fontSize: 25,
          fontWeight: 700,
          mb: 1,
        }}
      >
        Полезные статьи
      </Typography>

      <Typography
        sx={{
          fontSize: 15,
          color: 'text.secondary',
          lineHeight: 1.45,
          mb: 2.5,
        }}
      >
        Фитнес-статьи про тренировки, технику
        и восстановление
      </Typography>

      {/* Рекомендованная статья */}
      {showFeatured && (
        <Box
          component="button"
          type="button"
          onClick={() =>
            openArticle(featuredArticle.id)
          }
          sx={{
            width: '100%',
            bgcolor: '#273E30',
            color: 'text.primary',
            border: 0,
            borderRadius: '20px',
            p: 2.5,
            mb: 2.5,
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <Box sx={{ mb: 2 }}>
            <ArticleIcon
              category={featuredArticle.category}
            />
          </Box>

          <Typography
            sx={{
              fontSize: 11,
              color: 'primary.main',
              fontWeight: 600,
              mb: 1,
            }}
          >
            РЕКОМЕНДУЕМ
          </Typography>

          <Typography
            sx={{
              fontSize: 21,
              fontWeight: 700,
              lineHeight: 1.3,
              mb: 1,
            }}
          >
            {featuredArticle.title}
          </Typography>

          <Typography
            sx={{
              fontSize: 14,
              color: 'text.secondary',
              mb: 2,
            }}
          >
            {featuredArticle.description}
          </Typography>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <Typography
              sx={{
                fontSize: 14,
                color: 'primary.main',
                fontWeight: 600,
              }}
            >
              Читать статью
            </Typography>

            <AppIcon name="arrow-right" size={17} />
          </Box>
        </Box>
      )}

      {/* Фильтрация по категориям */}
      <Box
        sx={{
          display: 'flex',
          gap: 1,
          overflowX: 'auto',
          scrollbarWidth: 'none',
          pb: 0.5,
          mb: 2,
          '&::-webkit-scrollbar': {
            display: 'none',
          },
        }}
      >
        {articleCategories.map(item => (
          <Box
            key={item}
            component="button"
            type="button"
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
            sx={{
              border: 0,
              borderRadius: '30px',
              px: 1.75,
              py: 1.25,
              flexShrink: 0,
              cursor: 'pointer',
              bgcolor:
                category === item
                  ? 'primary.main'
                  : 'background.paper',
              color:
                category === item
                  ? 'primary.contrastText'
                  : 'text.primary',
              fontSize: 12,
              fontWeight: 500,
            }}
          >
            {item}
          </Box>
        ))}
      </Box>

      {/* Список статей */}
      <Box sx={{ display: 'grid', gap: 1.25 }}>
        {filteredArticles.map(article => (
          <Box
            key={article.id}
            component="button"
            type="button"
            onClick={() => openArticle(article.id)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              width: '100%',
              bgcolor: 'background.paper',
              color: 'text.primary',
              border: 0,
              borderRadius: '18px',
              p: 1.75,
              textAlign: 'left',
              cursor: 'pointer',
            }}
          >
            <ArticleIcon
              category={article.category}
            />

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: 15,
                  fontWeight: 600,
                  lineHeight: 1.35,
                  mb: 0.5,
                }}
              >
                {article.title}
              </Typography>

              <Typography
                sx={{
                  fontSize: 12,
                  color: 'text.secondary',
                }}
              >
                {article.category}
                {' · '}
                {article.readingTime} мин
              </Typography>
            </Box>

            <AppIcon
              name="chevron-right"
              size={22}
            />
          </Box>
        ))}
      </Box>
    </WorkoutShell>
  );
}