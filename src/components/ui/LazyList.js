import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { FlatList, View, Text } from 'react-native';
import { styles } from '../constants/styles';
import LoadingSpinner from './LoadingSpinner';
import ShimmerList from './ShimmerEffect';

export default function LazyList({
  data = [],
  renderItem,
  keyExtractor,
  onLoadMore,
  hasMore = false,
  loading = false,
  loadingMore = false,
  emptyMessage = 'Veri bulunamadı',
  themed,
  isDark = false,
  pageSize = 20,
  initialNumToRender = 10,
  maxToRenderPerBatch = 10,
  windowSize = 10,
  removeClippedSubviews = true,
  getItemLayout,
  ...props
}) {
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  useEffect(() => {
    if (data.length > 0) {
      setIsInitialLoading(false);
    }
  }, [data.length]);

  const handleEndReached = useCallback(() => {
    if (hasMore && !loadingMore && !loading) {
      onLoadMore?.();
    }
  }, [hasMore, loadingMore, loading, onLoadMore]);

  const renderFooter = useCallback(() => {
    if (loadingMore) {
      return (
        <View style={{ padding: 20, alignItems: 'center' }}>
          <LoadingSpinner size={24} color={themed?.primary || '#4cdf20'} text="Daha fazla yükleniyor..." themed={themed} isDark={isDark} />
        </View>
      );
    }
    return null;
  }, [loadingMore, themed, isDark]);

  const renderEmpty = useCallback(() => {
    if (isInitialLoading) {
      return <ShimmerList count={5} isDark={isDark} />;
    }
    
    return (
      <View style={[styles.errorContainer, { backgroundColor: themed?.background || 'transparent' }]}>
        <Text style={[styles.errorText, { color: themed?.textSecondary || '#666' }]}>
          {emptyMessage}
        </Text>
      </View>
    );
  }, [isInitialLoading, isDark, themed, emptyMessage]);

  const optimizedProps = useMemo(() => ({
    initialNumToRender,
    maxToRenderPerBatch,
    windowSize,
    removeClippedSubviews,
    getItemLayout,
    ...props,
  }), [initialNumToRender, maxToRenderPerBatch, windowSize, removeClippedSubviews, getItemLayout, props]);

  if (isInitialLoading) {
    return <ShimmerList count={5} isDark={isDark} />;
  }

  return (
    <FlatList
      data={data}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      onEndReached={handleEndReached}
      onEndReachedThreshold={0.5}
      ListFooterComponent={renderFooter}
      ListEmptyComponent={renderEmpty}
      {...optimizedProps}
    />
  );
}

// Virtualized List for Large Datasets
export function VirtualizedList({
  data = [],
  renderItem,
  keyExtractor,
  itemHeight = 80,
  themed,
  isDark = false,
  ...props
}) {
  const getItemLayout = useCallback((data, index) => ({
    length: itemHeight,
    offset: itemHeight * index,
    index,
  }), [itemHeight]);

  return (
    <LazyList
      data={data}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      getItemLayout={getItemLayout}
      initialNumToRender={20}
      maxToRenderPerBatch={20}
      windowSize={10}
      removeClippedSubviews={true}
      themed={themed}
      isDark={isDark}
      {...props}
    />
  );
}

// Paginated List Component
export function PaginatedList({
  data = [],
  renderItem,
  keyExtractor,
  onLoadMore,
  hasMore = false,
  loading = false,
  loadingMore = false,
  page = 1,
  totalPages = 1,
  themed,
  isDark = false,
  ...props
}) {
  const handleLoadMore = useCallback(() => {
    if (hasMore && page < totalPages && !loadingMore) {
      onLoadMore?.(page + 1);
    }
  }, [hasMore, page, totalPages, loadingMore, onLoadMore]);

  const renderFooter = useCallback(() => {
    if (loadingMore) {
      return (
        <View style={{ padding: 20, alignItems: 'center' }}>
          <LoadingSpinner size={24} color={themed?.primary || '#4cdf20'} text="Sayfa yükleniyor..." themed={themed} isDark={isDark} />
        </View>
      );
    }
    
    if (page >= totalPages) {
      return (
        <View style={{ padding: 20, alignItems: 'center' }}>
          <Text style={{ color: themed?.textSecondary || '#666', fontSize: 14 }}>
            Tüm veriler yüklendi
          </Text>
        </View>
      );
    }
    
    return null;
  }, [loadingMore, page, totalPages, themed, isDark]);

  return (
    <LazyList
      data={data}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      onLoadMore={handleLoadMore}
      hasMore={hasMore}
      loading={loading}
      loadingMore={loadingMore}
      themed={themed}
      isDark={isDark}
      ListFooterComponent={renderFooter}
      {...props}
    />
  );
}

// Searchable List Component
export function SearchableList({
  data = [],
  renderItem,
  keyExtractor,
  searchQuery = '',
  searchFields = [],
  onSearch,
  themed,
  isDark = false,
  ...props
}) {
  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return data;
    
    return data.filter(item => {
      return searchFields.some(field => {
        const value = item[field];
        return value && value.toString().toLowerCase().includes(searchQuery.toLowerCase());
      });
    });
  }, [data, searchQuery, searchFields]);

  return (
    <LazyList
      data={filteredData}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      themed={themed}
      isDark={isDark}
      {...props}
    />
  );
}
