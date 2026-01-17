import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import TrendingFlatIcon from '@mui/icons-material/TrendingFlat';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  change?: number;
  changeLabel?: string;
  loading?: boolean;
  icon?: React.ReactNode;
  tooltip?: string;
  color?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info';
  testId?: string;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  change,
  changeLabel,
  loading = false,
  icon,
  tooltip,
  color = 'primary',
  testId,
}) => {
  const getTrendIcon = () => {
    if (change === undefined || change === null) return null;
    if (change > 0) return <TrendingUpIcon color="success" fontSize="small" />;
    if (change < 0) return <TrendingDownIcon color="error" fontSize="small" />;
    return <TrendingFlatIcon color="disabled" fontSize="small" />;
  };

  const getChangeColor = () => {
    if (change === undefined || change === null) return 'text.secondary';
    if (change > 0) return 'success.main';
    if (change < 0) return 'error.main';
    return 'text.secondary';
  };

  const content = (
    <Card sx={{ height: '100%', minHeight: 140 }} data-testid={testId}>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start">
          <Typography
            color="text.secondary"
            variant="body2"
            gutterBottom
            data-testid={testId ? `${testId}-title` : undefined}
          >
            {title}
          </Typography>
          {icon && (
            <Box sx={{ color: `${color}.main`, opacity: 0.8 }}>
              {icon}
            </Box>
          )}
        </Box>

        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" py={2}>
            <CircularProgress size={32} />
          </Box>
        ) : (
          <>
            <Typography
              variant="h4"
              component="div"
              fontWeight="bold"
              sx={{ my: 1 }}
              data-testid={testId ? `${testId}-value` : undefined}
            >
              {value}
            </Typography>

            {subtitle && (
              <Typography
                variant="body2"
                color="text.secondary"
                data-testid={testId ? `${testId}-subtitle` : undefined}
              >
                {subtitle}
              </Typography>
            )}

            {change !== undefined && change !== null && (
              <Box display="flex" alignItems="center" gap={0.5} mt={1}>
                {getTrendIcon()}
                <Typography
                  variant="body2"
                  color={getChangeColor()}
                  data-testid={testId ? `${testId}-change` : undefined}
                >
                  {change > 0 ? '+' : ''}{change.toFixed(2)}%
                </Typography>
                {changeLabel && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    data-testid={testId ? `${testId}-change-label` : undefined}
                  >
                    {changeLabel}
                  </Typography>
                )}
              </Box>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );

  if (tooltip) {
    return (
      <Tooltip title={tooltip} arrow placement="top">
        {content}
      </Tooltip>
    );
  }

  return content;
};

export default StatCard;
