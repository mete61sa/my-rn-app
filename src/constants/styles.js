import { StyleSheet, Dimensions } from 'react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
    color: '#333',
  },
  sectionSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#666',
  },
  sectionList: {
    gap: 12,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: 'transparent',
  },
  // Genel kart stili (birçok ekranda kullanılıyor)
  card: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: 'transparent',
    marginBottom: 16,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 18,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  primaryBtn: {
    backgroundColor: '#4cdf20',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: 'transparent',
  },
  switchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingBottom: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  navItemActive: {
    backgroundColor: '#4cdf20',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  navItemText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  navItemTextActive: {
    color: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    flex: 1,
  },
  backBtn: {
    padding: 8,
    marginRight: 8,
  },
  backBtnText: {
    fontSize: 16,
    color: '#4cdf20',
    fontWeight: '600',
  },
  
  // 🎨 UI/UX İyileştirmeleri
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
  shimmer: {
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  shimmerDark: {
    backgroundColor: '#333',
  },
  
  // 📱 Responsive Tasarım
  responsiveCard: {
    width: screenWidth > 768 ? screenWidth * 0.8 : screenWidth - 32,
    alignSelf: 'center',
  },
  responsiveText: {
    fontSize: screenWidth > 768 ? 18 : 16,
  },
  responsivePadding: {
    paddingHorizontal: screenWidth > 768 ? 32 : 16,
  },
  
  // ✨ Animasyonlar
  fadeIn: {
    opacity: 1,
  },
  slideUp: {
    transform: [{ translateY: 0 }],
  },
  scaleIn: {
    transform: [{ scale: 1 }],
  },
  
  // 🎯 Error States
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#ff6b6b',
    textAlign: 'center',
    marginTop: 12,
  },
  errorIcon: {
    fontSize: 48,
    color: '#ff6b6b',
  },
  
  // 🔄 Pull to Refresh
  refreshControl: {
    tintColor: '#4cdf20',
  },
  
  // 📊 Progress Indicators
  progressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4cdf20',
    borderRadius: 4,
  },
  
  // 🎨 Modern Card Design
  modernCard: {
    backgroundColor: 'transparent',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
  },
  
  // 🎯 Interactive Elements
  pressable: {
    opacity: 1,
  },
  pressablePressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  
  // 📱 Safe Area
  safeArea: {
    flex: 1,
  },
  
  // 🎨 Gradient Backgrounds
  gradientContainer: {
    flex: 1,
  },
  
  // 🔍 Search & Filter
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
  },
  searchIcon: {
    marginRight: 8,
    fontSize: 18,
  },
  
  // 📊 Chart Containers
  chartContainer: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  
  // 🎯 Floating Action Button
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4cdf20',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  
  // 📱 Bottom Sheet
  bottomSheet: {
    backgroundColor: 'transparent',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingBottom: 34,
    paddingHorizontal: 20,
  },
  bottomSheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#ccc',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  
  // 🎨 Status Indicators
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusSuccess: {
    backgroundColor: '#4cdf20',
  },
  statusWarning: {
    backgroundColor: '#ffa500',
  },
  statusError: {
    backgroundColor: '#ff6b6b',
  },
  
  // 📊 Data Visualization
  dataPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4cdf20',
  },
  dataLine: {
    height: 2,
    backgroundColor: '#4cdf20',
  },
  
  // 🎯 Accessibility
  accessible: {
    minHeight: 44,
    minWidth: 44,
  },
  
  // 📱 Platform Specific
  iosShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  androidElevation: {
    elevation: 4,
  },
});

// 🎨 Responsive Utilities
export const responsive = {
  isTablet: screenWidth > 768,
  isSmallScreen: screenWidth < 375,
  isLargeScreen: screenWidth > 414,
  screenWidth,
  screenHeight,
};

// 🎯 Animation Presets
export const animations = {
  fadeIn: {
    from: { opacity: 0 },
    to: { opacity: 1 },
    duration: 300,
  },
  slideUp: {
    from: { translateY: 50, opacity: 0 },
    to: { translateY: 0, opacity: 1 },
    duration: 400,
  },
  scaleIn: {
    from: { scale: 0.9, opacity: 0 },
    to: { scale: 1, opacity: 1 },
    duration: 300,
  },
  bounce: {
    from: { scale: 0.8 },
    to: { scale: 1 },
    duration: 600,
    type: 'spring',
  },
};

// 🎨 Color Palette
export const colors = {
  primary: '#4cdf20',
  primaryDark: '#3bb818',
  primaryLight: '#6ee63a',
  secondary: '#ff6b6b',
  success: '#4cdf20',
  warning: '#ffa500',
  error: '#ff6b6b',
  info: '#2196f3',
  background: '#ffffff',
  surface: '#f8f9fa',
  text: '#333333',
  textSecondary: '#666666',
  border: '#e0e0e0',
  shadow: '#000000',
};

// 🌙 Dark Theme Colors
export const darkColors = {
  primary: '#4cdf20',
  primaryDark: '#3bb818',
  primaryLight: '#6ee63a',
  secondary: '#ff6b6b',
  success: '#4cdf20',
  warning: '#ffa500',
  error: '#ff6b6b',
  info: '#2196f3',
  background: '#121212',
  surface: '#1e1e1e',
  text: '#ffffff',
  textSecondary: '#b0b0b0',
  border: '#333333',
  shadow: '#000000',
};

// Chat Styles
export const chatStyles = StyleSheet.create({
  messageContainer: {
    padding: 12,
    borderRadius: 16,
    marginVertical: 4,
    marginHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 4,
  },
  messageTime: {
    fontSize: 12,
    alignSelf: 'flex-end',
  },
  chatInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 16,
    borderTopWidth: 1,
    gap: 12,
  },
  chatInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 100,
    minHeight: 44,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonText: {
    fontSize: 18,
  },
  quickCommand: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
  },
  quickCommandText: {
    fontSize: 14,
    fontWeight: '500',
  },
});