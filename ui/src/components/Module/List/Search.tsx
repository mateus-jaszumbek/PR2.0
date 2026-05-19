'use client';

import { ChangeEvent, KeyboardEvent, useState } from 'react';

import { Search } from '@mui/icons-material';
import {
  IconButton,
  InputBase,
  InputBaseProps,
  useMediaQuery,
} from '@mui/material';

interface ISearchModuleProps {
  search: string;
  placeholder?: string;
  onSearchModule: (search: string) => Promise<void>;
}

const SearchModule = (props: ISearchModuleProps) => {
  const { onSearchModule, search: propSearch, placeholder } = props;

  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const [search, setSearch] = useState(propSearch);

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setSearch(value);

    if (value === '') onSearchModule('');
  };

  const searchModule = () => onSearchModule(search);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') searchModule();
  };

  return (
    <CustomSearch
      placeholder={placeholder}
      value={search}
      onChange={handleInputChange}
      onClickSearch={searchModule}
      onKeyDown={handleKeyDown}
      fullWidth={!mdUp}
    />
  );
};

type CustomSearchProps = InputBaseProps & { onClickSearch?: () => void };

function CustomSearch({ onClickSearch, ...props }: CustomSearchProps) {
  return (
    <InputBase
      {...props}
      sx={{ backgroundColor: '#FAFAFA', borderRadius: '24px', p: 2, pl: 0 }}
      startAdornment={
        <IconButton onClick={onClickSearch} sx={{ p: 1.5, mr: 1 }}>
          <Search />
        </IconButton>
      }
    />
  );
}

export default SearchModule;
