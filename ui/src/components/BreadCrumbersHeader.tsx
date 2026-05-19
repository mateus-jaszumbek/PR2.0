'use client';
import NextLink from 'next/link';
import { useRouter } from 'next/navigation';

import { stringToKebabCase } from '@/utils/index';
import { KeyboardBackspace } from '@mui/icons-material';
import {
  Box,
  Breadcrumbs,
  IconButton,
  Link,
  Typography,
  useMediaQuery,
} from '@mui/material';

type Breadcrumb = { label: string; href?: string };

interface IBreadCrumbsHeaderProps {
  breadcrumbsLinks?: Breadcrumb[];
  title?: string;
}

const BreadCrumbsHeader = (props: IBreadCrumbsHeaderProps) => {
  const { breadcrumbsLinks, title } = props;
  const router = useRouter();
  const hasBreadCrumbs = (breadcrumbsLinks?.length ?? 0) > 0;

  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));

  const showBreadcrumbs = hasBreadCrumbs && mdUp;

  return (
    <Box
      component="header"
      sx={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: { xs: 'center', md: 'flex-start' },
        gap: 2,
      }}
    >
      {showBreadcrumbs && (
        <Breadcrumbs
          sx={{ p: 0, alignItems: 'center', alignContent: 'center' }}
        >
          {breadcrumbsLinks?.map(({ label, href }, i) => (
            <Box key={stringToKebabCase(label)}>
              {i < breadcrumbsLinks.length - 1 && (
                <Link
                  variant="caption"
                  color="textPrimary"
                  underline="hover"
                  component={NextLink}
                  href={href ?? ''}
                  replace
                >
                  {label}
                </Link>
              )}

              {i === breadcrumbsLinks.length - 1 && (
                <Typography variant="caption">{label}</Typography>
              )}
            </Box>
          ))}
        </Breadcrumbs>
      )}

      {!mdUp && (
        <IconButton
          onClick={() => router.back()}
          color="inherit"
          sx={{ position: 'absolute', left: 0, top: -4 }}
        >
          <KeyboardBackspace />
        </IconButton>
      )}

      {title && (
        <Typography variant="h6" component="h1">
          {title}
        </Typography>
      )}
    </Box>
  );
};

export default BreadCrumbsHeader;
