import { useEffect } from 'react';
import { Box, Typography } from '@mui/material';
import {
  useNavigate,
  useParams,
} from 'react-router-dom';

import { WorkoutShell } from '../../../shared/ui/WorkoutShell';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { PrimaryButton } from '../../../shared/ui/PrimaryButton';

import { articles } from '../model/articlesData';

export function ArticlePage() {
  const navigate = useNavigate();
  const { articleId } = useParams();

  const article = articles.find(
    item => item.id === articleId,
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [articleId]);

  if (!article) {
    return (
      <WorkoutShell>
        <Typography
          sx={{
            color: 'text.secondary',
            mb: 2,
          }}
        >
          Статья не найдена.
        </Typography>

        <PrimaryButton
          onClick={() => navigate('/actions')}
        >
          К списку статей
        </PrimaryButton>
      </WorkoutShell>
    );
  }

  return (
    <WorkoutShell>
      {/* Возвращение к статьям */}
      <Box
        component="button"
        type="button"
        onClick={() => navigate('/actions')}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          bgcolor: 'transparent',
          color: 'text.secondary',
          border: 0,
          p: 0,
          mb: 2.5,
          cursor: 'pointer',
          alignSelf: 'flex-start',
        }}
      >
        <AppIcon name="arrow-left" size={20} />

        <Typography sx={{ fontSize: 13 }}>
          Полезные статьи
        </Typography>
      </Box>

      {/* Категория */}
      <Typography
        sx={{
          fontSize: 12,
          color: 'primary.main',
          fontWeight: 600,
          mb: 1.5,
        }}
      >
        {article.category.toUpperCase()}
        {' · '}
        {article.readingTime} МИН
      </Typography>

      {/* Заголовок */}
      <Typography
        component="h1"
        sx={{
          fontSize: 26,
          fontWeight: 700,
          lineHeight: 1.3,
          mb: 1.5,
        }}
      >
        {article.title}
      </Typography>

      <Typography
        sx={{
          fontSize: 15,
          color: 'text.secondary',
          lineHeight: 1.5,
          mb: 3,
        }}
      >
        {article.description}
      </Typography>

      {/* Содержание статьи */}
      <Box sx={{ display: 'grid', gap: 2 }}>
        {article.sections.map((section, index) => (
          <Box
            key={section.title}
            sx={{
              bgcolor: 'background.paper',
              borderRadius: '18px',
              p: 2,
            }}
          >
            <Typography
              sx={{
                fontSize: 12,
                color: 'primary.main',
                fontWeight: 600,
                mb: 1,
              }}
            >
              {String(index + 1).padStart(2, '0')}
            </Typography>

            <Typography
              component="h2"
              sx={{
                fontSize: 18,
                fontWeight: 600,
                mb: 1,
              }}
            >
              {section.title}
            </Typography>

            <Typography
              sx={{
                fontSize: 15,
                color: 'text.secondary',
                lineHeight: 1.6,
              }}
            >
              {section.text}
            </Typography>
          </Box>
        ))}
      </Box>

      <Box sx={{ mt: 'auto', pt: 3 }}>
        <PrimaryButton
          onClick={() => navigate('/actions')}
        >
          К списку статей
        </PrimaryButton>
      </Box>
    </WorkoutShell>
  );
}